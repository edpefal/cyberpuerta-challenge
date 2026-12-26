import { router, useLocalSearchParams } from 'expo-router';

import { ProductDetailScreen } from '@/presentation/catalog/ProductDetailScreen';

export default function ProductRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <ProductDetailScreen
      id={id}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      onOpenCart={() => router.push('/carrito')}
    />
  );
}
