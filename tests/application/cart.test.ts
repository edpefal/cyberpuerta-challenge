import { cartReducer, initialCartState } from '../../src/application/cartState';
import { createPersistCart, createRestoreCart } from '../../src/application/cartStorage';
import { addProduct } from '../../src/domain/cart';
import type { CartRepository } from '../../src/domain/cartRepository';
import { aProduct } from '../fixtures';

const stored = addProduct([], aProduct({ id: 'old' }));
const fresh = aProduct({ id: 'new' });

function fakeRepository(overrides: Partial<CartRepository> = {}): CartRepository {
  return { load: async () => stored, save: async () => {}, ...overrides };
}

describe('cart use cases', () => {
  it('restores the stored cart, or an empty one when reading fails', async () => {
    await expect(createRestoreCart(fakeRepository())()).resolves.toBe(stored);
    const broken = fakeRepository({ load: () => Promise.reject(new Error('x')) });
    await expect(createRestoreCart(broken)()).resolves.toEqual([]);
  });

  it('writes in order and survives a failed write', async () => {
    const written: number[] = [];
    let calls = 0;
    const persist = createPersistCart(
      fakeRepository({
        save: async (lines) => {
          if (++calls === 1) throw new Error('quota');
          written.push(lines.length);
        },
      }),
    );
    await Promise.all([persist([]), persist(stored), persist([])]);
    expect(written).toEqual([1, 0]);
  });
});

describe('cartReducer', () => {
  it('replays an early add on top of the stored cart', () => {
    const early = cartReducer(initialCartState, { type: 'add', product: fresh });
    const state = cartReducer(early, { type: 'hydrate', lines: stored });
    expect(state.lines.map((l) => l.id)).toEqual(['old', 'new']);
    expect(state.dirty).toBe(true);
  });

  it('has nothing to write right after restoring', () => {
    const state = cartReducer(initialCartState, { type: 'hydrate', lines: stored });
    expect(state).toMatchObject({ lines: stored, dirty: false });
  });
});
