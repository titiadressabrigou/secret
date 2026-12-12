"use client";

import type { ComponentProps } from "react";
import { CatalogExplorer } from "@/components/catalog-explorer";
import type { Product } from "@/lib/catalog";

type Props = Omit<ComponentProps<typeof CatalogExplorer>, "products" | "syncUrl"> & {
  initialProducts: Product[];
  totalResults: number;
  page: number;
};

export function CatalogExplorerLoader({ initialProducts, totalResults, page, ...explorerProps }: Props) {
  return (
    <div data-catalog-load-state="ready" data-catalog-loaded-count={initialProducts.length} data-catalog-total={totalResults}>
      <CatalogExplorer products={initialProducts} totalResults={totalResults} serverPage={page} serverPaginated {...explorerProps} />
    </div>
  );
}
