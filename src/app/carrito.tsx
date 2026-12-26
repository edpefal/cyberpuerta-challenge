import { router } from 'expo-router';

import { CartScreen } from '@/presentation/cart/CartScreen';

export default function CartRoute() {
  return <CartScreen onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />;
}
