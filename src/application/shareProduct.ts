import type { Product } from '../domain/product';
import type { ProductSharer, ShareOutcome } from '../domain/productSharer';

export type ShareProduct = (product: Product) => Promise<ShareOutcome>;

export function createShareProduct(sharer: ProductSharer): ShareProduct {
  return (product) =>
    sharer.share({ title: product.title, path: `/producto/${encodeURIComponent(product.id)}` });
}
