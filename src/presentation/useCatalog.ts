import { useCallback, useEffect, useRef, useState } from 'react';

import type { CatalogSnapshot, LoadCatalog } from '../application/loadCatalog';
import type { SimulateMode } from '../domain/catalogRepository';

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; snapshot: CatalogSnapshot };

export function useCatalog(loadCatalog: LoadCatalog, simulate: SimulateMode | undefined) {
  const [state, setState] = useState<State>({ status: 'loading' });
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
          if (!isStale()) setState({ status: 'ready', snapshot });
        },
      }).catch(() => {
        if (!isStale()) setState({ status: 'error' });
      });
    },
    [loadCatalog, simulate],
  );

  useEffect(() => {
    run();
    return () => current.current?.abort();
  }, [run]);

  const reload = () => {
    setState({ status: 'loading' });
    run();
  };

  const retryFailedPages = () => {
    if (state.status !== 'ready' || state.snapshot.failedPages.length === 0) return;
    run(state.snapshot);
  };

  return { state, reload, retryFailedPages };
}
