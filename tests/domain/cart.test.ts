import { addProduct, itemCount, reconcile, removeLine, setQuantity, subtotal } from '../../src/domain/cart';
import { aProduct } from '../fixtures';

const one = aProduct({ id: 'a', price: 100, stock: 2 });
const two = aProduct({ id: 'b', price: 50, stock: 9 });
const cart = () => addProduct(addProduct([], one), two);

describe('cart rules', () => {
  it('adds up to the stock and never past it', () => {
    const full = addProduct(addProduct([], one), one);
    expect(full[0].quantity).toBe(2);
    expect(addProduct(full, one)).toBe(full);
  });

  it('does not add a sold out product', () => {
    expect(addProduct([], aProduct({ stock: 0 }))).toEqual([]);
  });

  it('clamps quantity between 1 and stock', () => {
    expect(setQuantity(cart(), 'a', 99)[0].quantity).toBe(2);
    expect(setQuantity(cart(), 'a', 0)[0].quantity).toBe(1);
  });

  it('keeps subtotal and count in step with every change', () => {
    const lines = setQuantity(cart(), 'b', 3);
    expect([subtotal(lines), itemCount(lines)]).toEqual([250, 4]);
    const removed = removeLine(lines, 'a');
    expect([subtotal(removed), itemCount(removed)]).toEqual([150, 3]);
  });
});

describe('reconcile', () => {
  it('returns the same cart when nothing changed', () => {
    const lines = cart();
    const result = reconcile(lines, [one, two], true);
    expect(result.lines).toBe(lines);
    expect(result.changed).toBe(false);
  });

  it('refreshes price and clamps quantity to the new stock', () => {
    const lines = setQuantity(cart(), 'b', 5);
    const result = reconcile(lines, [one, { ...two, price: 60, stock: 3 }], true);
    expect(result.changed).toBe(true);
    expect(result.lines[1]).toMatchObject({ price: 60, stock: 3, quantity: 3 });
  });

  it('flags sold out and missing products instead of removing them', () => {
    const result = reconcile(cart(), [{ ...one, stock: 0 }], true);
    expect(result.changed).toBe(true);
    expect(result.lines.map((l) => l.stock)).toEqual([0, 0]);
    expect([subtotal(result.lines), itemCount(result.lines)]).toEqual([0, 0]);
  });

  it('stays quiet when only spare stock changed', () => {
    expect(reconcile(cart(), [one, { ...two, stock: 8 }], true).changed).toBe(false);
  });
});

describe('reconcile with a partial catalog', () => {
  it('applies arrived products and leaves absent ones alone', () => {
    const lines = setQuantity(cart(), 'b', 5);
    const result = reconcile(lines, [{ ...two, price: 60, stock: 3 }], false);
    expect(result.changed).toBe(true);
    expect(result.lines[0]).toBe(lines[0]);
    expect(result.lines[1]).toMatchObject({ price: 60, quantity: 3 });
  });
});
