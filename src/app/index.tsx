import { router, useLocalSearchParams } from 'expo-router';

import { loadCatalog } from '@/di/container';
import { parseSimulate } from '@/domain/catalogRepository';
import { CatalogScreen } from '@/presentation/CatalogScreen';

export default function CatalogRoute() {
  const params = useLocalSearchParams<{ simulate?: string }>();
  const simulate = parseSimulate(params.simulate);

  return (
    <CatalogScreen
      // A new simulation mode starts from a clean loading state.
      key={simulate ?? 'live'}
      loadCatalog={loadCatalog}
      simulate={simulate}
      onOpenCart={() => router.push('/carrito')}
      onExitSimulation={() => router.replace('/')}
    />
  );
}
