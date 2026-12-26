import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react';

import { cartReducer, initialCartState, type CartAction, type CartState } from '../../application/cartState';
import type { PersistCart, RestoreCart } from '../../application/cartStorage';
import type { Product } from '../../domain/product';

type CartActions = {
  add: (product: Product) => void;
  setQuantity: (id: string, quantity: number) => void;
  remove: (id: string) => void;
  reconcile: (catalog: Product[], complete: boolean) => void;
  dismissNotice: () => void;
};

const StateContext = createContext<CartState | null>(null);
const ActionsContext = createContext<CartActions | null>(null);

function toActions(dispatch: Dispatch<CartAction>): CartActions {
  return {
    add: (product) => dispatch({ type: 'add', product }),
    setQuantity: (id, quantity) => dispatch({ type: 'setQuantity', id, quantity }),
    remove: (id) => dispatch({ type: 'remove', id }),
    reconcile: (catalog, complete) => dispatch({ type: 'reconcile', catalog, complete }),
    dismissNotice: () => dispatch({ type: 'dismissNotice' }),
  };
}

type Props = { restoreCart: RestoreCart; persistCart: PersistCart; children: ReactNode };

export function CartProvider({ restoreCart, persistCart, children }: Props) {
  const [state, dispatch] = useReducer(cartReducer, initialCartState);
  const actions = useMemo(() => toActions(dispatch), []);

  useEffect(() => {
    let active = true;
    restoreCart().then((lines) => {
      if (active) dispatch({ type: 'hydrate', lines });
    });
    return () => {
      active = false;
    };
  }, [restoreCart]);

  useEffect(() => {
    // Never write before the stored cart has been read.
    if (state.hydrated && state.dirty) persistCart(state.lines);
  }, [state.hydrated, state.dirty, state.lines, persistCart]);

  return (
    <ActionsContext.Provider value={actions}>
      <StateContext.Provider value={state}>{children}</StateContext.Provider>
    </ActionsContext.Provider>
  );
}

export function useCart(): CartState & CartActions {
  const state = useContext(StateContext);
  const actions = useContext(ActionsContext);
  if (!state || !actions) throw new Error('useCart requires CartProvider');
  return { ...state, ...actions };
}
