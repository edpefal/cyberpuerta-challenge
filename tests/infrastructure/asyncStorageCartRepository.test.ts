import AsyncStorage from '@react-native-async-storage/async-storage';

import { addProduct } from '../../src/domain/cart';
import { CART_KEY, createAsyncStorageCartRepository } from '../../src/infrastructure/asyncStorageCartRepository';
import { aProduct } from '../fixtures';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const repository = createAsyncStorageCartRepository();

beforeEach(() => AsyncStorage.clear());

describe('createAsyncStorageCartRepository', () => {
  it('round-trips a cart under a versioned key', async () => {
    const lines = addProduct([], aProduct());
    await repository.save(lines);
    expect(CART_KEY).toBe('cart:v1');
    await expect(repository.load()).resolves.toEqual(lines);
  });

  it.each(['{not json', 'null', '[]', '"text"', '{"lines":5}', '{"lines":[null,{"id":1}]}'])(
    'reads %s as an empty cart',
    async (raw) => {
      await AsyncStorage.setItem(CART_KEY, raw);
      await expect(repository.load()).resolves.toEqual([]);
    },
  );

  it('drops invalid lines and clamps quantities', async () => {
    const good = { id: 'a', title: 'A', price: 1, stock: 2, imageUrl: null, quantity: 7 };
    await AsyncStorage.setItem(CART_KEY, JSON.stringify({ lines: [good, { ...good, id: 'b', price: -1 }] }));
    await expect(repository.load()).resolves.toEqual([{ ...good, quantity: 2 }]);
  });
});
