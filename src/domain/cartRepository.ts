import type { CartLine } from './cart';

export interface CartRepository {
  /** Resolves to an empty cart when there is nothing usable stored. */
  load(): Promise<CartLine[]>;
  save(lines: CartLine[]): Promise<void>;
}
