import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, SlidersHorizontal } from "lucide-react";
import { CatalogExplorerLoader } from "@/components/catalog-explorer-loader";
import { toCatalogClientProducts } from "@/lib/catalog-client-product";
import { StorefrontSearchBox } from "@/components/storefront-search-box";
import { getCatalogSnapshot } from "@/lib/catalog-repository";
import { getSiteUrl } from "@/lib/env";
import { formatCurrency } from "@/lib/utils";
import { CATALOG_PAGE_SIZE, filterCatalogForParams } from "@/lib/catalog-server-filter";
import { getCatalogGameIdentity } from "@/lib/catalog-filters";

export const dynamic = "force-dynamic";
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Busca MDH 3D",
  description: "Busque produtos da MDH 3D com filtro por categoria, material, personalizacao, disponibilidade e faixa de preco.",
  alternates: { canonical: `${getSiteUrl()}/busca` },
};

export default async function BuscaPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const catalog = await getCatalogSnapshot();
  const rawSearchParams = await searchParams;
  const params = new URLSearchParams();
  Object.entries(rawSearchParams || {}).forEach(([key, value]) => params.set(key, Array.isArray(value) ? value[0] || "" : value || ""));
  const pageResult = filterCatalogForParams(catalog, params, CATALOG_PAGE_SIZE);
  const initialProducts = toCatalogClientProducts(pageResult.items);
  const filterOptions = {
    categories: [...new Set(catalog.map((product) => product.category))].sort((left, right) => left.localeCompare(right, "pt-BR")),
    universes: [...new Set(catalog.map((product) => getCatalogGameIdentity(product).universe).filter(Boolean))].sort(),
    characters: [...new Set(catalog.flatMap((product) => getCatalogGameIdentity(product).characters))].sort(),
    materials: [...new Set(catalog.map((product) => product.material).filter(Boolean))].sort(),
    objectTypes: [...new Set(catalog.map((product) => product.objectType).filter((value): value is NonNullable<typeof value> => Boolean(value)))].sort(),
  };
  const minPrice = catalog.length ? Math.min(...catalog.map((product) => product.pricePix)) : 0;
  const readyToShipCount = catalog.filter((product) => product.readyToShip).length;
  const customizableCount = catalog.filter((product) => product.customizable).length;

  return (
    <main className="mdh-commerce-surface mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <section className="rounded-[32px] border border-white/10 bg-[linear-gradient(135deg,rgba(8,19,27,0.98),rgba(7,16,22,0.94))] p-6 shadow-[0_24px_80px_rgba(2,8,23,0.3)] md:p-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_0.78fr] lg:items-end">
          <div>
            <p className="section-kicker">Busca comercial</p>
            <h1 className="mt-2 text-4xl font-black text-white md:text-5xl">Encontre rápido o produto certo para comprar.</h1>
            <p className="mt-4 max-w-3xl text-base leading-7 text-white/68">
              A busca usa sinonimos do catalogo, aceita erro pequeno de digitacao, guarda recentes no navegador e mantem URL compartilhavel para retomada.
            </p>
            <div className="mt-6 max-w-3xl">
              <StorefrontSearchBox
                actionPath="/busca"
                placeholder="Busque por nome, uso, categoria, lote ou personalizacao..."
                quickQueries={["chaveiro personalizado", "luminaria personalizada", "organizador de mesa", "brindes em lote"]}
              />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/catalogo" className="btn-secondary gap-2 px-4 py-2 text-sm">
                <SlidersHorizontal className="h-4 w-4" /> Ver catalogo completo
              </Link>
              <Link href="/imagem-para-impressao-3d" className="btn-secondary gap-2 px-4 py-2 text-sm">
                <ArrowRight className="h-4 w-4" /> Pedir sob medida
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              ["Faixa inicial", formatCurrency(minPrice)],
              ["Personalizaveis", customizableCount.toLocaleString("pt-BR")],
              ["Pronta entrega", readyToShipCount.toLocaleString("pt-BR")],
              ["Catalogo curado", catalog.length.toLocaleString("pt-BR")],
            ].map(([label, value]) => (
              <div key={label} className="rounded-[20px] border border-white/10 bg-white/[0.05] p-4">
                <p className="text-[11px] font-black uppercase tracking-[0.14em] text-white/46">{label}</p>
                <p className="mt-2 text-2xl font-black text-white">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-8">
        <CatalogExplorerLoader initialProducts={initialProducts} totalResults={pageResult.total} page={pageResult.page} filterOptions={filterOptions} basePath="/busca" initialOrder="Destaques" />
      </section>
    </main>
  );
}
