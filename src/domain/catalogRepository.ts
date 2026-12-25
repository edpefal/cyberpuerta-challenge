import type { Product } from './product';

const SIMULATE_MODES = ['slow', 'empty', 'error'] as const;

export type SimulateMode = (typeof SIMULATE_MODES)[number];

export function parseSimulate(value: unknown): SimulateMode | undefined {
  return SIMULATE_MODES.find((mode) => mode === value);
}

export type CatalogPageRequest = {
  page: number;
  pageSize: number;
  simulate?: SimulateMode;
  signal?: AbortSignal;
};

export type CatalogPage = {
  items: Product[];
  total: number;
  totalPages: number;
};

export interface CatalogRepository {
  getPage(request: CatalogPageRequest): Promise<CatalogPage>;
}
