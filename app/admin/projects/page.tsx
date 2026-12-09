"use client";

import { useEffect, useState } from "react";
import { ProjectConvertForm } from "@/components/admin/project-convert-form";

type Project = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  licenseStatus: string;
  commercialPhysicalUse: boolean;
  commercialDigitalUse: boolean;
  imageUseApproved: boolean;
  productId: string | null;
  sourceUrl: string | null;
  sourceAuthor: string | null;
  counts: { assets: number; licenses: number; versions: number };
  updatedAt: string;
};

export default function AdminProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [form, setForm] = useState({ name: "", description: "", sourceUrl: "", sourceAuthor: "" });
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const response = await fetch("/api/admin/projects", { cache: "no-store" });
    const payload = await response.json().catch(() => null) as { projects?: Project[]; code?: string } | null;
    setEnabled(response.ok);
    if (response.ok) setProjects(payload?.projects || []);
    else setMessage(payload?.code === "PROJECT_STUDIO_DISABLED" ? "Project Studio está desligado por feature flag." : "Não foi possível carregar o Project Studio.");
  }

  useEffect(() => { void load(); }, []);

  async function createProject(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, licenseStatus: "UNKNOWN", status: "DRAFT" }),
      });
      const payload = await response.json().catch(() => null) as { project?: Project; error?: string } | null;
      if (!response.ok || !payload?.project) throw new Error(payload?.error || "Não foi possível criar o projeto.");
      setProjects((current) => [payload.project!, ...current]);
      setForm({ name: "", description: "", sourceUrl: "", sourceAuthor: "" });
      setMessage("Rascunho criado. Complete arquivos, licença, custo e validação antes de publicar.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha ao criar projeto.");
    } finally {
      setBusy(false);
    }
  }

  async function importCsv() {
    if (!file) return;
    setBusy(true);
    setMessage(null);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/admin/projects/import", { method: "POST", headers: { "Idempotency-Key": crypto.randomUUID() }, body });
      const payload = await response.json().catch(() => null) as { projectIds?: string[]; error?: string } | null;
      if (!response.ok) throw new Error(payload?.error || "Não foi possível importar o CSV.");
      setMessage(`${payload?.projectIds?.length || 0} projeto(s) importado(s) para revisão.`);
      setFile(null);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha na importação.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-kicker">MDH Project Studio</p>
          <h2 className="section-title">Projetos, licenças e publicação</h2>
          <p className="section-copy">Rascunhos só entram no catálogo depois de licença, mídia, custo e fabricação validados.</p>
        </div>
        <span className={`rounded-full border px-4 py-2 text-xs font-bold ${enabled ? "border-emerald-300/30 bg-emerald-300/10 text-emerald-100" : "border-amber-300/30 bg-amber-300/10 text-amber-100"}`}>{enabled ? "Studio conectado" : "Studio protegido"}</span>
      </div>
      {message && <p role="status" className="mb-5 rounded-2xl border border-cyan-200/20 bg-cyan-200/10 p-4 text-sm text-cyan-50">{message}</p>}
      <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
        <div className="space-y-5">
          <form onSubmit={createProject} className="glass-card space-y-4">
            <h3 className="text-lg font-black text-white">Novo rascunho</h3>
            <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Nome do projeto" className="field-base" />
            <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Descrição interna/publicável" rows={4} className="field-base resize-y" />
            <input type="url" value={form.sourceUrl} onChange={(event) => setForm({ ...form, sourceUrl: event.target.value })} placeholder="URL de origem/licença" className="field-base" />
            <input value={form.sourceAuthor} onChange={(event) => setForm({ ...form, sourceAuthor: event.target.value })} placeholder="Autor ou titular" className="field-base" />
            <button disabled={busy || enabled === false} className="btn-primary w-full">{busy ? "Salvando…" : "Criar rascunho"}</button>
          </form>
          <div className="glass-card space-y-4">
            <h3 className="text-lg font-black text-white">Importação controlada</h3>
            <p className="text-sm leading-6 text-white/60">CSV cria projetos em revisão, detecta duplicidades e nunca publica automaticamente.</p>
            <input type="file" accept=".csv,text/csv" onChange={(event) => setFile(event.target.files?.[0] || null)} className="block w-full text-sm text-white/70" />
            <button type="button" disabled={!file || busy || enabled === false} onClick={() => void importCsv()} className="btn-secondary w-full">Importar CSV para revisão</button>
          </div>
        </div>
        <div className="space-y-3">
          {projects.length === 0 ? <div className="rounded-3xl border border-dashed border-white/15 p-8 text-sm text-white/60">Nenhum projeto persistido neste ambiente.</div> : projects.map((project) => (
            <article key={project.id} className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div><p className="text-xs uppercase tracking-[0.16em] text-cyan-200">{project.status}</p><h3 className="mt-1 text-lg font-black text-white">{project.name}</h3><p className="mt-1 text-sm text-white/55">{project.description || "Sem descrição"}</p></div>
                <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/65">Licença: {project.licenseStatus}</span>
              </div>
              <div className="mt-4 grid gap-2 text-xs text-white/55 sm:grid-cols-3"><span>Arquivos: {project.counts.assets}</span><span>Licenças: {project.counts.licenses}</span><span>Versões: {project.counts.versions}</span></div>
              <p className="mt-4 text-xs text-white/40">Atualizado em {new Intl.DateTimeFormat("pt-BR").format(new Date(project.updatedAt))}</p>
              {project.status === "READY" && !project.productId && <ProjectConvertForm projectId={project.id} onDone={() => void load()} />}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
