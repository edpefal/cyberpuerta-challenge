import { Image } from 'expo-image';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { productSummary, type Product } from '../domain/product';
import { AddToCartButton } from './cart/AddToCartButton';
import { formatMoney } from './money';
import { stockLine } from './stock';
import { useTheme } from './theme';

type Props = {
  product: Product;
  width: number;
  /** Units of this product already in the cart. */
  quantity: number;
  onAdd: (product: Product) => void;
  onOpen: (id: string) => void;
};

export const ProductCard = memo(function ProductCard({
  product,
  width,
  quantity,
  onAdd,
  onOpen,
}: Props) {
  const { colors } = useTheme();
  const [imageFailed, setImageFailed] = useState(false);
  const stock = stockLine(product.stock, colors);
  const summary = productSummary(product);
  return (
    <View
      style={[styles.card, { width, backgroundColor: colors.surface, borderColor: colors.divider }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${product.title}, ${formatMoney(product.price)}, ${stock.label}`}
        onPress={() => onOpen(product.id)}
        style={({ pressed }) => [styles.open, { opacity: pressed ? 0.7 : 1 }]}>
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
      </Pressable>
      <View style={styles.action}>
        <AddToCartButton product={product} quantity={quantity} onAdd={onAdd} idleLabel="Agregar" />
      </View>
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
  open: { gap: 4 },
  action: { marginTop: 'auto' },
});
