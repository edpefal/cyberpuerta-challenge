import { createPersistCart, createRestoreCart } from '../application/cartStorage';
import { createLoadCatalog } from '../application/loadCatalog';
import { createShareProduct } from '../application/shareProduct';
import { createAsyncStorageCartRepository } from '../infrastructure/asyncStorageCartRepository';
import { createHttpCatalogRepository } from '../infrastructure/httpCatalogRepository';
import { createPlatformProductSharer } from '../infrastructure/platformProductSharer';

/** Composition root: the only module allowed to import infrastructure. */
const catalogRepository = createHttpCatalogRepository(
  'https://www.cyberpuerta.mx/api-internal/hiring/catalog',
);
const cartRepository = createAsyncStorageCartRepository();

export const loadCatalog = createLoadCatalog(catalogRepository);
export const restoreCart = createRestoreCart(cartRepository);
export const persistCart = createPersistCart(cartRepository);
export const shareProduct = createShareProduct(createPlatformProductSharer());
