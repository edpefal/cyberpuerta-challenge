import { expect, test } from '@playwright/test';

import { items, mockCatalog } from './mockCatalog';

test('keyboard opens a product, share copies the link, offline navigation works', async ({
  page,
  context,
}) => {
  await mockCatalog(page);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }));
  await page.goto('/');
  await expect(page.getByText('3 productos')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-MX');
  await context.setOffline(true);

  const card = page.getByRole('button', { name: /^SSD Beta,/ });
  for (const key of ['Enter', 'Space']) {
    await card.focus();
    await page.keyboard.press(key);
    await expect(page.getByText('SKU SKU-b')).toBeVisible();
    await page.getByRole('button', { name: 'Compartir' }).click();
    await expect(page.getByText('Enlace copiado')).toBeVisible();
    await page.getByRole('button', { name: 'Volver al catálogo' }).click();
    await expect(card).toBeVisible();
  }
  await page.getByRole('button', { name: /^Carrito,/ }).click();
  await expect(page.getByText('Tu carrito está vacío')).toBeVisible();
});

test('a failed later page still clamps the cart to the stock that arrived', async ({ page }) => {
  await page.route('**/api-internal/hiring/catalog**', async (route) => {
    const first = new URL(route.request().url()).searchParams.get('page') === '1';
    await route.fulfill({
      status: first ? 200 : 500,
      headers: { 'access-control-allow-origin': '*' },
      json: { items, meta: { total: 4, totalPages: 2 } },
    });
  });
  await page.addInitScript(() => {
    const line = (id: string) => ({ id, title: id, price: 100, stock: 9, quantity: 5 });
    localStorage.setItem('cart:v1', JSON.stringify({ lines: [line('a'), line('unseen')] }));
  });

  await page.goto('/carrito');

  await expect(page.getByText(/Actualizamos tu carrito/)).toBeVisible();
  await expect(page.getByText('Subtotal (7 artículos)')).toBeVisible();
});
