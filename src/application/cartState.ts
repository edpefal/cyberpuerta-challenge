import { addProduct, reconcile, removeLine, setQuantity, type CartLine } from '../domain/cart';
import type { Product } from '../domain/product';

export type CartChange =
  | { type: 'add'; product: Product }
  | { type: 'setQuantity'; id: string; quantity: number }
  | { type: 'remove'; id: string }
  | { type: 'reconcile'; catalog: Product[]; complete: boolean };

export type CartAction =
  | CartChange
  | { type: 'hydrate'; lines: CartLine[] }
  | { type: 'dismissNotice' };

export type CartState = {
  lines: CartLine[];
  hydrated: boolean;
  /** Changes made before the stored cart arrived; replayed on top of it. */
  pending: CartChange[];
  notice: boolean;
  /** True once there is something that differs from what is stored. */
  dirty: boolean;
};

export const initialCartState: CartState = {
  lines: [],
  hydrated: false,
  pending: [],
  notice: false,
  dirty: false,
};

function apply(state: CartState, change: CartChange): CartState {
  let lines = state.lines;
  let notice = state.notice;
  if (change.type === 'add') lines = addProduct(lines, change.product);
  else if (change.type === 'setQuantity') lines = setQuantity(lines, change.id, change.quantity);
  else if (change.type === 'remove') lines = removeLine(lines, change.id);
  else {
    const result = reconcile(lines, change.catalog, change.complete);
    lines = result.lines;
    notice = notice || result.changed;
  }
  if (lines === state.lines && notice === state.notice) return state;
  return { ...state, lines, notice, dirty: state.dirty || lines !== state.lines };
}

export function cartReducer(state: CartState, action: CartAction): CartState {
  if (action.type === 'dismissNotice') return { ...state, notice: false };
  if (action.type === 'hydrate') {
    if (state.hydrated) return state;
    const restored = { ...initialCartState, hydrated: true, lines: action.lines };
    return state.pending.reduce(apply, restored);
  }
  if (state.hydrated) return apply(state, action);
  return { ...apply(state, action), pending: [...state.pending, action] };
}
