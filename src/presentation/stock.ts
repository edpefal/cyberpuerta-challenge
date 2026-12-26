import { stockStatus } from '../domain/product';
import type { Theme } from './theme';

export function stockLine(stock: number, colors: Theme) {
  const status = stockStatus(stock);
  if (status.kind === 'soldOut') return { label: 'Agotado', color: colors.danger };
  if (status.kind === 'low') {
    const label = status.left === 1 ? 'Queda 1' : `Quedan ${status.left}`;
    return { label, color: colors.warning };
  }
  return { label: 'Disponible', color: colors.success };
}
