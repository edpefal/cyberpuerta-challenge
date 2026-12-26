import type { CatalogRepository, SimulateMode } from '../domain/catalogRepository';
import { uniqueById, type Product } from '../domain/product';

const PAGE_SIZE = 100;

export type CatalogSnapshot = {
  pages: ReadonlyMap<number, Product[]>;
  items: Product[];
  total: number;
  failedPages: number[];
  pendingPages: number[];
};

/** True only when every page arrived and nothing was dropped or repeated along the way. */
export const isCompleteCatalog = ({ items, total, failedPages, pendingPages }: CatalogSnapshot) =>
  pendingPages.length === 0 && failedPages.length === 0 && items.length >= total;

export type LoadCatalogRequest = {
  simulate?: SimulateMode;
  signal?: AbortSignal;
  /** A partial snapshot: only its failed pages are requested again. */
  previous?: CatalogSnapshot;
  onSnapshot: (snapshot: CatalogSnapshot) => void;
};

export type LoadCatalog = (request: LoadCatalogRequest) => Promise<void>;

function toSnapshot(
  pages: ReadonlyMap<number, Product[]>,
  total: number,
  failedPages: number[],
  pendingPages: number[],
): CatalogSnapshot {
  const ordered = [...pages.keys()].sort((a, b) => a - b);
  const items = uniqueById(ordered.flatMap((page) => pages.get(page) ?? []));
  return { pages, items, total, failedPages, pendingPages };
}

/** Rejects only when the first page fails; later failures are reported in the snapshot. */
export function createLoadCatalog(repository: CatalogRepository): LoadCatalog {
  return async ({ simulate, signal, previous, onSnapshot }) => {
    const request = (page: number) =>
      repository.getPage({ page, pageSize: PAGE_SIZE, simulate, signal });

    const pages = new Map(previous?.pages);
    let total = previous?.total ?? 0;
    let pending = previous?.failedPages ?? [];

    if (!previous) {
      const first = await request(1);
      pages.set(1, first.items);
      total = first.total;
      pending = Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) => i + 2);
    }

    onSnapshot(toSnapshot(new Map(pages), total, [], pending));
    if (pending.length === 0) return;

    const results = await Promise.allSettled(pending.map(request));
    const failed: number[] = [];
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') pages.set(pending[index], result.value.items);
      else failed.push(pending[index]);
    });
    onSnapshot(toSnapshot(pages, total, failed, []));
  };
}
