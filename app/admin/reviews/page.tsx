"use client";

import { useEffect, useState } from "react";

type Review = { id: string; catalogSku: string; authorName: string; rating: number; title: string | null; body: string | null; photos: string[]; videos: string[]; verifiedPurchase: boolean; approved: boolean; createdAt: string };

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    const response = await fetch("/api/admin/reviews?status=pending", { cache: "no-store" });
    const payload = await response.json().catch(() => null) as { reviews?: Review[]; code?: string } | null;
    if (response.ok) setReviews(payload?.reviews || []);
    else setMessage(payload?.code === "DATABASE_UNAVAILABLE" ? "Banco indisponível; nenhuma avaliação foi fabricada." : "Não foi possível carregar a fila.");
  }

  useEffect(() => { void load(); }, []);

  async function moderate(id: string, approved: boolean) {
    const response = await fetch("/api/admin/reviews", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, approved }) });
    if (!response.ok) setMessage("Não foi possível moderar a avaliação."); else await load();
  }

  return <section className="space-y-6"><div><p className="section-kicker">Prova social · moderação</p><h2 className="section-title">Avaliações reais</h2><p className="section-copy">Aprovar libera texto e mídias somente para o SKU correspondente. Rejeitar mantém o registro fora da vitrine.</p></div>{message && <p role="status" className="rounded-2xl border border-amber-300/20 bg-amber-300/10 p-4 text-sm text-amber-100">{message}</p>}{reviews.length === 0 ? <div className="rounded-3xl border border-dashed border-white/15 p-8 text-sm text-white/55">Nenhuma avaliação pendente neste ambiente.</div> : <div className="space-y-3">{reviews.map((review) => <article key={review.id} className="rounded-3xl border border-white/10 bg-white/[0.03] p-5"><div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between"><div><p className="text-xs uppercase tracking-[0.16em] text-cyan-200/75">{review.catalogSku} · {"★".repeat(review.rating)}</p><h3 className="mt-2 text-lg font-black text-white">{review.title || "Avaliação sem título"}</h3><p className="mt-2 text-sm text-white/65">{review.body || "Sem texto"}</p><p className="mt-3 text-xs text-white/45">Por {review.authorName}{review.verifiedPurchase ? " · compra verificada" : ""} · {review.photos.length} foto(s) · {review.videos.length} vídeo(s)</p></div><div className="flex shrink-0 gap-2"><button type="button" onClick={() => void moderate(review.id, true)} className="rounded-full border border-emerald-300/25 bg-emerald-300/10 px-4 py-2 text-xs font-bold text-emerald-100">Aprovar</button><button type="button" onClick={() => void moderate(review.id, false)} className="rounded-full border border-rose-300/25 bg-rose-300/10 px-4 py-2 text-xs font-bold text-rose-100">Rejeitar</button></div></div></article>)}</div>}</section>;
}
