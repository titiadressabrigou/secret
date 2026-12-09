import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ProjectLicenseStatus, ProjectStatus } from "@prisma/client";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Projetos e portfólio de impressão 3D",
  description: "Projetos publicados pela MDH 3D com licença e uso de imagem aprovados.",
  alternates: { canonical: "/projetos" },
};

export default async function PublicProjectsPage() {
  const projects = (await canConnectToDatabase())
    ? await prisma.project.findMany({
      where: { status: ProjectStatus.PUBLISHED, licenseStatus: ProjectLicenseStatus.VERIFIED, imageUseApproved: true },
      orderBy: { updatedAt: "desc" },
      take: 60,
      include: { assets: { where: { isPublic: true, assetType: { in: ["image", "preview", "thumbnail"] } }, include: { fileAsset: { select: { publicUrl: true } } }, orderBy: { createdAt: "asc" }, take: 1 } },
    }).catch(() => [])
    : [];

  const siteUrl = getSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Projetos MDH 3D",
    url: `${siteUrl}/projetos`,
    mainEntity: { "@type": "ItemList", itemListElement: projects.map((project, index) => ({ "@type": "ListItem", position: index + 1, name: project.name, url: `${siteUrl}/projetos#${project.slug || project.id}` })) },
  };

  return (
    <main className="experience-container py-12 lg:py-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="max-w-3xl">
        <p className="section-kicker">Project Studio · portfólio autorizado</p>
        <h1 className="section-title">Projetos que passaram pela bancada.</h1>
        <p className="section-copy">Cada item publicado aqui depende de licença comercial verificada, mídia aprovada e validação de fabricação. Nada é exibido como caso real sem registro operacional.</p>
      </header>
      {projects.length === 0 ? (
        <section className="glass-card mt-10 max-w-2xl">
          <h2 className="text-xl font-black text-white">O portfólio está sendo preparado.</h2>
          <p className="mt-3 text-sm leading-7 text-white/65">Enquanto os projetos passam por revisão, veja as peças disponíveis no catálogo ou envie uma ideia sob medida.</p>
          <div className="mt-6 flex flex-wrap gap-3"><Link href="/catalogo" className="btn-primary">Ver catálogo</Link><Link href="/imagem-para-impressao-3d" className="btn-secondary">Pedir sob medida</Link></div>
        </section>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => {
            const image = project.assets[0]?.fileAsset.publicUrl;
            return <article id={project.slug || project.id} key={project.id} className="group overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.035] transition duration-300 hover:-translate-y-1 hover:border-cyan-200/30">
              <div className="relative aspect-[4/3] overflow-hidden bg-slate-900">{image ? <Image src={image} alt={project.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw" className="object-cover transition duration-500 group-hover:scale-[1.035]" /> : <div className="grid h-full place-items-center text-sm text-white/45">Mídia não disponível</div>}</div>
              <div className="p-5"><p className="text-xs uppercase tracking-[0.16em] text-cyan-200/80">Projeto publicado</p><h2 className="mt-2 text-xl font-black text-white">{project.name}</h2>{project.description && <p className="mt-3 text-sm leading-6 text-white/60">{project.description}</p>}{project.sourceAuthor && <p className="mt-4 text-xs text-white/45">Autoridade informada: {project.sourceAuthor}</p>}</div>
            </article>;
          })}
        </div>
      )}
    </main>
  );
}
