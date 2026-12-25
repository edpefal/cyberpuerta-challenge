export type ProductAttribute = { title: string; value: string };

export type Product = {
  id: string;
  title: string;
  sku: string;
  price: number;
  listPrice: number;
  discountPercent: number;
  stock: number;
  imageUrl: string | null;
  rating: { global: number; total: number };
  attributes: ProductAttribute[];
};

export type StockStatus =
  | { kind: 'available' }
  | { kind: 'low'; left: number }
  | { kind: 'soldOut' };

const LOW_STOCK_LIMIT = 3;

export function stockStatus(stock: number): StockStatus {
  if (stock <= 0) return { kind: 'soldOut' };
  if (stock <= LOW_STOCK_LIMIT) return { kind: 'low', left: stock };
  return { kind: 'available' };
}

/** "capacidad · interfaz", omitting whatever the product does not declare. */
export function productSummary(product: Product): string {
  return ['Capacidad', 'Interface']
    .map((name) => product.attributes.find((a) => a.title === name)?.value.trim())
    .filter(Boolean)
    .join(' · ');
}

export function uniqueById(products: readonly Product[]): Product[] {
  return [...new Map(products.map((p) => [p.id, p])).values()];
}
