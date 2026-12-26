import { Platform } from 'react-native';

import { createPlatformProductSharer } from '../../src/infrastructure/platformProductSharer';

const content = { title: 'SSD', path: '/producto/a' };
const writeText = jest.fn(async () => {});

function browser(share?: () => Promise<void>) {
  jest.replaceProperty(Platform, 'OS', 'web');
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { share, clipboard: { writeText } },
  });
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { origin: 'https://shop.test' },
  });
}

afterEach(() => {
  jest.restoreAllMocks();
  writeText.mockClear();
});

const share = () => createPlatformProductSharer().share(content);
const fail = (name: string) => async () => {
  throw Object.assign(new Error(name), { name });
};

describe('createPlatformProductSharer on web', () => {
  it('uses the Web Share API when present', async () => {
    const nativeShare = jest.fn(async () => {});
    browser(nativeShare);
    await expect(share()).resolves.toBe('shared');
    expect(nativeShare).toHaveBeenCalledWith({ title: 'SSD', url: 'https://shop.test/producto/a' });
  });

  it('treats a cancel as a cancel, without copying', async () => {
    browser(fail('AbortError'));
    await expect(share()).resolves.toBe('cancelled');
    expect(writeText).not.toHaveBeenCalled();
  });

  it.each([undefined, fail('NotAllowedError')])('copies the link as fallback', async (api) => {
    browser(api);
    await expect(share()).resolves.toBe('copied');
    expect(writeText).toHaveBeenCalledWith('https://shop.test/producto/a');
  });

  it('reports failure when copying is impossible', async () => {
    browser();
    writeText.mockRejectedValueOnce(new Error('denied'));
    await expect(share()).resolves.toBe('failed');
  });
});
