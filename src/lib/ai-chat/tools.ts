import "server-only";

import { findCatalogProductBySlug } from "@/lib/catalog-repository";
import { searchCatalogDal } from "@/src/lib/platform/data/catalog-dal";
import { getSellablePrice } from "@/lib/catalog-pricing-policy";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import type { Product } from "@/lib/catalog";

export const AI_TOOL_NAMES = [
  "searchProducts",
  "getProduct",
  "getPublicPrice",
  "getLeadTime",
  "getPolicy",
  "createHandoff",
] as const;

export type AiToolName = typeof AI_TOOL_NAMES[number];

export class AiToolError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "AiToolError";
    this.code = code;
  }
}

function asProduct(value: unknown): Product {
  if (!value || typeof value !== "object") throw new AiToolError("PRODUCT_NOT_FOUND", "Produto não encontrado.");
  return value as Product;
}

export async function executeAiTool(name: AiToolName, input: Record<string, unknown>) {
  if (!AI_TOOL_NAMES.includes(name)) throw new AiToolError("TOOL_NOT_ALLOWED", "Ferramenta não autorizada.");

  if (name === "searchProducts") {
    const query = String(input.query || "").trim().slice(0, 120);
    const result = await searchCatalogDal({ q: query, limit: 8, sort: "relevance" });
    return { total: result.total, products: result.items.map((product) => ({ id: product.id, slug: product.slug, name: product.name, sku: product.sku, pricePix: product.pricePix, priceCard: product.priceCard, category: product.category, material: product.material, availability: product.status })) };
  }

  if (name === "getProduct") {
    const slug = String(input.slug || input.id || "").trim();
    const product = await findCatalogProductBySlug(slug);
    if (!product) throw new AiToolError("PRODUCT_NOT_FOUND", "Produto não encontrado no catálogo público.");
    return { id: product.id, slug: product.slug, name: product.name, sku: product.sku, description: product.description, pricePix: product.pricePix, priceCard: product.priceCard, material: product.material, colors: product.colors, productionWindow: product.productionWindow, availability: product.status };
  }

  if (name === "getPublicPrice") {
    const slug = String(input.slug || input.id || "").trim();
    const quantity = Math.min(20, Math.max(1, Number(input.quantity || 1)));
    if (!Number.isInteger(quantity)) throw new AiToolError("INVALID_QUANTITY", "Quantidade inválida.");
    const product = asProduct(await findCatalogProductBySlug(slug));
    const price = getSellablePrice(product);
    return { productId: product.id, quantity, unitPricePix: price.pricePix, unitPriceCard: price.priceCard, totalPix: Number((price.pricePix * quantity).toFixed(2)), totalCard: Number((price.priceCard * quantity).toFixed(2)), pricingVersion: price.pricingVersion };
  }

  if (name === "getLeadTime") {
    const product = asProduct(await findCatalogProductBySlug(String(input.slug || input.id || "")));
    return { productId: product.id, productionWindow: product.productionWindow, status: product.status };
  }

  if (name === "getPolicy") {
    const topic = String(input.topic || "geral").trim().toLowerCase();
    if (await canConnectToDatabase()) {
      const article = await prisma.knowledgeArticle.findFirst({
        where: { status: "PUBLISHED", tags: { has: topic } },
        orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
        select: { slug: true, title: true, content: true },
      }).catch(() => null);
      if (article) return { topic, answer: article.content, source: article.slug, title: article.title };
    }
    const policies: Record<string, string> = {
      pagamento: "O pagamento é confirmado pelo provedor antes da produção.",
      envio: "O prazo e o frete são mostrados antes da confirmação do checkout.",
      troca: "As condições de troca, arrependimento e atendimento estão nas políticas públicas da MDH3D.",
      personalizado: "Projetos personalizados passam por revisão humana antes do preço definitivo.",
      geral: "A MDH3D informa preço, material, prazo e condições antes da compra.",
    };
    return { topic, answer: policies[topic] || policies.geral };
  }

  return { handoffRequired: true, reason: String(input.reason || "Solicitação encaminhada para atendimento humano.").slice(0, 500) };
}
