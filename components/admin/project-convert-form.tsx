"use client";

import { useState } from "react";

export function ProjectConvertForm({ projectId, onDone }: { projectId: string; onDone: () => void }) {
  const [form, setForm] = useState({ sku: "", slug: "", price: "", material: "PLA", grams: "", hours: "", productionWindow: "Sob consulta" });
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage(null);
    const price = Number(form.price.replace(",", "."));
    const grams = Number(form.grams);
    const hours = Number(form.hours.replace(",", "."));
    if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(grams) || grams <= 0 || !Number.isFinite(hours) || hours <= 0) {
      setMessage("Informe preço, gramas e horas válidos."); setBusy(false); return;
    }
    try {
      const response = await fetch(`/api/admin/projects/${projectId}/convert`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sku: form.sku, slug: form.slug, pricePixCents: Math.round(price * 100), material: form.material, grams, hours, productionWindow: form.productionWindow }) });
      const payload = await response.json().catch(() => null) as { error?: string; reasons?: string[] } | null;
      if (!response.ok) throw new Error(payload?.error || payload?.reasons?.join(", ") || "Conversão bloqueada pela validação.");
      setMessage("Produto criado como rascunho. Revise a ficha antes de publicar."); onDone();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha na conversão."); }
    finally { setBusy(false); }
  }

  return <form onSubmit={submit} className="mt-5 space-y-3 rounded-2xl border border-cyan-200/15 bg-cyan-200/[0.04] p-4"><p className="text-xs uppercase tracking-[0.14em] text-cyan-200/80">Converter em produto rascunho</p><div className="grid gap-3 sm:grid-cols-2"><input required value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} placeholder="SKU" className="field-base" /><input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="slug-do-produto" className="field-base" /><input required inputMode="decimal" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="Pix (R$)" className="field-base" /><input required inputMode="numeric" value={form.grams} onChange={(event) => setForm({ ...form, grams: event.target.value })} placeholder="Gramas" className="field-base" /><input required inputMode="decimal" value={form.hours} onChange={(event) => setForm({ ...form, hours: event.target.value })} placeholder="Horas de impressão" className="field-base" /><input required value={form.material} onChange={(event) => setForm({ ...form, material: event.target.value })} placeholder="Material" className="field-base" /></div><input required value={form.productionWindow} onChange={(event) => setForm({ ...form, productionWindow: event.target.value })} placeholder="Prazo de produção" className="field-base w-full" /><button disabled={busy} className="btn-secondary w-full">{busy ? "Validando…" : "Criar produto rascunho"}</button>{message && <p role="status" className="text-xs leading-5 text-cyan-100">{message}</p>}</form>;
}
