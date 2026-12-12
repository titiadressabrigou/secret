import type { Product } from "@/lib/catalog";
import { getProductSearchScore } from "@/lib/catalog-content";
import { isProductRealPhoto, isProductVisualVerified } from "@/lib/product-visuals";
import {
  matchesCatalogFacets,
  matchesCatalogGroup,
  parseCatalogPrice,
  readCatalogFacets,
} from "@/lib/catalog-filters";

export const CATALOG_PAGE_SIZE = 18;

function getParam(params: URLSearchParams, key: string) {
  return params.get(key) || "";
}

export function filterCatalogForParams(products: Product[], params: URLSearchParams, limit = 36) {
  const facets = readCatalogFacets(params);
  const category = getParam(params, "category") || "Todas";
  const collection = getParam(params, "collection") || "Todas";
  const intent = getParam(params, "intent");
  const material = getParam(params, "material") || "Todos";
  const availability = getParam(params, "status") || "Todos";
  const mode = getParam(params, "mode") || "all";
  const sort = getParam(params, "sort") || "Destaques";
  const term = getParam(params, "q").trim();
  const minPrice = parseCatalogPrice(params.get("min") || params.get("minPrice"));
  const maxPrice = parseCatalogPrice(params.get("max") || params.get("maxPrice"));
  const custom = params.get("custom") === "1";
  const favoriteIds = (params.get("favorites") || "").split(",").map((value) => value.trim()).filter(Boolean).slice(0, 200);
  const hasFavoriteFilter = params.has("favorites");
  const requestedPage = Number(params.get("page") || 1);
  const requestedSafePage = Number.isFinite(requestedPage) ? Math.max(1, Math.floor(requestedPage)) : 1;

  const matched = products
    .map((product) => ({ product, score: term ? getProductSearchScore(product, term) : 1 }))
    .filter(({ product, score }) =>
      score > 0 &&
      matchesCatalogGroup(product, category, "category") &&
      matchesCatalogGroup(product, collection, "collection") &&
      (!intent || (product.buyingIntents || []).some((value) => value === intent)) &&
      matchesCatalogFacets(product, facets) &&
      (material === "Todos" || material === product.material) &&
      (availability === "Todos" || availability === product.status) &&
      (minPrice === undefined || product.pricePix >= minPrice) &&
      (maxPrice === undefined || product.pricePix <= maxPrice) &&
      (!custom || product.customizable) &&
      (!hasFavoriteFilter || favoriteIds.includes(product.id)) &&
      (mode === "all" || (mode === "real" ? isProductRealPhoto(product) : isProductVisualVerified(product)))
    );

  matched.sort((left, right) => {
    if (term && left.score !== right.score) return right.score - left.score;
    if (sort === "Preço" || sort === "Menor preço") return left.product.pricePix - right.product.pricePix || left.product.id.localeCompare(right.product.id);
    if (sort === "Maior preço") return right.product.pricePix - left.product.pricePix || left.product.id.localeCompare(right.product.id);
    if (sort === "Nome") return left.product.name.localeCompare(right.product.name, "pt-BR") || left.product.id.localeCompare(right.product.id);
    if (sort === "Menor prazo") return Number(left.product.productionWindow.match(/\d+/)?.[0] || 999) - Number(right.product.productionWindow.match(/\d+/)?.[0] || 999) || left.product.id.localeCompare(right.product.id);
    if (sort === "Mais Recentes") return right.product.id.localeCompare(left.product.id);
    return Number(right.product.featured) - Number(left.product.featured) || left.product.id.localeCompare(right.product.id);
  });

  const safeLimit = Math.min(Math.max(Math.floor(limit), 1), 100);
  const totalPages = Math.max(1, Math.ceil(matched.length / CATALOG_PAGE_SIZE));
  const page = Math.min(requestedSafePage, totalPages);
  const offset = (page - 1) * CATALOG_PAGE_SIZE;
  return {
    items: matched.slice(offset, offset + safeLimit).map(({ product }) => product),
    total: matched.length,
    page,
    pageSize: CATALOG_PAGE_SIZE,
  };
}
