import type { Product } from '../src/domain/product';

export function aProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p1',
    title: 'SSD',
    sku: 'SKU-1',
    price: 100,
    listPrice: 100,
    discountPercent: 0,
    stock: 10,
    imageUrl: null,
    rating: { global: 0, total: 0 },
    attributes: [],
    ...overrides,
  };
}
