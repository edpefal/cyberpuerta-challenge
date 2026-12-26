import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { capacityOptions, emptyQuery, isFiltering, queryProducts } from '../domain/catalogQuery';
import { itemCount } from '../domain/cart';
import type { SimulateMode } from '../domain/catalogRepository';
import type { Product } from '../domain/product';
import { Button } from './Button';
import { useCart } from './cart/CartProvider';
import { CatalogControls } from './catalog/CatalogControls';
import { useSharedCatalog } from './catalog/CatalogProvider';
import { ProductCard } from './ProductCard';
import { useTheme } from './theme';

const MAX_WIDTH = 960;
const SIMULATION_LABELS: Record<SimulateMode, string> = {
  slow: 'lenta',
  empty: 'vacía',
  error: 'error',
};

type Props = {
  onExitSimulation: () => void;
  onOpenCart: () => void;
  onOpenProduct: (id: string) => void;
};

export function CatalogScreen({ onExitSimulation, onOpenCart, onOpenProduct }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state, reload, retryFailedPages, simulate } = useSharedCatalog();

  const { lines, add } = useCart();
  const quantities = useMemo(() => new Map(lines.map((l) => [l.id, l.quantity])), [lines]);
  const count = itemCount(lines);

  const [query, setQuery] = useState(emptyQuery);
  const deferredQuery = useDeferredValue(query);
  const products = state.status === 'ready' ? state.snapshot.items : undefined;
  const capacities = useMemo(() => capacityOptions(products ?? []), [products]);
  const results = useMemo(
    () => queryProducts(products ?? [], deferredQuery),
    [products, deferredQuery],
  );
  const list = useRef<FlatList<Product>>(null);
  useEffect(() => {
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [deferredQuery]);

  const columns = width >= 900 ? 4 : width >= 600 ? 3 : 2;
  const padding = width < 390 ? 12 : 16;
  const gap = width < 390 ? 8 : 12;
  const contentWidth = Math.min(width - insets.left - insets.right, MAX_WIDTH);
  const cardWidth = Math.floor((contentWidth - padding * 2 - gap * (columns - 1)) / columns);

  const openRef = useRef(onOpenProduct);
  useEffect(() => {
    openRef.current = onOpenProduct;
  });
  const openProduct = useCallback((id: string) => openRef.current(id), []);

  const renderItem = useCallback(
    ({ item }: { item: Product }) => (
      <ProductCard
        product={item}
        width={cardWidth}
        quantity={quantities.get(item.id) ?? 0}
        onAdd={add}
        onOpen={openProduct}
      />
    ),
    [cardWidth, quantities, add, openProduct],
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
    let countLine = partial ? `${items.length} de ${total} cargados` : `${items.length} productos`;
    if (isFiltering(deferredQuery)) {
      countLine = `${results.length} ${results.length === 1 ? 'resultado' : 'resultados'}`;
      if (pendingPages.length > 0) countLine += ' (cargando más…)';
      else if (failedPages.length > 0) countLine += ' (carga incompleta)';
    }
    const term = deferredQuery.text.trim();

    return (
      <FlatList
        ref={list}
        key={columns}
        data={results}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={styles.noResults}>
            <Text style={[styles.messageText, { color: colors.text }]}>
              {term ? `Sin resultados para «${term}»` : 'Sin resultados'}
            </Text>
            <Button label="Limpiar búsqueda y filtros" onPress={() => setQuery(emptyQuery)} />
          </View>
        }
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
            {countLine}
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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Carrito, ${count} ${count === 1 ? 'artículo' : 'artículos'}`}
            onPress={onOpenCart}
            style={({ pressed }) => [styles.cartButton, { opacity: pressed ? 0.7 : 1 }]}>
            <Text style={styles.cartIcon}>🛒</Text>
            {count > 0 && (
              <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                <Text style={[styles.badgeText, { color: colors.onPrimary }]}>{count}</Text>
              </View>
            )}
          </Pressable>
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
      {state.status === 'ready' && state.snapshot.items.length > 0 && (
        <View style={{ width: contentWidth, alignSelf: 'center', paddingHorizontal: padding }}>
          <CatalogControls query={query} capacities={capacities} onChange={setQuery} />
        </View>
      )}
      {content()}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    minHeight: 56,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cartButton: { width: 48, height: 44, alignItems: 'center', justifyContent: 'center' },
  cartIcon: { fontSize: 22 },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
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
  noResults: { alignItems: 'center', gap: 16, paddingVertical: 48 },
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
