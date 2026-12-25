import { createLoadCatalog } from '../application/loadCatalog';
import { createHttpCatalogRepository } from '../infrastructure/httpCatalogRepository';

/** Composition root: the only module allowed to import infrastructure. */
const catalogRepository = createHttpCatalogRepository(
  'https://www.cyberpuerta.mx/api-internal/hiring/catalog',
);

export const loadCatalog = createLoadCatalog(catalogRepository);
