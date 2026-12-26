import { createLoadCatalog, isCompleteCatalog, type CatalogSnapshot } from '../../src/application/loadCatalog';
import type { CatalogPageRequest, CatalogRepository } from '../../src/domain/catalogRepository';
import { aProduct } from '../fixtures';

/** Each entry is the ids served by that page, or an Error to fail it. */
function fakeRepository(pages: Record<number, string[] | Error>, total = 0) {
  const getPage = jest.fn(async ({ page }: CatalogPageRequest) => {
    const result = pages[page] ?? [];
    if (result instanceof Error) throw result;
    return {
      items: result.map((id) => aProduct({ id })),
      total,
      totalPages: Object.keys(pages).length,
    };
  });
  return { getPage } satisfies CatalogRepository;
}

async function load(repository: CatalogRepository, previous?: CatalogSnapshot) {
  const snapshots: CatalogSnapshot[] = [];
  await createLoadCatalog(repository)({ previous, onSnapshot: (s) => snapshots.push(s) });
  return { snapshots, last: snapshots[snapshots.length - 1] };
}

const ids = (snapshot: CatalogSnapshot) => snapshot.items.map((p) => p.id);

describe('createLoadCatalog', () => {
  it('rejects without a snapshot when the first page fails', async () => {
    const onSnapshot = jest.fn();
    const run = createLoadCatalog(fakeRepository({ 1: new Error('down') }));

    await expect(run({ onSnapshot })).rejects.toThrow('down');
    expect(onSnapshot).not.toHaveBeenCalled();
  });

  it('publishes the first page before the rest, then keeps page order', async () => {
    const { snapshots, last } = await load(fakeRepository({ 1: ['a'], 2: ['b'], 3: ['c'] }, 3));

    expect(ids(snapshots[0])).toEqual(['a']);
    expect(snapshots[0].pendingPages).toEqual([2, 3]);
    expect(ids(last)).toEqual(['a', 'b', 'c']);
    expect(last).toMatchObject({ total: 3, pendingPages: [], failedPages: [] });
  });

  it('removes products repeated across pages', async () => {
    const { last } = await load(fakeRepository({ 1: ['a', 'b'], 2: ['b', 'c'] }));

    expect(ids(last)).toEqual(['a', 'b', 'c']);
  });

  it('keeps loaded items when a later page fails', async () => {
    const { last } = await load(fakeRepository({ 1: ['a'], 2: new Error('x'), 3: ['c'] }, 3));

    expect(ids(last)).toEqual(['a', 'c']);
    expect(last.failedPages).toEqual([2]);
  });

  it('retries only the failed pages and restores page order', async () => {
    const partial = await load(fakeRepository({ 1: ['a'], 2: new Error('x'), 3: ['c'] }, 3));
    const repository = fakeRepository({ 1: ['a'], 2: ['b'], 3: ['c'] }, 3);

    const { last } = await load(repository, partial.last);

    expect(repository.getPage.mock.calls.map(([request]) => request.page)).toEqual([2]);
    expect(ids(last)).toEqual(['a', 'b', 'c']);
    expect(last).toMatchObject({ total: 3, failedPages: [] });
  });

  it('is complete only when the loaded count reaches the total', async () => {
    const full = await load(fakeRepository({ 1: ['a'] }, 1));
    const dropped = await load(fakeRepository({ 1: ['a'] }, 2));
    const failed = await load(fakeRepository({ 1: ['a'], 2: new Error('x') }, 1));

    expect([full, dropped, failed].map((r) => isCompleteCatalog(r.last))).toEqual([true, false, false]);
  });

  it('finishes an empty catalog after a single request', async () => {
    const repository = fakeRepository({});
    const { snapshots, last } = await load(repository);

    expect(repository.getPage).toHaveBeenCalledTimes(1);
    expect(snapshots).toHaveLength(1);
    expect(last).toMatchObject({ items: [], total: 0, pendingPages: [], failedPages: [] });
  });
});
