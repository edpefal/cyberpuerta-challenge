import { expect, test } from '@playwright/test';

import { mockCatalog } from './mockCatalog';

test.beforeEach(({ page }) => mockCatalog(page));

test('FR-001 to FR-003: catalog, error and empty states', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('3 productos')).toBeVisible();
  await expect(page.getByText('Agotado', { exact: true }).first()).toBeVisible();

  await page.goto('/?simulate=error');
  await expect(page.getByText('No pudimos cargar el catálogo')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible();

  await page.goto('/?simulate=empty');
  await expect(page.getByText('No hay productos por ahora')).toBeVisible();
  await page.getByRole('button', { name: 'Salir de la simulación' }).click();
  await expect(page.getByText('3 productos')).toBeVisible();
});
