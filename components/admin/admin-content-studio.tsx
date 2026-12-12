"use client";

import { useEffect, useState } from "react";

type Campaign = { id: string; title: string; sourceType: string; sourceRef: string | null; objective: string; cta: string; status: string; channels: string[]; scheduledAt: string | null };

const channels = ["reel", "carousel", "story", "blog", "faq"] as const;

export function AdminContentStudio({ enabled }: { enabled: boolean }) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [form, setForm] = useState({ title: "", sourceRef: "", objective: "", cta: "", channels: ["reel"] as string[] });
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const response = await fetch("/api/admin/content", { cache: "no-store" });
    const payload = await response.json().catch(() => null) as { campaigns?: Campaign[] } | null;
    if (response.ok) setCampaigns(payload?.campaigns || []);
  }

  useEffect(() => { if (enabled) void load(); }, [enabled]);

  function toggleChannel(channel: string) {
    setForm((current) => ({ ...current, channels: current.channels.includes(channel) ? current.channels.filter((item) => item !== channel) : [...current.channels, channel] }));
  }

  async function createCampaign() {
    setBusy(true); setMessage(null);
    try {
      const response = await fetch("/api/admin/content", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, sourceType: "MANUAL" }) });
      const payload = await response.json().catch(() => null) as { error?: string; code?: string } | null;
      if (!response.ok) throw new Error(payload?.error || payload?.code || "Não foi possível criar a campanha.");
      setForm({ title: "", sourceRef: "", objective: "", cta: "", channels: ["reel"] });
      setMessage("Rascunho criado; nenhuma rede externa foi publicada.");
      await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha ao criar rascunho."); }
    finally { setBusy(false); }
  }

  async function transition(campaign: Campaign, action: "submit_review" | "approve" | "reject") {
    setBusy(true); setMessage(null);
    try {
      const response = await fetch(`/api/admin/content/${campaign.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
      const payload = await response.json().catch(() => null) as { error?: string; code?: string } | null;
      if (!response.ok) throw new Error(payload?.error || payload?.code || "Transição não concluída.");
      setMessage("Estado atualizado; publicação externa continua desligada.");
      await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha na transição."); }
    finally { setBusy(false); }
  }

  return (
    <section className="rounded-[30px] border border-cyan-200/15 bg-cyan-200/[0.035] p-6" aria-labelledby="content-studio-title">
      <p className="text-xs uppercase tracking-[0.2em] text-cyan-200">MDH Content Studio</p>
      <h2 id="content-studio-title" className="mt-2 text-2xl font-black text-white">Campanhas com fila real e publicação controlada</h2>
      {!enabled && <p className="mt-3 rounded-2xl border border-amber-200/20 bg-amber-200/10 p-4 text-sm text-amber-100">`CONTENT_STUDIO` está desligado. Nenhum dado é simulado neste painel.</p>}
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="grid gap-3">
          {(["title", "sourceRef", "objective", "cta"] as const).map((field) => <label key={field} className="grid gap-2 text-sm text-white/70"><span>{({ title: "Título", sourceRef: "Produto/landing de origem", objective: "Objetivo", cta: "CTA" } as Record<string, string>)[field]}</span>{field === "objective" ? <textarea rows={3} value={form[field]} onChange={(event) => setForm((current) => ({ ...current, [field]: event.target.value }))} disabled={!enabled || busy} className="field-base" /> : <input value={form[field]} onChange={(event) => setForm((current) => ({ ...current, [field]: event.target.value }))} disabled={!enabled || busy} className="field-base" />}</label>)}
          <fieldset className="grid gap-2"><legend className="text-sm text-white/70">Canais planejados</legend><div className="flex flex-wrap gap-2">{channels.map((channel) => <button key={channel} type="button" disabled={!enabled || busy} aria-pressed={form.channels.includes(channel)} onClick={() => toggleChannel(channel)} className={form.channels.includes(channel) ? "rounded-full border border-cyan-200/40 bg-cyan-200/15 px-3 py-2 text-xs font-bold text-cyan-50" : "rounded-full border border-white/10 px-3 py-2 text-xs text-white/60"}>{channel}</button>)}</div></fieldset>
          <button type="button" disabled={!enabled || busy || form.channels.length === 0} onClick={() => void createCampaign()} className="btn-primary min-h-11 disabled:cursor-not-allowed disabled:opacity-40">{busy ? "Salvando…" : "Criar rascunho"}</button>
        </div>
        <div className="grid gap-3">
          {campaigns.length === 0 ? <p className="rounded-2xl border border-dashed border-white/15 p-5 text-sm text-white/50">Nenhuma campanha persistida neste ambiente.</p> : campaigns.map((campaign) => <article key={campaign.id} className="rounded-2xl border border-white/10 bg-black/15 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs uppercase tracking-[0.16em] text-cyan-100/75">{campaign.sourceType}</p><h3 className="mt-1 font-bold text-white">{campaign.title}</h3></div><span className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/65">{campaign.status}</span></div><p className="mt-2 text-sm text-white/60">{campaign.objective}</p><div className="mt-3 flex flex-wrap gap-2">{campaign.status === "DRAFT" && <button type="button" disabled={busy} onClick={() => void transition(campaign, "submit_review")} className="btn-secondary px-3 py-2 text-xs">Enviar revisão</button>}{campaign.status === "REVIEW" && <button type="button" disabled={busy} onClick={() => void transition(campaign, "approve")} className="btn-secondary px-3 py-2 text-xs">Aprovar</button>}{["REVIEW", "APPROVED"].includes(campaign.status) && <button type="button" disabled={busy} onClick={() => void transition(campaign, "reject")} className="rounded-full border border-rose-300/20 px-3 py-2 text-xs text-rose-100">Voltar a rascunho</button>}</div></article>)}
        </div>
      </div>
      {message && <p role="status" className="mt-4 rounded-2xl border border-cyan-200/15 bg-cyan-200/10 p-3 text-sm text-cyan-50">{message}</p>}
      <p className="mt-4 text-xs leading-6 text-white/45">A fila e as transições são persistidas no banco quando homologação estiver disponível. Não há publicação automática em Instagram, Meta, YouTube ou TikTok.</p>
    </section>
  );
}
