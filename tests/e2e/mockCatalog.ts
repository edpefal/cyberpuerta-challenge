import type { Page } from '@playwright/test';

const item = (id: string, title: string, price: number, stock: number, capacity: string) => ({
  id,
  title,
  sku: `SKU-${id}`,
  price,
  listPrice: price,
  discountPercent: 0,
  stock,
  picture: '',
  rating: { global: 0, total: 0 },
  attributes: [{ title: 'Capacidad', value: capacity }],
});

export const items = [
  item('a', 'Unidad Sólida Alfa', 100, 2, '1TB'),
  item('b', 'SSD Beta', 250, 10, '2TB'),
  item('c', 'SSD Gamma', 400, 0, '1TB'),
];

/** Replaces the catalog API, honouring the simulate modes the app forwards. */
export async function mockCatalog(page: Page) {
  await page.route('**/api-internal/hiring/catalog**', async (route) => {
    const simulate = new URL(route.request().url()).searchParams.get('simulate');
    const list = simulate === 'empty' ? [] : items;
    await route.fulfill({
      status: simulate === 'error' ? 500 : 200,
      headers: { 'access-control-allow-origin': '*' },
      json: {
        items: list,
        meta: { page: 1, pageSize: 100, total: list.length, totalPages: list.length ? 1 : 0 },
      },
    });
  });
}
