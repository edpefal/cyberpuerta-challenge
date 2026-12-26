import type { CartLine } from '../domain/cart';
import type { CartRepository } from '../domain/cartRepository';

export type RestoreCart = () => Promise<CartLine[]>;
export type PersistCart = (lines: CartLine[]) => Promise<void>;

export function createRestoreCart(repository: CartRepository): RestoreCart {
  return () => repository.load().catch(() => []);
}

/** Writes run one after another so an older cart can never land on top of a newer one. */
export function createPersistCart(repository: CartRepository): PersistCart {
  let queue = Promise.resolve();
  return (lines) => {
    // A failed write keeps the in-memory cart usable; the next change writes it again.
    queue = queue.then(() => repository.save(lines)).catch(() => {});
    return queue;
  };
}
