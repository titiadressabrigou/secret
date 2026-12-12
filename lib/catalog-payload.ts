import type { Product } from '@/lib/catalog';

export function getCatalogPayloadRevision(products: Pick<Product, 'id'>[]) {
  let hash = 2_166_136_261;
  for (const product of products) {
    const value = `${product.id}\u001f`;
    for (let index = 0; index < value.length; index += 1) {
      hash = Math.imul(hash ^ value.charCodeAt(index), 16_777_619) >>> 0;
    }
  }
  return `${products.length}-${hash.toString(16).padStart(8, '0')}`;
}

export function isCompleteCatalogPayload(payload: unknown, expectedTotal: number, expectedRevision?: string): payload is { total: number; items: Product[]; revision?: string } {
  if (!payload || typeof payload !== 'object') return false;
  const candidate = payload as { total?: unknown; items?: unknown; revision?: unknown };
  if (candidate.total !== expectedTotal || !Array.isArray(candidate.items) || candidate.items.length !== expectedTotal) return false;
  if (expectedRevision && candidate.revision !== expectedRevision) return false;
  const ids = new Set<string>();
  return candidate.items.every((item: Product) => {
    if (!item || typeof item.id !== 'string' || !item.id || ids.has(item.id)) return false;
    ids.add(item.id);
    return ['name', 'sku', 'category', 'subcategory', 'theme', 'collection', 'description', 'material', 'finish', 'productionWindow'].every((key) => typeof item[key as keyof Product] === 'string') &&
      Number.isFinite(item.pricePix) && item.pricePix >= 0 && Number.isFinite(item.priceCard) &&
      ['images', 'tags', 'colors'].every((key) => Array.isArray(item[key as keyof Product]) && (item[key as 'images'] as unknown[]).every((value) => typeof value === 'string')) &&
      item.images.length > 0 && !item.images.some((url) => /placeholder/i.test(url));
  });
}
