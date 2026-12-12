"use client";

import { AdminCommandCenterPreview } from "@/src/components/preview/neoglass/AdminCommandCenterPreview";
import { CinematicProductPreview } from "@/src/components/preview/neoglass/CinematicProductPreview";
import { DropRailPreview } from "@/src/components/preview/neoglass/DropRailPreview";
import { Hero3DShowcasePreview } from "@/src/components/preview/neoglass/Hero3DShowcasePreview";
import { MobileNeonPreview } from "@/src/components/preview/neoglass/MobileNeonPreview";
import { NeoGlassHeaderPreview } from "@/src/components/preview/neoglass/NeoGlassHeaderPreview";
import { NeonSearchPreview } from "@/src/components/preview/neoglass/NeonSearchPreview";
import { ProductGlassCardPreview } from "@/src/components/preview/neoglass/ProductGlassCardPreview";
import { QuoteConfiguratorPreview } from "@/src/components/preview/neoglass/QuoteConfiguratorPreview";
import { AnimePetEngine } from "@/components/anime-pets/anime-pet-engine";
import type { NeoGlassPreviewData, NeoGlassPreviewProduct, NeoGlassVisualVariant } from "@/src/components/preview/neoglass/types";

type NeoGlassPreviewShellProps = {
  data: NeoGlassPreviewData;
  query: string;
  category: string;
  filteredProducts: NeoGlassPreviewProduct[];
  onQueryChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  variant: NeoGlassVisualVariant;
  onVariantChange: (value: NeoGlassVisualVariant) => void;
};

const comparisonRows = [
  ["Tema atual", "Loja funcional preservada", "Preview não altera páginas públicas existentes"],
  ["Neo Glass", "Contraste neon e leitura de marketplace", "Teste visual em modo preview"],
  ["Editorial Industrial", "Grade silenciosa e foco no produto", "Teste visual em modo preview"],
  ["Anime Studio", "Energia original e decorativa", "Teste visual em modo preview"],
  ["Catálogo", "Fonte real mantida", "Produtos e preços renderizados sem escrita em dados"],
];

export function NeoGlassPreviewShell({
  data,
  query,
  category,
  filteredProducts,
  onQueryChange,
  onCategoryChange,
  variant,
  onVariantChange,
}: NeoGlassPreviewShellProps) {
  const productsToShow = filteredProducts.length ? filteredProducts : data.featuredProducts;

  return (
    <div className="neoglass-preview" data-visual-variant={variant}>
      <div className="neo-ambient" aria-hidden="true" />
      <NeoGlassHeaderPreview whatsappUrl={data.whatsappUrl} catalogUrl={data.catalogUrl} />
      <section className="neo-section neo-variant-switcher" aria-labelledby="neo-variant-title">
        <div><p className="neo-eyebrow" id="neo-variant-title">Direção artística comparável</p><p className="neo-variant-copy">Escolha uma das três leituras. Nenhuma métrica visual é tratada como resultado de negócio.</p></div>
        <div className="neo-variant-options" role="tablist" aria-label="Direções artísticas do preview">
          {data.visualOptions.map((option) => <button key={option.id} type="button" role="tab" aria-selected={variant === option.id} className={variant === option.id ? "neo-variant-option is-active" : "neo-variant-option"} onClick={() => onVariantChange(option.id)}><strong>{option.label}</strong><small>{option.summary}</small></button>)}
        </div>
      </section>
      <Hero3DShowcasePreview
        product={data.heroProduct}
        metrics={data.metrics}
        whatsappUrl={data.whatsappUrl}
        catalogUrl={data.catalogUrl}
      />
      <AnimePetEngine enabled preview />

      <NeonSearchPreview
        query={query}
        category={category}
        categories={data.categories}
        resultCount={productsToShow.length}
        onQueryChange={onQueryChange}
        onCategoryChange={onCategoryChange}
      />

      <section className="neo-section neo-catalog-grid-section" data-testid="neoglass-catalog-section">
        <div className="neo-section-heading">
          <p className="neo-eyebrow">Catalog marketplace neon</p>
          <h2>Produtos reais da MDH3D em cards premium.</h2>
        </div>
        <div className="neo-product-grid">
          {productsToShow.map((product) => (
            <ProductGlassCardPreview key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="neo-section neo-drops-section" data-testid="neoglass-drops">
        <div className="neo-section-heading">
          <p className="neo-eyebrow">STLFLIX rails</p>
          <h2>Drops e coleções para navegação estilo streaming.</h2>
        </div>
        <div className="neo-rails-stack">
          {data.dropRails.map((rail) => (
            <DropRailPreview key={rail.id} rail={rail} />
          ))}
        </div>
      </section>

      <CinematicProductPreview product={data.cinematicProduct} />
      <QuoteConfiguratorPreview whatsappUrl={data.whatsappUrl} />
      <AdminCommandCenterPreview metrics={data.metrics} />
      <MobileNeonPreview products={data.featuredProducts} whatsappUrl={data.whatsappUrl} />

      <section className="neo-section neo-comparison" data-testid="neoglass-comparison">
        <div className="neo-section-heading">
          <p className="neo-eyebrow">Antes/depois</p>
          <h2>Comparação visual antes de qualquer tema final.</h2>
        </div>
        <div className="neo-comparison-table" role="table" aria-label="Comparação antes e depois do preview NeoGlass">
          <div role="row" className="neo-comparison-head">
            <span role="columnheader">Área</span>
            <span role="columnheader">Estado</span>
            <span role="columnheader">Decisão segura</span>
          </div>
          {comparisonRows.map(([area, state, decision]) => (
            <div key={area} role="row">
              <span role="cell">{area}</span>
              <span role="cell">{state}</span>
              <span role="cell">{decision}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
