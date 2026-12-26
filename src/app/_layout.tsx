import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  useGlobalSearchParams,
  usePathname,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { loadCatalog, persistCart, restoreCart } from '@/di/container';
import { parseSimulate } from '@/domain/catalogRepository';
import { CartProvider } from '@/presentation/cart/CartProvider';
import { CatalogProvider } from '@/presentation/catalog/CatalogProvider';
import { useTheme } from '@/presentation/theme';

// A cold load of another route still mounts the catalog underneath: back works and it reconciles.
export const unstable_settings = { anchor: 'index' };

export default function RootLayout() {
  const { isDark, colors } = useTheme();
  const base = isDark ? DarkTheme : DefaultTheme;

  // The simulation mode is chosen on the catalog URL and kept while visiting other screens.
  const pathname = usePathname();
  const param = parseSimulate(useGlobalSearchParams().simulate);
  const [simulate, setSimulate] = useState(param);
  if (pathname === '/' && param !== simulate) setSimulate(param);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.bg);
    if (Platform.OS === 'web') {
      document.documentElement.lang = 'es-MX';
      document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
      document.body.style.backgroundColor = colors.bg;
    }
  }, [isDark, colors.bg]);

  return (
    <ThemeProvider
      value={{
        ...base,
        colors: {
          ...base.colors,
          background: colors.bg,
          card: colors.surface,
          text: colors.text,
          border: colors.divider,
          primary: colors.primary,
        },
      }}>
      <CartProvider restoreCart={restoreCart} persistCart={persistCart}>
        <CatalogProvider loadCatalog={loadCatalog} simulate={simulate}>
          <Stack screenOptions={{ headerShown: false, title: 'Tienda' }} />
        </CatalogProvider>
      </CartProvider>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
