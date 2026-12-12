"use client";

import { useState } from "react";
import type { MarketBatchDryRun } from "@/src/lib/market-intelligence";

function money(cents: number | null) {
  if (cents === null) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
}

export function AdminMarketIntelligence({ enabled }: { enabled: boolean }) {
  const [payload, setPayload] = useState("");
  const [result, setResult] = useState<MarketBatchDryRun | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [persistMessage, setPersistMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [persisting, setPersisting] = useState(false);

  async function simulate() {
    setBusy(true);
    setMessage(null);
    setPersistMessage(null);
    setResult(null);
    try {
      const body = JSON.parse(payload) as unknown;
      const response = await fetch("/api/admin/market-intelligence/dry-run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => null) as { ok?: boolean; error?: string; code?: string } & Partial<MarketBatchDryRun>;
      if (!response.ok || !data.ok) throw new Error(data.error || data.code || "Não foi possível executar o dry-run.");
      setResult(data as MarketBatchDryRun);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "JSON inválido ou lote rejeitado.");
    } finally {
      setBusy(false);
    }
  }

  async function persist() {
    setPersisting(true);
    setPersistMessage(null);
    try {
      const body = JSON.parse(payload) as { candidates?: unknown };
      const idempotencyKey = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `market-${Date.now()}`;
      const response = await fetch("/api/admin/market-intelligence/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, idempotencyKey }),
      });
      const data = await response.json().catch(() => null) as { ok?: boolean; error?: string; code?: string; run?: { id?: string } } | null;
      if (!response.ok || !data?.ok) throw new Error(data?.error || data?.code || "Não foi possível persistir o dry-run.");
      setPersistMessage(`Dry-run persistido para revisão: ${data.run?.id || "identificador registrado"}. Nenhum preço foi publicado.`);
    } catch (error) {
      setPersistMessage(error instanceof Error ? error.message : "Não foi possível persistir o dry-run.");
    } finally {
      setPersisting(false);
    }
  }

  return (
    <section className="mt-6 rounded-[28px] border border-cyan-200/15 bg-cyan-200/[0.035] p-5" aria-labelledby="market-intelligence-title">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-cyan-200/75">MDH Market Intelligence</p>
          <h3 id="market-intelligence-title" className="mt-1 text-xl font-black text-white">Comparação auditável sem alterar o catálogo</h3>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-white/55">Cole evidências reais em JSON. O sistema filtra vendedores independentes, calcula a mediana, respeita o piso PRO e retorna apenas um lote para revisão humana.</p>
        </div>
        <span className="rounded-full border border-amber-200/20 bg-amber-200/10 px-3 py-1 text-xs font-bold text-amber-100">DRY-RUN · sem publicação</span>
      </div>
      {!enabled && <p className="mt-4 rounded-2xl border border-amber-200/20 bg-amber-200/10 p-4 text-sm text-amber-100">`MARKET_INTELLIGENCE` está desligado. Ative somente em homologação depois de revisar a fonte e a licença dos dados.</p>}
      <label className="mt-5 grid gap-2 text-sm text-white/70" htmlFor="market-intelligence-json">
        <span>Payload JSON do lote</span>
        <textarea
          id="market-intelligence-json"
          value={payload}
          onChange={(event) => setPayload(event.target.value)}
          disabled={!enabled || busy}
          rows={10}
          spellCheck={false}
          placeholder={'{"candidates":[{"productId":"...","productKey":"...","floorPriceCents":0,"currentPriceCents":0,"observations":[]}]}' }
          className="field-base min-h-56 resize-y font-mono text-xs"
        />
      </label>
      <button type="button" disabled={!enabled || busy || !payload.trim()} onClick={() => void simulate()} className="btn-primary mt-4 min-h-12 disabled:cursor-not-allowed disabled:opacity-40">
        {busy ? "Validando evidências…" : "Executar dry-run"}
      </button>
      {message && <p role="alert" className="mt-3 rounded-2xl border border-rose-300/20 bg-rose-300/10 p-3 text-sm text-rose-100">{message}</p>}
      {result && <div className="mt-4 flex flex-wrap items-center gap-3"><button type="button" disabled={!enabled || persisting} onClick={() => void persist()} className="btn-secondary min-h-11 disabled:cursor-not-allowed disabled:opacity-40">{persisting ? "Persistindo…" : "Salvar dry-run para revisão"}</button><span className="text-xs text-white/50">Exige banco de homologação disponível; não publica preços.</span></div>}
      {persistMessage && <p role="status" className="mt-3 rounded-2xl border border-cyan-200/15 bg-cyan-200/10 p-3 text-sm text-cyan-50">{persistMessage}</p>}
      {result && (
        <div className="mt-5 grid gap-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-black/15 p-4"><p className="text-xs text-white/50">Produtos</p><strong className="text-xl text-white">{result.summary.total}</strong></div>
            <div className="rounded-2xl border border-emerald-300/15 bg-emerald-300/[0.06] p-4"><p className="text-xs text-white/50">Prontos</p><strong className="text-xl text-emerald-100">{result.summary.ready}</strong></div>
            <div className="rounded-2xl border border-amber-300/15 bg-amber-300/[0.06] p-4"><p className="text-xs text-white/50">Sem comparável</p><strong className="text-xl text-amber-100">{result.summary.noComparable}</strong></div>
            <div className="rounded-2xl border border-rose-300/15 bg-rose-300/[0.06] p-4"><p className="text-xs text-white/50">Conflito margem</p><strong className="text-xl text-rose-100">{result.summary.marginConflict}</strong></div>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-white/[0.04] text-xs uppercase tracking-[0.12em] text-white/50"><tr><th className="px-4 py-3">Produto</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Mediana</th><th className="px-4 py-3">Piso</th><th className="px-4 py-3">Sugestão</th><th className="px-4 py-3">Evidência</th></tr></thead>
              <tbody>{result.results.map((item) => <tr key={item.productId} className="border-t border-white/10 text-white/75"><td className="px-4 py-3 font-mono text-xs">{item.productId}</td><td className="px-4 py-3">{item.status}</td><td className="px-4 py-3">{money(item.medianPriceCents)}</td><td className="px-4 py-3">{money(item.floorPriceCents)}</td><td className="px-4 py-3 font-bold text-cyan-100">{money(item.suggestedPriceCents)}</td><td className="px-4 py-3">{item.comparableSellerCount} vendedor(es)</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
