"use client";

import { useEffect, useState } from "react";

type Batch = {
  id: string;
  status: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  items: Array<{ id: string; productId: string; proposedPricePix: string | number; floorPrice: string | number; product?: { title: string; sku: string; slug: string } }>;
  pricingVersion: { version: string };
};

const labels: Record<string, string> = { DRAFT: "Rascunho", PENDING_APPROVAL: "Aguardando aprovação", APPROVED: "Aprovado", PUBLISHED: "Publicado", REJECTED: "Rejeitado", ROLLED_BACK: "Revertido" };

function money(value: string | number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value));
}

export function AdminPricingBatches({ enabled }: { enabled: boolean }) {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const response = await fetch("/api/admin/pricing/batches", { cache: "no-store" });
    const payload = await response.json().catch(() => null) as { batches?: Batch[]; code?: string } | null;
    if (response.ok) setBatches(payload?.batches || []);
    else setMessage(payload?.code === "DATABASE_UNAVAILABLE" ? "Banco operacional indisponível; nenhum lote foi inventado." : "Não foi possível carregar os lotes.");
  }

  useEffect(() => { void load(); }, []);

  async function createBatch() {
    setBusy(true); setMessage(null);
    try {
      const response = await fetch("/api/admin/pricing/batches", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(payload?.error || "Não foi possível criar o lote.");
      setMessage("Lote criado para revisão humana; nenhum preço foi publicado.");
      await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha no lote."); }
    finally { setBusy(false); }
  }

  async function act(batch: Batch, action: "approve" | "publish" | "reject") {
    setBusy(true); setMessage(null);
    try {
      const response = await fetch(`/api/admin/pricing/batches/${batch.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, expectedVersion: batch.version, note: action === "reject" ? "Revisão humana solicitou ajustes." : undefined }) });
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(payload?.error || "Ação não concluída.");
      setMessage(action === "publish" ? "Preços publicados pelo lote aprovado." : `Lote ${labels[action === "approve" ? "APPROVED" : "REJECTED"].toLowerCase()}.`);
      await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha ao atualizar lote."); }
    finally { setBusy(false); }
  }

  return (
    <div className="mt-6 rounded-[28px] border border-white/10 bg-white/[0.03] p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><p className="text-xs uppercase tracking-[0.18em] text-cyan-200/75">Governança</p><h3 className="mt-1 text-xl font-black text-white">Lotes de preço e aprovação</h3><p className="mt-1 text-sm text-white/55">Prévia, revisão, publicação e concorrência otimista; pedidos antigos mantêm snapshots.</p></div>
        <button type="button" disabled={!enabled || busy} onClick={() => void createBatch()} className="btn-secondary disabled:opacity-40">{busy ? "Processando…" : "Gerar lote PRO"}</button>
      </div>
      {message && <p role="status" className="mt-4 rounded-2xl border border-cyan-200/15 bg-cyan-200/10 p-3 text-sm text-cyan-50">{message}</p>}
      {!enabled && <p className="mt-4 text-sm text-amber-100">PRICING_V2 está desligado. O preço publicado permanece protegido até a ativação controlada.</p>}
      <div className="mt-5 grid gap-3">
        {batches.length === 0 ? <p className="rounded-2xl border border-dashed border-white/15 p-5 text-sm text-white/50">Nenhum lote persistido neste ambiente.</p> : batches.map((batch) => (
          <article key={batch.id} className="rounded-2xl border border-white/10 bg-black/15 p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-sm font-bold text-white">{labels[batch.status] || batch.status}</p><p className="mt-1 text-xs text-white/50">{batch.pricingVersion.version} · versão concorrente {batch.version} · {batch.items.length} item(ns)</p></div><div className="flex flex-wrap gap-2">{batch.status === "PENDING_APPROVAL" && <><button type="button" disabled={busy || !enabled} onClick={() => void act(batch, "approve")} className="rounded-full border border-emerald-300/25 bg-emerald-300/10 px-3 py-2 text-xs font-bold text-emerald-100">Aprovar</button><button type="button" disabled={busy || !enabled} onClick={() => void act(batch, "reject")} className="rounded-full border border-rose-300/25 bg-rose-300/10 px-3 py-2 text-xs font-bold text-rose-100">Rejeitar</button></>}{batch.status === "APPROVED" && <button type="button" disabled={busy || !enabled} onClick={() => void act(batch, "publish")} className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-2 text-xs font-bold text-cyan-100">Publicar preços</button>}</div></div>
            {batch.items.slice(0, 5).map((item) => <div key={item.id} className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs text-white/60"><span>{item.product?.title || item.product?.sku || item.productId}</span><span>Piso {money(item.floorPrice)} · proposto {money(item.proposedPricePix)}</span></div>)}
          </article>
        ))}
      </div>
    </div>
  );
}
