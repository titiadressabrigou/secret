"use client";

import { useEffect, useState } from "react";

type Article = { id: string; slug: string; title: string; content: string; tags: string[]; status: string; updatedAt: string };

export default function AdminKnowledgePage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [form, setForm] = useState({ slug: "", title: "", content: "", tags: "" });
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const response = await fetch("/api/admin/knowledge", { cache: "no-store" });
    const payload = await response.json().catch(() => null) as { articles?: Article[]; code?: string } | null;
    if (response.ok) setArticles(payload?.articles || []);
    else setMessage(payload?.code === "DATABASE_UNAVAILABLE" ? "Banco indisponível; nenhum artigo foi inventado." : "Não foi possível carregar a base.");
  }

  useEffect(() => { void load(); }, []);

  async function create(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage(null);
    try {
      const response = await fetch("/api/admin/knowledge", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean) }) });
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(payload?.error || "Não foi possível salvar.");
      setForm({ slug: "", title: "", content: "", tags: "" }); setMessage("Artigo salvo como rascunho. Publique somente após revisão."); await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha ao salvar."); }
    finally { setBusy(false); }
  }

  async function publish(article: Article) {
    setBusy(true); setMessage(null);
    const response = await fetch(`/api/admin/knowledge/${article.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: article.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED" }) });
    if (!response.ok) setMessage("Não foi possível alterar o status."); else await load();
    setBusy(false);
  }

  return <section className="space-y-6"><div><p className="section-kicker">MDH-01 · fontes aprovadas</p><h2 className="section-title">Base de atendimento</h2><p className="section-copy">O agente consulta somente artigos publicados e o catálogo real. Rascunhos nunca entram no contexto público.</p></div><div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]"><form onSubmit={create} className="glass-card space-y-4"><h3 className="text-lg font-black text-white">Novo artigo</h3><input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="slug-do-artigo" className="field-base" /><input required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Título" className="field-base" /><textarea required minLength={10} value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} placeholder="Política aprovada para o agente" rows={8} className="field-base resize-y" /><input value={form.tags} onChange={(event) => setForm({ ...form, tags: event.target.value })} placeholder="tags separadas por vírgula: envio, troca" className="field-base" /><button disabled={busy} className="btn-primary w-full">Salvar rascunho</button>{message && <p role="status" className="text-sm text-cyan-100">{message}</p>}</form><div className="space-y-3">{articles.length === 0 ? <div className="rounded-3xl border border-dashed border-white/15 p-8 text-sm text-white/55">Nenhum artigo persistido neste ambiente.</div> : articles.map((article) => <article key={article.id} className="rounded-3xl border border-white/10 bg-white/[0.03] p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs uppercase tracking-[0.16em] text-cyan-200/75">{article.status} · {article.slug}</p><h3 className="mt-1 text-lg font-black text-white">{article.title}</h3></div><button type="button" disabled={busy} onClick={() => void publish(article)} className="btn-secondary text-xs">{article.status === "PUBLISHED" ? "Retirar publicação" : "Publicar"}</button></div><p className="mt-3 line-clamp-3 text-sm leading-6 text-white/60">{article.content}</p><p className="mt-3 text-xs text-white/40">Tags: {article.tags.join(", ") || "sem tags"}</p></article>)}</div></div></section>;
}
