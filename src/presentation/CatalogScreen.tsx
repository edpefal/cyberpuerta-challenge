import { useCallback } from 'react';
import { FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { LoadCatalog } from '../application/loadCatalog';
import type { SimulateMode } from '../domain/catalogRepository';
import type { Product } from '../domain/product';
import { Button } from './Button';
import { ProductCard } from './ProductCard';
import { useTheme } from './theme';
import { useCatalog } from './useCatalog';

const MAX_WIDTH = 960;
const SIMULATION_LABELS: Record<SimulateMode, string> = {
  slow: 'lenta',
  empty: 'vacía',
  error: 'error',
};

type Props = {
  loadCatalog: LoadCatalog;
  simulate: SimulateMode | undefined;
  onExitSimulation: () => void;
};

export function CatalogScreen({ loadCatalog, simulate, onExitSimulation }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state, reload, retryFailedPages } = useCatalog(loadCatalog, simulate);

  const columns = width >= 900 ? 4 : width >= 600 ? 3 : 2;
  const padding = width < 390 ? 12 : 16;
  const gap = width < 390 ? 8 : 12;
  const contentWidth = Math.min(width - insets.left - insets.right, MAX_WIDTH);
  const cardWidth = Math.floor((contentWidth - padding * 2 - gap * (columns - 1)) / columns);

  const renderItem = useCallback(
    ({ item }: { item: Product }) => <ProductCard product={item} width={cardWidth} />,
    [cardWidth],
  );

  const message = (title: string) => (
    <View style={styles.message} accessibilityLiveRegion="polite">
      <Text style={[styles.messageText, { color: colors.text }]}>{title}</Text>
      <Button label="Reintentar" onPress={reload} />
    </View>
  );

  const content = () => {
    if (state.status === 'loading') {
      return (
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Cargando productos"
          style={[styles.skeletonGrid, { width: contentWidth, padding, gap }]}>
          {Array.from({ length: 6 }, (_, index) => (
            <View
              key={index}
              style={[
                styles.skeletonCard,
                { width: cardWidth, backgroundColor: colors.surface, borderColor: colors.divider },
              ]}>
              <View style={[styles.skeletonImage, { backgroundColor: colors.skeleton }]} />
              <View style={[styles.skeletonLine, { backgroundColor: colors.skeleton }]} />
              <View style={[styles.skeletonLine, { backgroundColor: colors.skeleton }]} />
            </View>
          ))}
        </View>
      );
    }
    if (state.status === 'error') {
      return message('No pudimos cargar el catálogo. Revisa tu conexión.');
    }

    const { items, total, failedPages, pendingPages } = state.snapshot;
    if (items.length === 0 && pendingPages.length === 0 && failedPages.length === 0) {
      return message('No hay productos por ahora');
    }
    const partial = pendingPages.length > 0 || failedPages.length > 0;

    return (
      <FlatList
        key={columns}
        data={items}
        numColumns={columns}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        initialNumToRender={6}
        windowSize={7}
        style={styles.list}
        contentContainerStyle={[
          styles.listContent,
          { width: contentWidth, padding, gap, paddingBottom: padding + insets.bottom },
        ]}
        columnWrapperStyle={{ gap }}
        ListHeaderComponent={
          <Text accessibilityLiveRegion="polite" style={[styles.count, { color: colors.muted }]}>
            {partial ? `${items.length} de ${total} cargados` : `${items.length} productos`}
          </Text>
        }
        ListFooterComponent={
          failedPages.length > 0 ? (
            <View style={[styles.footer, { backgroundColor: colors.dangerBg }]}>
              <Text style={[styles.messageText, { color: colors.danger }]}>
                No se cargaron todos los productos
              </Text>
              <Button label="Reintentar" onPress={retryFailedPages} />
            </View>
          ) : undefined
        }
      />
    );
  };

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: colors.bg, paddingLeft: insets.left, paddingRight: insets.right },
      ]}>
      <View
        style={{
          backgroundColor: colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: colors.divider,
          paddingTop: insets.top,
        }}>
        <View style={[styles.header, { width: contentWidth, paddingHorizontal: padding }]}>
          <Text accessibilityRole="header" style={[styles.headerTitle, { color: colors.text }]}>
            Tienda
          </Text>
        </View>
      </View>
      {simulate && (
        <View style={[styles.banner, { backgroundColor: colors.warningBg }]}>
          <Text style={[styles.messageText, { color: colors.warning }]}>
            Simulación: {SIMULATION_LABELS[simulate]}
          </Text>
          <Button label="Salir de la simulación" onPress={onExitSimulation} />
        </View>
      )}
      {content()}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { minHeight: 56, alignSelf: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  banner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 8,
  },
  list: { flex: 1 },
  listContent: { alignSelf: 'center' },
  count: { fontSize: 12, lineHeight: 16 },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  messageText: { fontSize: 16, lineHeight: 24, textAlign: 'center' },
  footer: { alignItems: 'center', gap: 8, padding: 16, borderRadius: 12 },
  skeletonGrid: { alignSelf: 'center', flexDirection: 'row', flexWrap: 'wrap' },
  skeletonCard: { borderWidth: 1, borderRadius: 12, padding: 8, gap: 8 },
  skeletonImage: { aspectRatio: 1, width: '100%', maxHeight: 160, borderRadius: 8 },
  skeletonLine: { height: 16, borderRadius: 4 },
});
