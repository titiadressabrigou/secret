import { getAiContextDal } from "@/src/lib/platform/data/ai-context-dal";
import { searchCatalogDal } from "@/src/lib/platform/data/catalog-dal";

export async function retrieveAiChatContext(query: string) {
  const [context, search] = await Promise.all([
    getAiContextDal(),
    searchCatalogDal({ q: query.trim().slice(0, 120), limit: 5, sort: "relevance" }),
  ]);
  return {
    ...context,
    products: search.items.slice(0, 5).map((product) => ({
      id: product.id,
      name: product.name,
      sku: product.sku,
      pricePix: product.pricePix,
      priceCard: product.priceCard,
      category: product.category,
    })),
  };
}
