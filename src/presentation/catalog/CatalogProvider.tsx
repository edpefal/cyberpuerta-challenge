import { createContext, useContext, useEffect, type ReactNode } from 'react';

import type { LoadCatalog } from '../../application/loadCatalog';
import type { SimulateMode } from '../../domain/catalogRepository';
import { useCart } from '../cart/CartProvider';
import { useCatalog } from '../useCatalog';

type Catalog = ReturnType<typeof useCatalog> & { simulate: SimulateMode | undefined };

const CatalogContext = createContext<Catalog | null>(null);

type Props = {
  loadCatalog: LoadCatalog;
  simulate: SimulateMode | undefined;
  children: ReactNode;
};

/** One catalog instance shared by the list and the detail screens. */
export function CatalogProvider({ loadCatalog, simulate, children }: Props) {
  const catalog = useCatalog(loadCatalog, simulate);
  const { reconcile } = useCart();

  // Only a complete, successful, real catalog is trustworthy enough to correct the cart.
  const snapshot = catalog.state.status === 'ready' ? catalog.state.snapshot : undefined;
  useEffect(() => {
    if (simulate || !snapshot) return;
    const { items, pendingPages, failedPages } = snapshot;
    if (items.length === 0 || pendingPages.length > 0 || failedPages.length > 0) return;
    reconcile(items);
  }, [simulate, snapshot, reconcile]);

  return (
    <CatalogContext.Provider value={{ ...catalog, simulate }}>{children}</CatalogContext.Provider>
  );
}

export function useSharedCatalog(): Catalog {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error('useSharedCatalog requires CatalogProvider');
  return catalog;
}
