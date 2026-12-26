import { Image } from 'expo-image';
import { memo, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { productSummary, stockStatus, type Product } from '../domain/product';
import { Button } from './Button';
import { formatMoney } from './money';
import { useTheme, type Theme } from './theme';

function stockLine(stock: number, colors: Theme) {
  const status = stockStatus(stock);
  if (status.kind === 'soldOut') return { label: 'Agotado', color: colors.danger };
  if (status.kind === 'low') {
    const label = status.left === 1 ? 'Queda 1' : `Quedan ${status.left}`;
    return { label, color: colors.warning };
  }
  return { label: 'Disponible', color: colors.success };
}

type Props = {
  product: Product;
  width: number;
  /** Units of this product already in the cart. */
  quantity: number;
  onAdd: (product: Product) => void;
};

export const ProductCard = memo(function ProductCard({ product, width, quantity, onAdd }: Props) {
  const { colors } = useTheme();
  const [imageFailed, setImageFailed] = useState(false);
  const stock = stockLine(product.stock, colors);
  const summary = productSummary(product);
  const [justAdded, setJustAdded] = useState(0);
  const soldOut = product.stock <= 0;
  const atLimit = !soldOut && quantity >= product.stock;
  const label = soldOut
    ? 'Agotado'
    : justAdded
      ? 'Agregado ✓'
      : atLimit
        ? 'Límite alcanzado'
        : 'Agregar';

  useEffect(() => {
    if (!justAdded) return;
    const timer = setTimeout(() => setJustAdded(0), 1200);
    return () => clearTimeout(timer);
  }, [justAdded]);

  const add = () => {
    onAdd(product);
    setJustAdded((n) => n + 1);
  };

  return (
    <View
      style={[styles.card, { width, backgroundColor: colors.surface, borderColor: colors.divider }]}>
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
          // The well stays white in dark mode, so this text uses a fixed gray.
          <Text style={styles.noImage}>Sin imagen</Text>
        )}
      </View>
      <Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>
        {product.title}
      </Text>
      <Text numberOfLines={1} style={[styles.meta, { color: colors.muted }]}>
        {summary}
      </Text>
      <Text style={[styles.price, { color: colors.text }]}>{formatMoney(product.price)}</Text>
      <Text style={[styles.meta, styles.stock, { color: stock.color }]}>{stock.label}</Text>
      <View style={styles.action}>
        <Button
          label={label}
          accessibilityLabel={label === 'Agregar' ? `Agregar ${product.title} al carrito` : label}
          disabled={soldOut || atLimit}
          onPress={add}
        />
      </View>
      <Text accessibilityLiveRegion="polite" aria-live="polite" style={styles.announcement}>
        {justAdded ? 'Agregado al carrito' : ''}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 12, padding: 8, gap: 4 },
  well: {
    aspectRatio: 1,
    width: '100%',
    maxHeight: 160,
    borderRadius: 8,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '100%', height: '100%' },
  soldOut: { opacity: 0.5 },
  noImage: { fontSize: 12, color: '#475467' },
  title: { fontSize: 14, lineHeight: 20, minHeight: 40 },
  meta: { fontSize: 12, lineHeight: 16, minHeight: 16 },
  price: { fontSize: 18, lineHeight: 24, fontWeight: '700', fontVariant: ['tabular-nums'] },
  stock: { fontWeight: '600' },
  action: { marginTop: 'auto' },
  announcement: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
