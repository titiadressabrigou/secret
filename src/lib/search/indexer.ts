import "server-only";

import { ProductStatus, ProductVisibility, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const synonymGroups = [
  ["suporte celular", "porta celular", "holder telefone"],
  ["suporte headset", "porta fone", "suporte fone"],
  ["chaveiro", "keychain", "pingente"],
  ["organizador", "organização", "arrumador"],
  ["presente", "lembrança", "brinde"],
];

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim();
}

function synonymsFor(value: string) {
  const normalized = normalize(value);
  return synonymGroups.filter((group) => group.some((term) => normalized.includes(normalize(term)))).flatMap((group) => group.map(normalize));
}

export async function rebuildProductSearchIndex(actorId?: string) {
  const products = await prisma.product.findMany({
    where: { visibility: ProductVisibility.PUBLIC, status: { not: ProductStatus.ARCHIVED } },
    select: { id: true, title: true, description: true, searchText: true, material: true, tags: true, subcategory: true, categoryId: true, featured: true, stock: true, readyToShip: true },
    orderBy: { updatedAt: "asc" },
    take: 10_000,
  });

  let indexed = 0;
  await prisma.$transaction(async (tx) => {
    await tx.productSearchIndex.deleteMany({
      where: products.length ? { productId: { notIn: products.map((product) => product.id) } } : {},
    });
    for (const product of products) {
      const text = normalize([product.title, product.description, product.searchText, product.material, product.subcategory, ...product.tags].filter(Boolean).join(" "));
      const synonyms = synonymsFor(text);
      await tx.productSearchIndex.upsert({
        where: { productId: product.id },
        update: { normalizedText: text, synonyms, availability: product.readyToShip && product.stock > 0 ? "ready" : "made_to_order", relevanceScore: product.featured ? 1 : 0, indexedAt: new Date() },
        create: { productId: product.id, normalizedText: text, synonyms, availability: product.readyToShip && product.stock > 0 ? "ready" : "made_to_order", relevanceScore: product.featured ? 1 : 0 },
      });
      indexed += 1;
    }
    await tx.adminActionLog.create({
      data: { actorId, action: "CATALOG_SEARCH_INDEX_REBUILT", entityType: "ProductSearchIndex", summary: `Índice de catálogo atualizado com ${indexed} produto(s).`, metadata: { indexed } as Prisma.InputJsonValue },
    }).catch(() => null);
  });
  return { indexed };
}
