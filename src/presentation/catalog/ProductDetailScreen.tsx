import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ShareProduct } from '../../application/shareProduct';
import type { Product } from '../../domain/product';
import { Button } from '../Button';
import { AddToCartButton } from '../cart/AddToCartButton';
import { useCart } from '../cart/CartProvider';
import { formatMoney } from '../money';
import { stockLine } from '../stock';
import { useTheme } from '../theme';
import { useSharedCatalog } from './CatalogProvider';

type Props = {
  id: string;
  onBack: () => void;
  onOpenCart: () => void;
  shareProduct: ShareProduct;
};

function ShareButton({ product, shareProduct }: { product: Product; shareProduct: ShareProduct }) {
  const { colors } = useTheme();
  const [feedback, setFeedback] = useState('');

  const share = async () => {
    setFeedback('');
    const outcome = await shareProduct(product);
    if (outcome === 'copied') setFeedback('Enlace copiado');
    if (outcome === 'failed') setFeedback('No se pudo compartir');
  };

  return (
    <View style={styles.share}>
      <Text accessibilityLiveRegion="polite" aria-live="polite" style={{ color: colors.muted }}>
        {feedback}
      </Text>
      <Button variant="text" label="Compartir" onPress={share} />
    </View>
  );
}

function Detail({ product, onOpenCart }: { product: Product; onOpenCart: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { lines, add } = useCart();
  const [imageFailed, setImageFailed] = useState(false);
  const quantity = lines.find((line) => line.id === product.id)?.quantity ?? 0;
  const stock = stockLine(product.stock, colors);
  const discounted = product.discountPercent > 0 && product.listPrice > product.price;

  return (
    <>
      <ScrollView style={styles.fill} contentContainerStyle={[styles.column, styles.content]}>
        <View style={[styles.well, { backgroundColor: colors.imageWell }]}>
          {product.imageUrl && !imageFailed ? (
            <Image
              source={product.imageUrl}
              accessibilityLabel={product.title}
              contentFit="contain"
              onError={() => setImageFailed(true)}
              style={[styles.image, product.stock <= 0 && styles.soldOut]}
            />
          ) : (
            <Text style={styles.noImage}>Sin imagen</Text>
          )}
        </View>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {product.title}
        </Text>
        <Text style={[styles.meta, { color: colors.muted }]}>SKU {product.sku}</Text>
        {discounted && (
          <Text
            accessibilityLabel={`Precio de lista ${formatMoney(product.listPrice)}`}
            style={[styles.listPrice, { color: colors.muted }]}>
            {formatMoney(product.listPrice)}
          </Text>
        )}
        <Text style={[styles.price, { color: colors.text }]}>{formatMoney(product.price)}</Text>
        <Text style={[styles.stock, { color: stock.color }]}>{stock.label}</Text>
        {product.rating.total > 0 && (
          <Text style={[styles.meta, { color: colors.muted }]}>
            Calificación {product.rating.global.toFixed(1)} de 5 ({product.rating.total})
          </Text>
        )}
        {product.attributes.map((attribute) => (
          <View key={attribute.title} style={[styles.row, { borderBottomColor: colors.divider }]}>
            <Text style={[styles.cell, { color: colors.muted }]}>{attribute.title}</Text>
            <Text style={[styles.cell, { color: colors.text }]}>{attribute.value}</Text>
          </View>
        ))}
      </ScrollView>
      <View
        style={{
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.divider,
          paddingBottom: insets.bottom,
        }}>
        <View style={[styles.column, styles.actions]}>
          <AddToCartButton
            product={product}
            quantity={quantity}
            onAdd={add}
            idleLabel="Agregar al carrito"
          />
          {quantity > 0 && (
            <Button
              variant="text"
              label={`En tu carrito: ${quantity} · Ver carrito`}
              onPress={onOpenCart}
            />
          )}
        </View>
      </View>
    </>
  );
}

export function ProductDetailScreen({ id, onBack, onOpenCart, shareProduct }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { state, reload, retryFailedPages } = useSharedCatalog();

  const message = (title: string, action?: { label: string; onPress: () => void }) => (
    <View style={styles.message} accessibilityLiveRegion="polite">
      <Text style={[styles.body, { color: colors.text }]}>{title}</Text>
      {action && <Button label={action.label} onPress={action.onPress} />}
    </View>
  );

  const shown =
    state.status === 'ready' ? state.snapshot.items.find((item) => item.id === id) : undefined;

  const content = () => {
    if (state.status === 'loading') return message('Cargando producto');
    if (state.status === 'error') {
      return message('No pudimos cargar el producto. Revisa tu conexión.', {
        label: 'Reintentar',
        onPress: reload,
      });
    }
    const { items, pendingPages, failedPages } = state.snapshot;
    const product = items.find((item) => item.id === id);
    if (product) return <Detail key={product.id} product={product} onOpenCart={onOpenCart} />;
    // "Not found" is only certain once every page has arrived.
    if (pendingPages.length > 0) return message('Cargando producto');
    if (failedPages.length > 0) {
      return message('No se cargaron todos los productos', {
        label: 'Reintentar',
        onPress: retryFailedPages,
      });
    }
    return message('Producto no encontrado', { label: 'Ir al catálogo', onPress: onBack });
  };

  return (
    <View
      style={[
        styles.fill,
        { backgroundColor: colors.bg, paddingLeft: insets.left, paddingRight: insets.right },
      ]}>
      <View
        style={{
          backgroundColor: colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: colors.divider,
          paddingTop: insets.top,
        }}>
        <View style={[styles.column, styles.header]}>
          <Button
            variant="text"
            label="‹ Catálogo"
            accessibilityLabel="Volver al catálogo"
            onPress={onBack}
          />
          {shown && <ShareButton key={shown.id} product={shown} shareProduct={shareProduct} />}
        </View>
      </View>
      {content()}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  column: { width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: 16 },
  header: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  share: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  content: { paddingVertical: 16, gap: 8 },
  well: {
    width: '100%',
    maxWidth: 320,
    aspectRatio: 1,
    alignSelf: 'center',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '100%', height: '100%' },
  soldOut: { opacity: 0.5 },
  noImage: { fontSize: 14, color: '#475467' },
  title: { fontSize: 20, lineHeight: 28, fontWeight: '700' },
  meta: { fontSize: 14, lineHeight: 20 },
  listPrice: { fontSize: 16, textDecorationLine: 'line-through' },
  price: { fontSize: 28, lineHeight: 34, fontWeight: '700', fontVariant: ['tabular-nums'] },
  stock: { fontSize: 16, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 12, paddingVertical: 8, borderBottomWidth: 1 },
  cell: { flex: 1, fontSize: 14, lineHeight: 20 },
  actions: { paddingVertical: 12, gap: 4 },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  body: { fontSize: 16, lineHeight: 24, textAlign: 'center' },
});
