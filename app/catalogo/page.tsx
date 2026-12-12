import Link from "next/link";
import type { Metadata } from "next";
import { CatalogExplorerLoader } from "@/components/catalog-explorer-loader";
import { CATALOG_INITIAL_PRODUCT_COUNT, toCatalogClientProducts } from "@/lib/catalog-client-product";
import { getCatalogSnapshot } from "@/lib/catalog-repository";
import { getSiteUrl } from "@/lib/env";
import { CatalogDirectories } from "@/components/catalog-directories";
import { filterCatalogForParams } from "@/lib/catalog-server-filter";
import { getCatalogPayloadRevision } from "@/lib/catalog-payload";

export const metadata: Metadata = {
  title: "Catálogo MDH 3D",
  description: "Encontre chaveiros, chibis, peças de games e utilidades em impressão 3D. Filtre por universo, material e preço.",
  alternates: { canonical: "/catalogo" },
};
export const revalidate = 300;
export const dynamic = "force-dynamic";

export default async function CatalogPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const catalog = await getCatalogSnapshot();
  const rawSearchParams = await searchParams;
  const params = new URLSearchParams();
  Object.entries(rawSearchParams || {}).forEach(([key, value]) => params.set(key, Array.isArray(value) ? value[0] || "" : value || ""));
  const initialProducts = toCatalogClientProducts(filterCatalogForParams(catalog, params, CATALOG_INITIAL_PRODUCT_COUNT).items);
  const siteUrl = getSiteUrl();
  const breadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Catálogo", item: siteUrl + "/catalogo" },
    ],
  };
  return (
    <div className="experience-container mdh-commerce-surface py-8 lg:py-12" data-official-product-count={catalog.length} data-catalog-source="public-catalog">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb).replace(/</g, "\\u003c") }} />
      <p className="text-xs text-slate-300"><Link href="/">Início</Link> / Catálogo</p>
      <div className="experience-section-heading mt-6"><div><p className="section-kicker">Catálogo MDH 3D</p><h1 className="!text-4xl !font-semibold !tracking-tight">Escolha sua próxima peça.</h1><p>Compare opções reais de tamanho, material, personalização, prazo e preço antes de adicionar ao carrinho.</p></div><Link href="/sob-medida" className="btn-secondary">Quero algo sob medida ↗</Link></div>
      <div className="mdh-catalog-signal" aria-label="Resumo do catálogo">
        <span><strong>{catalog.length.toLocaleString("pt-BR")}</strong> itens publicados</span>
        <span><strong>{catalog.filter((product) => product.readyToShip || product.status === "Pronta entrega").length.toLocaleString("pt-BR")}</strong> pronta entrega</span>
        <span><strong>{catalog.filter((product) => product.customizable).length.toLocaleString("pt-BR")}</strong> personalizáveis</span>
        <span>Pagamento e frete aparecem antes da confirmação</span>
      </div>
      <section aria-label="Confiança e compra" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Compra segura via checkout externo", "O pagamento é confirmado pelo provedor antes da produção."],
          ["Feito sob encomenda", "Quando indicado no item, produzimos após a confirmação do pedido."],
          ["Políticas claras", "Consulte envio, troca e o CDC antes de finalizar."],
          ["Atendimento humano", "Fale com a equipe pelo WhatsApp quando precisar de orientação."],
        ].map(([title, body]) => (
          <div key={title} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <p className="text-sm font-semibold text-white">{title}</p>
            <p className="mt-1 text-xs leading-5 text-white/55">{body}</p>
          </div>
        ))}
      </section>
      <CatalogDirectories products={catalog} />
      <CatalogExplorerLoader initialProducts={initialProducts} expectedTotal={catalog.length} expectedRevision={getCatalogPayloadRevision(catalog)} initialOrder="Destaques" prioritizeInitialImages />
    </div>
  );
}
