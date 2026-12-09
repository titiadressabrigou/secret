"use client";

import { useState } from "react";

type Job = {
  id: string;
  status: string;
  priority: number;
  quantity: number;
  material: string | null;
  color: string | null;
  plannedMinutes: number | null;
  plannedGrams: number | null;
  dueAt: Date | string | null;
  order: { id: string; orderNumber: string; customerName: string | null; status: string } | null;
  product: { id: string; title: string; sku: string } | null;
  printer: { id: string; name: string; status: string } | null;
  events: Array<{ id: string; type: string; message: string | null; createdAt: Date | string }>;
};

const statuses = ["QUEUED", "PRINTING", "QUALITY_ASSURANCE", "PACKED", "SHIPPED", "FAILED", "CANCELED"] as const;
const labels: Record<string, string> = {
  QUEUED: "Fila",
  PRINTING: "Imprimindo",
  QUALITY_ASSURANCE: "Qualidade",
  PACKED: "Embalado",
  SHIPPED: "Enviado",
  FAILED: "Falha",
  CANCELED: "Cancelado",
};

function formatDate(value: Date | string | null) {
  if (!value) return "Sem prazo";
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}

export function ProductionBoard({ initialJobs }: { initialJobs: Job[] }) {
  const [jobs, setJobs] = useState(initialJobs);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function transition(jobId: string, status: string) {
    setBusy(jobId);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/production/jobs/${jobId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const payload = await response.json().catch(() => null) as { job?: Job; error?: string } | null;
      if (!response.ok || !payload?.job) throw new Error(payload?.error || "Não foi possível atualizar a produção.");
      setJobs((current) => current.map((item) => item.id === jobId ? { ...item, ...payload.job } : item));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha ao atualizar a produção.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      {message && <p role="alert" className="rounded-2xl border border-rose-300/20 bg-rose-300/10 p-4 text-sm text-rose-100">{message}</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statuses.slice(0, 4).map((status) => (
          <div key={status} className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
            <p className="text-xs uppercase tracking-[0.18em] text-white/45">{labels[status]}</p>
            <p className="mt-3 text-3xl font-black text-white">{jobs.filter((job) => job.status === status).length}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4">
        {jobs.length === 0 ? <div className="rounded-3xl border border-dashed border-white/15 p-8 text-sm text-white/60">Nenhum trabalho de produção aguardando operação.</div> : jobs.map((job) => (
          <article key={job.id} className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 shadow-[0_18px_45px_rgba(2,8,23,0.16)]">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-cyan-200">{labels[job.status] || job.status}</p>
                <h2 className="mt-2 text-xl font-black text-white">{job.product?.title || "Produto sem vínculo"}</h2>
                <p className="mt-1 text-sm text-white/55">SKU {job.product?.sku || "—"} · pedido {job.order?.orderNumber || "interno"} · {job.quantity} unidade(s)</p>
              </div>
              <div className="grid gap-2 text-sm text-white/60 sm:grid-cols-3 xl:min-w-[420px]">
                <span>Material: <strong className="text-white">{job.material || "—"}</strong></span>
                <span>Máquina: <strong className="text-white">{job.printer?.name || "não atribuída"}</strong></span>
                <span>Prazo: <strong className="text-white">{formatDate(job.dueAt)}</strong></span>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {statuses.map((status) => (
                <button key={status} type="button" disabled={busy === job.id || status === job.status} onClick={() => void transition(job.id, status)} className="min-h-10 rounded-full border border-white/10 bg-white/5 px-3 text-xs font-semibold text-white transition hover:-translate-y-0.5 hover:border-cyan-200/40 disabled:cursor-not-allowed disabled:opacity-35">
                  {labels[status]}
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
