import { expect, test } from '@playwright/test';

import { mockCatalog } from './mockCatalog';

test.beforeEach(({ page }) => mockCatalog(page));

test('FR-007 and FR-009: stock limit and subtotal', async ({ page }) => {
  await page.goto('/');
  const add = page.getByRole('button', { name: 'Agregar Unidad Sólida Alfa al carrito' });
  await add.click();
  await add.click();
  await expect(page.getByRole('button', { name: 'Límite alcanzado' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Agotado', exact: true })).toBeDisabled();

  await page.getByRole('button', { name: 'Carrito, 2 artículos' }).click();
  await expect(page.getByText('Subtotal (2 artículos)')).toBeVisible();
  await expect(page.getByText('$200').last()).toBeVisible();
  await expect(page.getByRole('button', { name: /^Aumentar cantidad/ })).toBeDisabled();

  await page.getByRole('button', { name: /^Disminuir cantidad/ }).click();
  await expect(page.getByText('Subtotal (1 artículo)')).toBeVisible();
});

test('FR-008: the cart survives a reload and corrupt data', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Agregar SSD Beta al carrito' }).click();
  await expect(page.getByRole('button', { name: 'Carrito, 1 artículo' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('button', { name: 'Carrito, 1 artículo' })).toBeVisible();

  await page.evaluate(() => localStorage.setItem('cart:v1', '{corrupt'));
  await page.goto('/carrito');
  await expect(page.getByText('Tu carrito está vacío')).toBeVisible();
});
