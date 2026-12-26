import type { Product } from './product';

/** Snapshot of the product at the time it was added or last reconciled. stock 0 = unavailable. */
export type CartLine = {
  id: string;
  title: string;
  price: number;
  stock: number;
  imageUrl: string | null;
  quantity: number;
};

function snapshot(product: Product, quantity: number): CartLine {
  const { id, title, price, stock, imageUrl } = product;
  return { id, title, price, stock, imageUrl, quantity };
}

export const isAvailable = (line: CartLine) => line.stock > 0;

export const clampToStock = (quantity: number, stock: number) =>
  Math.max(1, Math.min(Math.trunc(quantity), stock));

export function addProduct(lines: CartLine[], product: Product): CartLine[] {
  if (product.stock <= 0) return lines;
  const current = lines.find((line) => line.id === product.id);
  if (!current) return [...lines, snapshot(product, 1)];
  if (current.quantity >= product.stock) return lines;
  return lines.map((line) =>
    line.id === product.id ? snapshot(product, line.quantity + 1) : line,
  );
}

export function setQuantity(lines: CartLine[], id: string, quantity: number): CartLine[] {
  const current = lines.find((line) => line.id === id);
  if (!current || !isAvailable(current)) return lines;
  const next = clampToStock(quantity, current.stock);
  if (next === current.quantity) return lines;
  return lines.map((line) => (line.id === id ? { ...line, quantity: next } : line));
}

export function removeLine(lines: CartLine[], id: string): CartLine[] {
  return lines.filter((line) => line.id !== id);
}

export const subtotal = (lines: readonly CartLine[]) =>
  lines.filter(isAvailable).reduce((sum, line) => sum + line.price * line.quantity, 0);

export const itemCount = (lines: readonly CartLine[]) =>
  lines.filter(isAvailable).reduce((sum, line) => sum + line.quantity, 0);

/**
 * Refreshes the snapshots against the products that arrived. Absence only means unavailable when the
 * catalog is `complete`; otherwise the line is left as it was. `changed` is true when the shopper should be
 * told: a price or quantity changed, or a line stopped being available.
 */
export function reconcile(
  lines: CartLine[],
  catalog: readonly Product[],
  complete: boolean,
): { lines: CartLine[]; changed: boolean } {
  const products = new Map(catalog.map((product) => [product.id, product]));
  let changed = false;
  let touched = false;

  const next = lines.map((line) => {
    const product = products.get(line.id);
    if (!product && !complete) return line;
    const stock = product?.stock ?? 0;
    const quantity = stock > 0 ? clampToStock(line.quantity, stock) : line.quantity;
    const updated = product ? snapshot(product, quantity) : { ...line, stock: 0 };

    if (
      updated.price !== line.price ||
      updated.quantity !== line.quantity ||
      (isAvailable(line) && stock <= 0)
    ) {
      changed = true;
    }
    const same = (Object.keys(updated) as (keyof CartLine)[]).every((k) => updated[k] === line[k]);
    if (!same) touched = true;
    return same ? line : updated;
  });

  return { lines: touched ? next : lines, changed };
}
