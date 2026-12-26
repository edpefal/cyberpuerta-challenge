import { router, useLocalSearchParams } from 'expo-router';

import { shareProduct } from '@/di/container';
import { ProductDetailScreen } from '@/presentation/catalog/ProductDetailScreen';

export default function ProductRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <ProductDetailScreen
      id={id}
      shareProduct={shareProduct}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      onOpenCart={() => router.push('/carrito')}
    />
  );
}
