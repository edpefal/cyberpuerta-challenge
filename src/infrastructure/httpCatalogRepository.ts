import type { CatalogPageRequest, CatalogRepository } from '../domain/catalogRepository';
import type { Product, ProductAttribute } from '../domain/product';

const TIMEOUT_MS = 10_000;

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null;
const text = (value: unknown) => (typeof value === 'string' ? value : '');
const amount = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

function toAttributes(value: unknown): ProductAttribute[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isObject)
    .map((a) => ({ title: text(a.title), value: text(a.value) }))
    .filter((a) => a.title && a.value);
}

/** Items without identity, title or price cannot be sold, so they are dropped. */
function toProduct(dto: unknown): Product | null {
  if (!isObject(dto)) return null;
  const id = text(dto.id);
  const title = text(dto.title);
  const price = amount(dto.price);
  if (!id || !title || price <= 0) return null;
  const rating = isObject(dto.rating) ? dto.rating : {};
  return {
    id,
    title,
    price,
    sku: text(dto.sku),
    listPrice: amount(dto.listPrice),
    discountPercent: amount(dto.discountPercent),
    stock: amount(dto.stock),
    imageUrl: text(dto.picture) || null,
    rating: { global: amount(rating.global), total: amount(rating.total) },
    attributes: toAttributes(dto.attributes),
  };
}

export function createHttpCatalogRepository(baseUrl: string): CatalogRepository {
  return {
    async getPage({ page, pageSize, simulate, signal }: CatalogPageRequest) {
      const controller = new AbortController();
      const abort = () => controller.abort();
      const timeout = setTimeout(abort, TIMEOUT_MS);
      signal?.addEventListener('abort', abort);
      if (signal?.aborted) abort();

      try {
        const query = `page=${page}&pageSize=${pageSize}${simulate ? `&simulate=${simulate}` : ''}`;
        // The API allows an hour of HTTP caching; stock and price must be revalidated.
        const response = await fetch(`${baseUrl}?${query}`, {
          cache: 'no-cache',
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Catalog request failed: HTTP ${response.status}`);

        const body: unknown = await response.json();
        if (!isObject(body) || !Array.isArray(body.items) || !isObject(body.meta)) {
          throw new Error('Catalog response has an unexpected shape');
        }
        const { total, totalPages } = body.meta;
        if (!isCount(total) || !isCount(totalPages) || (totalPages === 0 && body.items.length > 0)) {
          throw new Error('Catalog response has invalid pagination');
        }
        return {
          items: body.items.map(toProduct).filter((p): p is Product => p !== null),
          total,
          totalPages,
        };
      } finally {
        clearTimeout(timeout);
        signal?.removeEventListener('abort', abort);
      }
    },
  };
}
