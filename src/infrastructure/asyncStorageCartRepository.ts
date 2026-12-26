import AsyncStorage from '@react-native-async-storage/async-storage';

import { clampToStock, type CartLine } from '../domain/cart';
import type { CartRepository } from '../domain/cartRepository';

export const CART_KEY = 'cart:v1';

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

function toLine(value: unknown): CartLine | null {
  if (typeof value !== 'object' || value === null) return null;
  const { id, title, price, stock, imageUrl, quantity } = value as Record<string, unknown>;
  if (typeof id !== 'string' || !id || typeof title !== 'string') return null;
  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) return null;
  if (!isCount(stock) || !isCount(quantity) || quantity < 1) return null;
  return {
    id,
    title,
    price,
    stock,
    imageUrl: typeof imageUrl === 'string' ? imageUrl : null,
    quantity: stock > 0 ? clampToStock(quantity, stock) : quantity,
  };
}

function parse(raw: string | null): CartLine[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    const lines = (data as { lines?: unknown } | null)?.lines;
    if (!Array.isArray(lines)) return [];
    const valid = lines.map(toLine).filter((line): line is CartLine => line !== null);
    return [...new Map(valid.map((line) => [line.id, line])).values()];
  } catch {
    return [];
  }
}

export function createAsyncStorageCartRepository(): CartRepository {
  return {
    load: async () => parse(await AsyncStorage.getItem(CART_KEY)),
    save: (lines) => AsyncStorage.setItem(CART_KEY, JSON.stringify({ lines })),
  };
}
