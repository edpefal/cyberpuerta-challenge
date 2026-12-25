import { parseSimulate } from '../../src/domain/catalogRepository';
import { productSummary, stockStatus, uniqueById } from '../../src/domain/product';
import { aProduct } from '../fixtures';

describe('stockStatus', () => {
  it.each([
    [0, { kind: 'soldOut' }],
    [1, { kind: 'low', left: 1 }],
    [3, { kind: 'low', left: 3 }],
    [4, { kind: 'available' }],
  ])('classifies stock %i', (stock, expected) => {
    expect(stockStatus(stock)).toEqual(expected);
  });
});

describe('productSummary', () => {
  const capacity = { title: 'Capacidad', value: ' 1TB ' };
  const bus = { title: 'Interface', value: 'SATA III' };

  it('joins capacity and interface in that order, trimmed', () => {
    expect(productSummary(aProduct({ attributes: [bus, capacity] }))).toBe('1TB · SATA III');
  });

  it('omits missing or blank attributes', () => {
    expect(productSummary(aProduct({ attributes: [bus] }))).toBe('SATA III');
    expect(productSummary(aProduct({ attributes: [{ title: 'Capacidad', value: '  ' }] }))).toBe('');
    expect(productSummary(aProduct({ attributes: [] }))).toBe('');
  });
});

describe('uniqueById', () => {
  it('keeps one product per id without reordering', () => {
    const products = ['a', 'b', 'a'].map((id) => aProduct({ id }));
    expect(uniqueById(products).map((p) => p.id)).toEqual(['a', 'b']);
  });
});

describe('parseSimulate', () => {
  it.each(['slow', 'empty', 'error'])('accepts %s', (mode) => {
    expect(parseSimulate(mode)).toBe(mode);
  });

  it.each([undefined, '', 'ERROR', 'other', ['error']])('ignores %p', (value) => {
    expect(parseSimulate(value)).toBeUndefined();
  });
});
