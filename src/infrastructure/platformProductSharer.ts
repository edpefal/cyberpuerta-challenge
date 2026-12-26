import * as Linking from 'expo-linking';
import { Platform, Share } from 'react-native';

import type { ProductSharer, ShareOutcome } from '../domain/productSharer';

async function shareOnWeb(title: string, url: string): Promise<ShareOutcome> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, url });
      return 'shared';
    } catch (error) {
      if ((error as { name?: string } | null)?.name === 'AbortError') return 'cancelled';
      // Anything else (unsupported data, permissions) falls back to copying.
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
}

export function createPlatformProductSharer(): ProductSharer {
  return {
    async share({ title, path }) {
      if (Platform.OS === 'web') return shareOnWeb(title, `${window.location.origin}${path}`);
      try {
        const result = await Share.share({ message: `${title}\n${Linking.createURL(path)}` });
        return result.action === Share.dismissedAction ? 'cancelled' : 'shared';
      } catch {
        return 'failed';
      }
    },
  };
}
