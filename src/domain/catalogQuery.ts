import type { Product } from './product';

export type SortOrder = 'relevance' | 'priceAsc' | 'priceDesc';

export type CatalogQuery = {
  text: string;
  capacity: string | null;
  inStockOnly: boolean;
  sort: SortOrder;
};

export const emptyQuery: CatalogQuery = {
  text: '',
  capacity: null,
  inStockOnly: false,
  sort: 'relevance',
};

/** True when the query narrows the catalog (sorting alone does not). */
export const isFiltering = (query: CatalogQuery) =>
  query.text.trim() !== '' || query.capacity !== null || query.inStockOnly;

export const normalizeText = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** "1 tb" and "1TB" are the same capacity. */
export function capacityOf(product: Product): string | null {
  const value = product.attributes.find((a) => a.title === 'Capacidad')?.value;
  return value?.replace(/\s+/g, '').toUpperCase() || null;
}

function gigabytes(capacity: string): number {
  const match = /^([\d.]+)(GB|TB)/.exec(capacity);
  if (!match) return Number.MAX_SAFE_INTEGER;
  return Number(match[1]) * (match[2] === 'TB' ? 1000 : 1);
}

export function capacityOptions(products: readonly Product[]): string[] {
  const values = products.map(capacityOf).filter((value): value is string => value !== null);
  return [...new Set(values)].sort((a, b) => gigabytes(a) - gigabytes(b) || a.localeCompare(b));
}

export function queryProducts(products: Product[], query: CatalogQuery): Product[] {
  const text = normalizeText(query.text);
  const matches = isFiltering(query)
    ? products.filter(
        (product) =>
          (!text ||
            normalizeText(product.title).includes(text) ||
            normalizeText(product.sku).includes(text)) &&
          (!query.capacity || capacityOf(product) === query.capacity) &&
          (!query.inStockOnly || product.stock > 0),
      )
    : products;
  if (query.sort === 'relevance') return matches;
  const direction = query.sort === 'priceAsc' ? 1 : -1;
  return [...matches].sort((a, b) => (a.price - b.price) * direction);
}
