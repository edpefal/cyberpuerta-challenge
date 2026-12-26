import { createHttpCatalogRepository } from '../../src/infrastructure/httpCatalogRepository';

const BASE = 'https://example.test/catalog';
const realFetch = globalThis.fetch;
const fetchMock = jest.fn();

beforeEach(() => {
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

afterEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = realFetch;
});

function respond(body: unknown, status = 200) {
  fetchMock.mockResolvedValue({ ok: status < 400, status, json: async () => body });
}

const getPage = (simulate?: 'error') =>
  createHttpCatalogRepository(BASE).getPage({ page: 2, pageSize: 100, simulate });

const meta = { page: 2, pageSize: 100, total: 247, totalPages: 3 };

describe('createHttpCatalogRepository', () => {
  it('maps DTOs, renaming picture and dropping bad attributes', async () => {
    respond({
      meta,
      items: [
        {
          id: 'a',
          title: 'SSD',
          sku: 'S',
          price: 5799,
          listPrice: 6759,
          discountPercent: 14,
          stock: 9,
          picture: 'https://example.test/a.jpg',
          rating: { global: 4, total: 2 },
          attributes: [{ title: 'Capacidad', value: '2TB' }, { title: 'Interface' }, null],
        },
        { id: 'b', title: 'Bare', price: 10 },
      ],
    });

    const page = await getPage();

    expect(page).toMatchObject({ total: 247, totalPages: 3 });
    expect(page.items[0]).toMatchObject({
      imageUrl: 'https://example.test/a.jpg',
      price: 5799,
      listPrice: 6759,
      rating: { global: 4, total: 2 },
      attributes: [{ title: 'Capacidad', value: '2TB' }],
    });
    expect(page.items[1]).toMatchObject({
      imageUrl: null,
      stock: 0,
      rating: { global: 0, total: 0 },
      attributes: [],
    });
  });

  it('drops items without id, title or a positive price', async () => {
    respond({
      meta,
      items: [null, { title: 'x', price: 1 }, { id: 'n', price: 1 }, { id: 'z', title: 'x', price: 0 }],
    });

    expect((await getPage()).items).toEqual([]);
  });

  it('rejects on HTTP 500', async () => {
    respond({ error: { message: 'boom' } }, 500);

    await expect(getPage()).rejects.toThrow('HTTP 500');
  });

  it.each([null, {}, { items: [] }, { meta }, { items: 'no', meta }])(
    'rejects the unexpected shape %p',
    async (body) => {
      respond(body);

      await expect(getPage()).rejects.toThrow('unexpected shape');
    },
  );

  it.each([
    {},
    { total: 1 },
    { total: '1', totalPages: 1 },
    { total: 1.5, totalPages: 1 },
    { total: 1, totalPages: -1 },
    { total: 1, totalPages: 0 },
  ])('rejects the invalid pagination %p', async (invalid) => {
    respond({ meta: invalid, items: [{ id: 'a', title: 'x', price: 1 }] });

    await expect(getPage()).rejects.toThrow('invalid pagination');
  });

  it('revalidates instead of trusting the HTTP cache', async () => {
    respond({ meta, items: [] });

    await getPage();

    expect(fetchMock.mock.calls[0][1]).toMatchObject({ cache: 'no-cache' });
  });

  it('sends paging, and simulate only when requested', async () => {
    respond({ meta, items: [] });

    await getPage();
    await getPage('error');

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      `${BASE}?page=2&pageSize=100`,
      `${BASE}?page=2&pageSize=100&simulate=error`,
    ]);
  });
});
