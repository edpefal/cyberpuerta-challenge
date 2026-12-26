import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { persistCart, restoreCart } from '@/di/container';
import { CartProvider } from '@/presentation/cart/CartProvider';
import { useTheme } from '@/presentation/theme';

// A cold load of another route still mounts the catalog underneath: back works and it reconciles.
export const unstable_settings = { anchor: 'index' };

export default function RootLayout() {
  const { isDark, colors } = useTheme();
  const base = isDark ? DarkTheme : DefaultTheme;

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.bg);
    if (Platform.OS === 'web') {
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
        <Stack screenOptions={{ headerShown: false, title: 'Tienda' }} />
      </CartProvider>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
