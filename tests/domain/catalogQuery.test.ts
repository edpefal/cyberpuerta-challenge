import { capacityOptions, emptyQuery, queryProducts } from '../../src/domain/catalogQuery';
import { aProduct } from '../fixtures';

const capacity = (value: string) => [{ title: 'Capacidad', value }];
const products = [
  aProduct({ id: 'a', title: 'Unidad Sólida Kingston', sku: 'KS-1', price: 300, attributes: capacity('1 TB') }),
  aProduct({ id: 'b', title: 'SSD Adata', sku: 'AD-9', price: 100, stock: 0, attributes: capacity('960GB') }),
  aProduct({ id: 'c', title: 'SSD WD', sku: 'WD-2', price: 200, attributes: capacity('1tb') }),
];

const ids = (query: Partial<typeof emptyQuery>) =>
  queryProducts(products, { ...emptyQuery, ...query }).map((p) => p.id);

describe('queryProducts', () => {
  it('searches title and SKU ignoring case and accents', () => {
    expect(ids({ text: 'SOLIDA' })).toEqual(['a']);
    expect(ids({ text: 'sólida ' })).toEqual(['a']);
    expect(ids({ text: 'ad-9' })).toEqual(['b']);
    expect(ids({ text: 'nada' })).toEqual([]);
  });

  it('matches every word in any order, with "1 tb" equal to "1TB"', () => {
    const catalog = [aProduct({ id: 'k', title: 'SSD Kingston NV3, 1TB' })];
    for (const text of ['kingston 1 tb', '1TB  ssd', '1 tb kingston']) {
      expect(queryProducts(catalog, { ...emptyQuery, text })).toHaveLength(1);
    }
    expect(queryProducts(catalog, { ...emptyQuery, text: 'kingston 2tb' })).toHaveLength(0);
  });

  it('combines capacity and stock filters', () => {
    expect(ids({ capacity: '1TB' })).toEqual(['a', 'c']);
    expect(ids({ inStockOnly: true })).toEqual(['a', 'c']);
    expect(ids({ capacity: '960GB', inStockOnly: true })).toEqual([]);
  });

  it('sorts by price without mutating the catalog', () => {
    expect(ids({ sort: 'priceAsc' })).toEqual(['b', 'c', 'a']);
    expect(ids({ sort: 'priceDesc' })).toEqual(['a', 'c', 'b']);
    expect(ids({})).toEqual(['a', 'b', 'c']);
  });
});

describe('capacityOptions', () => {
  it('lists each capacity once, ordered by size', () => {
    expect(capacityOptions(products)).toEqual(['960GB', '1TB']);
  });
});
