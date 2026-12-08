"use client";

import { useState } from "react";

type PricingResult = {
  totalCostCents: number;
  priceFloorCents: number;
  recommendedPriceCents: number;
  profitCents: number;
  effectiveMarginBps: number;
  marketBelowFloor: boolean;
};

function money(cents: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
}

export function AdminPricingConsole({ enabled }: { enabled: boolean }) {
  const [form, setForm] = useState({ grams: "300", spoolPriceCentsPerKg: "10000", usefulGrams: "1000", productiveMinutes: "480", powerWatts: "1000", energyTariffCentsPerKwh: "150", laborCents: "600", packagingCents: "400", hardwareCents: "300", marketPriceCents: "" });
  const [result, setResult] = useState<PricingResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function setField(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function calculate() {
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/pricing/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          material: { grams: Number(form.grams), spoolPriceCentsPerKg: Number(form.spoolPriceCentsPerKg), usefulGrams: Number(form.usefulGrams) },
          machine: { productiveMinutes: Number(form.productiveMinutes), powerWatts: Number(form.powerWatts), energyTariffCentsPerKwh: Number(form.energyTariffCentsPerKwh) },
          laborCents: Number(form.laborCents),
          packagingCents: Number(form.packagingCents),
          hardwareCents: Number(form.hardwareCents),
          ...(form.marketPriceCents.trim() ? { marketPriceCents: Number(form.marketPriceCents) } : {}),
        }),
      });
      const payload = await response.json().catch(() => null) as { result?: PricingResult; error?: string } | null;
      if (!response.ok || !payload?.result) throw new Error(payload?.error || "Não foi possível calcular.");
      setResult(payload.result);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha no cálculo.");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  const fields: Array<[keyof typeof form, string, string]> = [
    ["grams", "Material consumido (g)", "300"],
    ["spoolPriceCentsPerKg", "Bobina (centavos/kg)", "10000"],
    ["usefulGrams", "Gramas úteis da bobina", "1000"],
    ["productiveMinutes", "Tempo de máquina (min)", "480"],
    ["powerWatts", "Potência (W)", "1000"],
    ["energyTariffCentsPerKwh", "Energia (centavos/kWh)", "150"],
    ["laborCents", "Mão de obra (centavos)", "600"],
    ["packagingCents", "Embalagem (centavos)", "400"],
    ["hardwareCents", "Hardware (centavos)", "300"],
    ["marketPriceCents", "Referência de mercado (centavos)", "opcional"],
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="rounded-[28px] border border-white/10 bg-white/[0.03] p-5">
        {!enabled && <p className="mb-5 rounded-2xl border border-amber-200/20 bg-amber-200/10 p-4 text-sm text-amber-100">PRICING_V2 está desligado. Ative somente em uma prévia validada para habilitar este cálculo.</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map(([key, label, placeholder]) => (
            <label key={key} className="grid gap-2 text-sm text-white/70">
              <span>{label}</span>
              <input inputMode="numeric" value={form[key]} placeholder={placeholder} disabled={!enabled || loading} onChange={(event) => setField(key, event.target.value)} className="field-base" />
            </label>
          ))}
        </div>
        <button type="button" disabled={!enabled || loading} onClick={() => void calculate()} className="btn-primary mt-5 min-h-12 disabled:cursor-not-allowed disabled:opacity-40">{loading ? "Calculando…" : "Calcular piso e preço"}</button>
        {message && <p className="mt-3 text-sm text-rose-200" role="alert">{message}</p>}
      </div>
      <div className="rounded-[28px] border border-cyan-200/15 bg-cyan-200/[0.04] p-5">
        <p className="text-xs uppercase tracking-[0.18em] text-cyan-200/70">Resultado auditável</p>
        {result ? (
          <dl className="mt-5 grid gap-4">
            {[["Custo total", result.totalCostCents], ["Piso mínimo", result.priceFloorCents], ["Preço sugerido", result.recommendedPriceCents], ["Lucro projetado", result.profitCents]].map(([label, value]) => <div key={String(label)} className="flex items-center justify-between gap-4 border-b border-white/10 pb-3"><dt className="text-sm text-white/60">{label}</dt><dd className="font-bold text-white">{money(Number(value))}</dd></div>)}
            <div className="flex items-center justify-between gap-4"><span className="text-sm text-white/60">Margem efetiva</span><strong className="text-emerald-200">{(result.effectiveMarginBps / 100).toFixed(2)}%</strong></div>
            {result.marketBelowFloor && <p className="rounded-xl border border-rose-300/20 bg-rose-300/10 p-3 text-sm text-rose-100">A referência de mercado está abaixo do piso. O motor não reduz o preço sugerido.</p>}
          </dl>
        ) : <p className="mt-5 text-sm leading-6 text-white/55">Informe os custos e execute uma simulação. O resultado não grava produto nem altera checkout.</p>}
      </div>
    </div>
  );
}
