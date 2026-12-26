import { router } from 'expo-router';

import { CatalogScreen } from '@/presentation/CatalogScreen';

export default function CatalogRoute() {
  return (
    <CatalogScreen
      onOpenCart={() => router.push('/carrito')}
      onOpenProduct={(id) => router.push({ pathname: '/producto/[id]', params: { id } })}
      onExitSimulation={() => router.replace('/')}
    />
  );
}
