import { expect, test } from '@playwright/test';

import { mockCatalog } from './mockCatalog';

test.beforeEach(({ page }) => mockCatalog(page));

test('FR-004 to FR-006: search, filter, detail and back keep state', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('textbox', { name: 'Buscar por nombre o SKU' });

  await search.fill('nada');
  await expect(page.getByText('Sin resultados para «nada»')).toBeVisible();
  await page.getByRole('button', { name: 'Limpiar búsqueda y filtros' }).click();

  await page.getByRole('button', { name: 'Capacidad', exact: true }).click();
  await page.getByRole('button', { name: '1TB', exact: true }).click();
  // Focus returns to the chip that opened the panel, on selection and on Escape.
  await expect(page.getByRole('button', { name: 'Capacidad: 1TB' })).toBeFocused();
  await page.getByRole('button', { name: 'Ordenar' }).click();
  await page.getByRole('button', { name: 'Relevancia' }).focus();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Ordenar' })).toBeFocused();
  await search.fill('solida');
  await expect(page.getByText('1 resultado', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: /^Unidad Sólida Alfa/ }).click();
  await expect(page).toHaveURL(/\/producto\/a$/);
  await expect(page.getByText('SKU SKU-a')).toBeVisible();
  await page.getByRole('button', { name: 'Agregar Unidad Sólida Alfa al carrito' }).click();
  await expect(page.getByRole('button', { name: /En tu carrito: 1/ })).toBeVisible();

  await page.getByRole('button', { name: 'Volver al catálogo' }).click();
  await expect(search).toHaveValue('solida');
  await expect(page.getByRole('button', { name: 'Capacidad: 1TB' })).toBeVisible();
});

test('FR-006: cold load of a product and of an unknown id', async ({ page }) => {
  await page.goto('/producto/b');
  await expect(page.getByRole('button', { name: 'Agregar SSD Beta al carrito' })).toBeVisible();

  await page.goto('/producto/missing');
  await expect(page.getByText('Producto no encontrado')).toBeVisible();
  await page.getByRole('button', { name: 'Ir al catálogo' }).click();
  await expect(page.getByText('3 productos')).toBeVisible();
});
