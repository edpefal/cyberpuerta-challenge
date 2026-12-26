import { Image } from 'expo-image';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isAvailable, itemCount, subtotal, type CartLine } from '../../domain/cart';
import { Button } from '../Button';
import { formatMoney } from '../money';
import { useTheme, type Theme } from '../theme';
import { useCart } from './CartProvider';

type LineProps = {
  line: CartLine;
  colors: Theme;
  onQuantity: (id: string, quantity: number) => void;
  onRemove: (id: string) => void;
};

function Line({ line, colors, onQuantity, onRemove }: LineProps) {
  const available = isAvailable(line);
  return (
    <View style={[styles.line, { backgroundColor: colors.surface, borderColor: colors.divider }]}>
      <View style={[styles.well, { backgroundColor: colors.imageWell }]}>
        {line.imageUrl && (
          <Image source={line.imageUrl} contentFit="contain" alt="" style={styles.image} />
        )}
      </View>
      <View style={styles.info}>
        <Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>
          {line.title}
        </Text>
        <Text style={[styles.meta, { color: colors.muted }]}>{formatMoney(line.price)} c/u</Text>
        {!available && (
          <Text style={[styles.meta, { color: colors.danger }]}>
            Agotado, no cuenta en el subtotal
          </Text>
        )}
        <View style={styles.controls}>
          {available && (
            <>
              <Button
                label="−"
                accessibilityLabel={`Disminuir cantidad de ${line.title}`}
                disabled={line.quantity <= 1}
                onPress={() => onQuantity(line.id, line.quantity - 1)}
              />
              <Text
                accessibilityLiveRegion="polite"
                style={[styles.quantity, { color: colors.text }]}>
                {line.quantity}
              </Text>
              <Button
                label="+"
                accessibilityLabel={`Aumentar cantidad de ${line.title}`}
                disabled={line.quantity >= line.stock}
                onPress={() => onQuantity(line.id, line.quantity + 1)}
              />
            </>
          )}
          <Button
            variant="text"
            label="Quitar"
            accessibilityLabel={`Quitar ${line.title}`}
            onPress={() => onRemove(line.id)}
          />
          {available && (
            <Text style={[styles.total, { color: colors.text }]}>
              {formatMoney(line.price * line.quantity)}
            </Text>
          )}
        </View>
        {available && line.quantity >= line.stock && (
          <Text style={[styles.meta, { color: colors.warning }]}>
            Máximo disponible: {line.stock}
          </Text>
        )}
      </View>
    </View>
  );
}

export function CartScreen({ onBack }: { onBack: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { lines, hydrated, notice, setQuantity, remove, dismissNotice } = useCart();
  const count = itemCount(lines);

  const message = (title: string) => (
    <View style={styles.message}>
      <Text style={[styles.body, { color: colors.text }]}>{title}</Text>
      {hydrated && <Button label="Ver catálogo" onPress={onBack} />}
    </View>
  );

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
        <View style={[styles.column, styles.header]}>
          <Button
            variant="text"
            label="‹ Catálogo"
            accessibilityLabel="Volver al catálogo"
            onPress={onBack}
          />
          <Text accessibilityRole="header" style={[styles.headerTitle, { color: colors.text }]}>
            Tu carrito
          </Text>
        </View>
      </View>
      {!hydrated ? (
        message('Cargando carrito')
      ) : lines.length === 0 ? (
        message('Tu carrito está vacío')
      ) : (
        <>
          <FlatList
            data={lines}
            keyExtractor={(line) => line.id}
            style={styles.screen}
            contentContainerStyle={[styles.column, styles.list]}
            ListHeaderComponent={
              notice ? (
                <View style={[styles.notice, { backgroundColor: colors.warningBg }]}>
                  <Text style={[styles.body, { color: colors.warning }]}>
                    Actualizamos tu carrito: precio o existencias cambiaron
                  </Text>
                  <Button variant="text" label="Entendido" onPress={dismissNotice} />
                </View>
              ) : undefined
            }
            renderItem={({ item }) => (
              <Line line={item} colors={colors} onQuantity={setQuantity} onRemove={remove} />
            )}
          />
          <View
            style={{
              backgroundColor: colors.surface,
              borderTopWidth: 1,
              borderTopColor: colors.divider,
              paddingBottom: insets.bottom,
            }}>
            <View accessibilityLiveRegion="polite" style={[styles.column, styles.summary]}>
              <Text style={[styles.body, { color: colors.text }]}>
                Subtotal ({count} {count === 1 ? 'artículo' : 'artículos'})
              </Text>
              <Text style={[styles.subtotal, { color: colors.text }]}>
                {formatMoney(subtotal(lines))}
              </Text>
            </View>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  column: { width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: 12 },
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  list: { paddingVertical: 12, gap: 8 },
  line: { flexDirection: 'row', gap: 12, padding: 8, borderWidth: 1, borderRadius: 12 },
  well: { width: 72, height: 72, borderRadius: 8, padding: 4 },
  image: { width: '100%', height: '100%' },
  info: { flex: 1, gap: 4 },
  title: { fontSize: 14, lineHeight: 20 },
  meta: { fontSize: 12, lineHeight: 16 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  quantity: { minWidth: 24, textAlign: 'center', fontSize: 16, fontVariant: ['tabular-nums'] },
  total: { marginLeft: 'auto', fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  notice: { padding: 12, borderRadius: 8, alignItems: 'center', gap: 4 },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  subtotal: { fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] },
  body: { fontSize: 16, lineHeight: 24, textAlign: 'center' },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
});
