import { useCallback, useEffect, useRef, useState } from 'react';

import type { CatalogSnapshot, LoadCatalog } from '../application/loadCatalog';
import type { SimulateMode } from '../domain/catalogRepository';

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; snapshot: CatalogSnapshot };

type Loaded = State & { mode: SimulateMode | undefined };

export function useCatalog(loadCatalog: LoadCatalog, simulate: SimulateMode | undefined) {
  const [loaded, setState] = useState<Loaded>({ status: 'loading', mode: simulate });
  const current = useRef<AbortController | null>(null);

  // Every run cancels the previous one, so late responses never overwrite newer state.
  const run = useCallback(
    (previous?: CatalogSnapshot) => {
      current.current?.abort();
      const controller = new AbortController();
      current.current = controller;
      const isStale = () => controller.signal.aborted;

      loadCatalog({
        simulate,
        previous,
        signal: controller.signal,
        onSnapshot: (snapshot) => {
          if (!isStale()) setState({ status: 'ready', snapshot, mode: simulate });
        },
      }).catch(() => {
        if (!isStale()) setState({ status: 'error', mode: simulate });
      });
    },
    [loadCatalog, simulate],
  );

  useEffect(() => {
    run();
    return () => current.current?.abort();
  }, [run]);

  // Data loaded for another simulation mode is never shown.
  const state: State = loaded.mode === simulate ? loaded : { status: 'loading' };

  const reload = () => {
    setState({ status: 'loading', mode: simulate });
    run();
  };

  const retryFailedPages = () => {
    if (state.status !== 'ready' || state.snapshot.failedPages.length === 0) return;
    run(state.snapshot);
  };

  return { state, reload, retryFailedPages };
}
