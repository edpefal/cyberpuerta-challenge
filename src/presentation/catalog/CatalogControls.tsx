import { useEffect, useRef, useState, type ComponentRef, type Ref } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { emptyQuery, isFiltering, type CatalogQuery, type SortOrder } from '../../domain/catalogQuery';
import { Button } from '../Button';
import { useTheme } from '../theme';

const SORT_LABELS: Record<SortOrder, string> = {
  relevance: 'Relevancia',
  priceAsc: 'Precio: menor a mayor',
  priceDesc: 'Precio: mayor a menor',
};

type ChipProps = {
  label: string;
  active: boolean;
  expanded?: boolean;
  onPress: () => void;
  ref?: Ref<ComponentRef<typeof View>>;
};

function Chip({ label, active, expanded, onPress, ref }: ChipProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      aria-pressed={expanded === undefined ? active : undefined}
      aria-expanded={expanded}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: active ? colors.primary : colors.surface,
          borderColor: active ? colors.primary : colors.control,
          opacity: pressed ? 0.7 : 1,
        },
      ]}>
      <Text style={[styles.chipLabel, { color: active ? colors.onPrimary : colors.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

type Props = {
  query: CatalogQuery;
  capacities: string[];
  onChange: (query: CatalogQuery) => void;
};

export function CatalogControls({ query, capacities, onChange }: Props) {
  const { colors } = useTheme();
  const [panel, setPanel] = useState<'capacity' | 'sort' | null>(null);
  const toggle = (next: 'capacity' | 'sort') => setPanel(panel === next ? null : next);
  const capacityChip = useRef<ComponentRef<typeof View>>(null);
  const sortChip = useRef<ComponentRef<typeof View>>(null);
  // Closing removes the focused option, so focus goes back to the chip that opened the panel.
  const close = () => {
    const trigger = panel === 'capacity' ? capacityChip : panel === 'sort' ? sortChip : null;
    trigger?.current?.focus?.();
    setPanel(null);
  };
  const select = (change: Partial<CatalogQuery>) => {
    onChange({ ...query, ...change });
    close();
  };

  useEffect(() => {
    if (Platform.OS !== 'web' || !panel) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      (panel === 'capacity' ? capacityChip : sortChip).current?.focus?.();
      setPanel(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panel]);

  return (
    <View style={styles.controls}>
      <View style={styles.searchRow}>
        <TextInput
          value={query.text}
          onChangeText={(text) => onChange({ ...query, text })}
          placeholder="Buscar por nombre o SKU"
          accessibilityLabel="Buscar por nombre o SKU"
          placeholderTextColor={colors.muted}
          autoCorrect={false}
          style={[
            styles.search,
            { color: colors.text, backgroundColor: colors.surface, borderColor: colors.control },
          ]}
        />
        {query.text !== '' && (
          <Button
            variant="text"
            label="✕"
            accessibilityLabel="Borrar búsqueda"
            onPress={() => onChange({ ...query, text: '' })}
          />
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}>
        <Chip
          label="En stock"
          active={query.inStockOnly}
          onPress={() => onChange({ ...query, inStockOnly: !query.inStockOnly })}
        />
        <Chip
          ref={capacityChip}
          label={query.capacity ? `Capacidad: ${query.capacity}` : 'Capacidad'}
          active={query.capacity !== null}
          expanded={panel === 'capacity'}
          onPress={() => toggle('capacity')}
        />
        <Chip
          ref={sortChip}
          label={query.sort === 'relevance' ? 'Ordenar' : SORT_LABELS[query.sort]}
          active={query.sort !== 'relevance'}
          expanded={panel === 'sort'}
          onPress={() => toggle('sort')}
        />
        {(isFiltering(query) || query.sort !== 'relevance') && (
          <Button variant="text" label="Limpiar filtros" onPress={() => select(emptyQuery)} />
        )}
      </ScrollView>
      {panel === 'capacity' && (
        <View style={styles.panel}>
          {[null, ...capacities].map((capacity) => (
            <Chip
              key={capacity ?? 'all'}
              label={capacity ?? 'Todas'}
              active={query.capacity === capacity}
              onPress={() => select({ capacity })}
            />
          ))}
        </View>
      )}
      {panel === 'sort' && (
        <View style={styles.panel}>
          {(Object.keys(SORT_LABELS) as SortOrder[]).map((sort) => (
            <Chip
              key={sort}
              label={SORT_LABELS[sort]}
              active={query.sort === sort}
              onPress={() => select({ sort })}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  controls: { gap: 8, paddingTop: 8 },
  searchRow: { flexDirection: 'row', gap: 8 },
  search: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  chips: { gap: 8, alignItems: 'center', padding: 2 },
  chip: {
    minHeight: 44,
    minWidth: 44,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipLabel: { fontSize: 14, fontWeight: '600' },
  panel: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
