"use client";

import { useEffect, useState } from "react";
import {
  ANIME_PET_DEFINITIONS,
  DEFAULT_ANIME_PET_ADMIN_SETTINGS,
  type AnimePetAdminSettings,
} from "@/src/lib/anime-pets/contracts";

type PetAsset = {
  id: string;
  slug: string;
  name: string;
  sourceType: string;
  sourceUrl: string | null;
  licenseUrl: string | null;
  rightsStatus: string;
  rightsEvidence: string | null;
  status: string;
};

type AssetDraft = {
  slug: string;
  name: string;
  sourceType: "ORIGINAL" | "LICENSED_MARKETPLACE" | "CC0" | "CUSTOM_LICENSE";
  sourceUrl: string;
  licenseUrl: string;
  rightsStatus: "ORIGINAL_MDH" | "VERIFIED" | "PENDING_REVIEW" | "REJECTED";
  rightsEvidence: string;
};

const emptyDraft: AssetDraft = {
  slug: "",
  name: "",
  sourceType: "LICENSED_MARKETPLACE",
  sourceUrl: "",
  licenseUrl: "",
  rightsStatus: "PENDING_REVIEW",
  rightsEvidence: "",
};

export function AdminAnimePets({ featureEnabled }: { featureEnabled: boolean }) {
  const [settings, setSettings] = useState<AnimePetAdminSettings>(DEFAULT_ANIME_PET_ADMIN_SETTINGS);
  const [assets, setAssets] = useState<PetAsset[]>([]);
  const [draft, setDraft] = useState<AssetDraft>(emptyDraft);
  const [message, setMessage] = useState("Carregando configuração persistida...");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const response = await fetch("/api/admin/anime-pets", { cache: "no-store" });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      setMessage(payload?.code === "DATABASE_UNAVAILABLE" ? "Banco indisponível: configuração não foi simulada." : "Não foi possível ler a configuração.");
      return;
    }
    setSettings({ ...payload.settings, speed: Number(payload.settings.speed) });
    setAssets(payload.assets || []);
    setMessage("Configuração lida do banco administrativo.");
  };

  useEffect(() => {
    void load();
  }, []);

  const saveSettings = async () => {
    setSaving(true);
    const response = await fetch("/api/admin/anime-pets", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(settings) });
    const payload = await response.json().catch(() => null);
    setSaving(false);
    setMessage(response.ok ? "Preferências persistidas com auditoria." : payload?.code || "Falha ao persistir preferências.");
    if (response.ok) setSettings(payload.settings);
  };

  const createAsset = async () => {
    setSaving(true);
    const response = await fetch("/api/admin/anime-pets/assets", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...draft, sourceUrl: draft.sourceUrl || null, licenseUrl: draft.licenseUrl || null }) });
    const payload = await response.json().catch(() => null);
    setSaving(false);
    setMessage(response.ok ? "Ativo criado como rascunho; publicação continua bloqueada." : payload?.code || "Falha ao criar ativo.");
    if (response.ok) {
      setDraft(emptyDraft);
      await load();
    }
  };

  const approveAsset = async (asset: PetAsset) => {
    const response = await fetch(`/api/admin/anime-pets/assets/${asset.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status: "APPROVED", rightsStatus: asset.rightsStatus, rightsEvidence: asset.rightsEvidence || "Evidência registrada pelo administrador.", licenseUrl: asset.licenseUrl }) });
    const payload = await response.json().catch(() => null);
    setMessage(response.ok ? "Ativo aprovado com auditoria." : payload?.code || "Ativo não aprovado.");
    if (response.ok) await load();
  };

  return (
    <section className="space-y-6">
      <div className="rounded-[30px] border border-white/10 bg-[linear-gradient(135deg,rgba(15,23,42,.96),rgba(23,37,84,.78))] p-6 shadow-[0_24px_70px_rgba(2,8,23,.28)]">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-cyan-200">AnimePetEngine</p>
            <h1 className="mt-2 text-3xl font-black text-white">Pets pequenos. Comércio sempre em primeiro lugar.</h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-white/65">A camada é opcional, carregada depois do conteúdo essencial e bloqueada automaticamente em checkout, pagamento e formulários críticos.</p>
          </div>
          <span className={`rounded-full border px-3 py-2 text-xs font-bold uppercase tracking-[0.16em] ${featureEnabled ? "border-emerald-300/25 bg-emerald-300/10 text-emerald-100" : "border-amber-300/25 bg-amber-300/10 text-amber-100"}`}>{featureEnabled ? "flag ativa" : "flag desligada"}</span>
        </div>
        <p className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-white/65">{message}</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
        <section className="rounded-[28px] border border-white/10 bg-white/[.04] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-[0.16em] text-white/45">Runtime</p><h2 className="mt-2 text-xl font-black text-white">Preferências de experiência</h2></div><button type="button" onClick={saveSettings} disabled={saving} className="rounded-full bg-cyan-300 px-4 py-2 text-sm font-black text-slate-950 disabled:opacity-50">Salvar</button></div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-white/70"><span className="flex items-center justify-between gap-3"><span>Ativar camada real</span><input type="checkbox" checked={settings.enabled} onChange={(event) => setSettings({ ...settings, enabled: event.target.checked })} /></span><small className="mt-2 block text-white/45">Exige aprovação dos ativos e flag `ANIME_PETS`.</small></label>
            <label className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-white/70"><span className="flex items-center justify-between gap-3"><span>Reagir a eventos comerciais</span><input type="checkbox" checked={settings.commercialEvents} onChange={(event) => setSettings({ ...settings, commercialEvents: event.target.checked })} /></span><small className="mt-2 block text-white/45">Somente reações visuais; não consulta IA nem banco.</small></label>
            <label className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-white/70">Máximo desktop<input className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-white" type="number" min={1} max={3} value={settings.maxDesktop} onChange={(event) => setSettings({ ...settings, maxDesktop: Number(event.target.value) })} /></label>
            <label className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-white/70">Tamanho<input className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-white" type="number" min={48} max={92} value={settings.size} onChange={(event) => setSettings({ ...settings, size: Number(event.target.value) })} /></label>
            <label className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-white/70">Velocidade<input className="mt-2 w-full" type="range" min={0.6} max={1.6} step={0.1} value={settings.speed} onChange={(event) => setSettings({ ...settings, speed: Number(event.target.value) })} /><span className="text-xs text-white/45">{settings.speed.toFixed(1)}x</span></label>
            <label className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-white/70">Campanha sazonal<input className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-white" value={settings.seasonalCampaign || ""} onChange={(event) => setSettings({ ...settings, seasonalCampaign: event.target.value || null })} placeholder="Opcional" /></label>
          </div>
        </section>

        <section className="rounded-[28px] border border-white/10 bg-white/[.04] p-6"><p className="text-xs uppercase tracking-[0.16em] text-white/45">Ativos originais</p><h2 className="mt-2 text-xl font-black text-white">Personagens disponíveis</h2><div className="mt-4 grid gap-3">{ANIME_PET_DEFINITIONS.map((definition) => <div key={definition.id} className="rounded-2xl border border-emerald-300/15 bg-emerald-300/[.05] p-4"><div className="flex items-center justify-between gap-3"><strong className="text-white">{definition.name}</strong><span className="text-[10px] uppercase tracking-[.16em] text-emerald-200">{definition.rightsStatus}</span></div><p className="mt-2 text-sm text-white/55">{definition.role} · {definition.sourceLabel}</p></div>)}</div></section>
      </div>

      <section className="rounded-[28px] border border-white/10 bg-white/[.04] p-6"><p className="text-xs uppercase tracking-[0.16em] text-white/45">Licenciamento</p><h2 className="mt-2 text-xl font-black text-white">Ativos externos entram sempre como rascunho</h2><div className="mt-5 grid gap-3 md:grid-cols-2"><input className="rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-white" placeholder="slug-do-ativo" value={draft.slug} onChange={(event) => setDraft({ ...draft, slug: event.target.value })} /><input className="rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-white" placeholder="Nome do personagem" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /><input className="rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-white" placeholder="URL da origem" value={draft.sourceUrl} onChange={(event) => setDraft({ ...draft, sourceUrl: event.target.value })} /><input className="rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-white" placeholder="URL da licença" value={draft.licenseUrl} onChange={(event) => setDraft({ ...draft, licenseUrl: event.target.value })} /><textarea className="min-h-28 rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-white md:col-span-2" placeholder="Evidência comercial, escopo, data e restrições" value={draft.rightsEvidence} onChange={(event) => setDraft({ ...draft, rightsEvidence: event.target.value })} /><button type="button" onClick={createAsset} disabled={saving} className="w-fit rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-sm font-bold text-cyan-100 disabled:opacity-50">Criar rascunho de ativo</button></div><div className="mt-6 grid gap-3">{assets.length ? assets.map((asset) => <div key={asset.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/20 p-4"><div><strong className="text-white">{asset.name}</strong><p className="mt-1 text-xs text-white/50">{asset.slug} · {asset.status} · {asset.rightsStatus}</p></div>{asset.status !== "APPROVED" && asset.rightsStatus !== "PENDING_REVIEW" ? <button type="button" onClick={() => approveAsset(asset)} className="rounded-full border border-emerald-300/25 bg-emerald-300/10 px-3 py-2 text-xs font-bold text-emerald-100">Aprovar após conferir</button> : null}</div>) : <p className="text-sm text-white/45">Nenhum ativo externo persistido.</p>}</div></section>
    </section>
  );
}
