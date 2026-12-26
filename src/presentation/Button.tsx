import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useTheme } from './theme';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'filled' | 'text';
  accessibilityLabel?: string;
};

export function Button({ label, onPress, disabled = false, variant = 'filled', accessibilityLabel }: Props) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const filled = variant === 'filled';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: !filled ? 'transparent' : disabled ? colors.disabled : colors.primary, opacity: pressed ? 0.7 : 1 },
        focused && [styles.focus, { outlineColor: colors.primary }],
      ]}>
      <Text style={[styles.label, { color: disabled ? colors.onDisabled : filled ? colors.onPrimary : colors.primary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  focus: { outlineStyle: 'solid', outlineWidth: 2, outlineOffset: 2 },
  label: { fontSize: 16, lineHeight: 24, fontWeight: '600', textAlign: 'center' },
});
