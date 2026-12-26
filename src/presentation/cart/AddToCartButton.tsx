import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import type { Product } from '../../domain/product';
import { Button } from '../Button';

type Props = {
  product: Product;
  /** Units of this product already in the cart. */
  quantity: number;
  onAdd: (product: Product) => void;
  idleLabel: string;
};

export function AddToCartButton({ product, quantity, onAdd, idleLabel }: Props) {
  const [justAdded, setJustAdded] = useState(0);
  const soldOut = product.stock <= 0;
  const atLimit = !soldOut && quantity >= product.stock;
  const label = soldOut
    ? 'Agotado'
    : justAdded
      ? 'Agregado ✓'
      : atLimit
        ? 'Límite alcanzado'
        : idleLabel;

  useEffect(() => {
    if (!justAdded) return;
    const timer = setTimeout(() => setJustAdded(0), 1200);
    return () => clearTimeout(timer);
  }, [justAdded]);

  return (
    <>
      <Button
        label={label}
        accessibilityLabel={label === idleLabel ? `Agregar ${product.title} al carrito` : label}
        disabled={soldOut || atLimit}
        onPress={() => {
          onAdd(product);
          setJustAdded((n) => n + 1);
        }}
      />
      <Text accessibilityLiveRegion="polite" aria-live="polite" style={styles.announcement}>
        {justAdded ? 'Agregado al carrito' : ''}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  announcement: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
