import { Pressable, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { Border, Size, Spacing, Weight } from '@/constants/theme';

export interface ChipOption<T> {
  value: T;
  label: string;
  /** Spoken label when the visible label is abbreviated (e.g. "월" -> "월요일"). */
  accessibilityLabel?: string;
}

interface Props<T> {
  options: readonly ChipOption<T>[];
  isSelected: (value: T) => boolean;
  onPress: (value: T) => void;
  /** One row of equal-width chips (weekdays, 1-7) instead of a wrapping row. */
  fill?: boolean;
}

/**
 * Square chips: outlined = off, ink fill with paper text = on. Single- or multi-select is
 * decided by the caller.
 */
export function ChoiceChips<T extends string | number | null>({ options, isSelected, onPress, fill }: Props<T>) {
  const theme = useTheme();
  const ink = theme.colors.onSurface;
  const paper = theme.colors.background;

  return (
    <View style={[styles.row, fill ? styles.fillRow : styles.wrapRow]}>
      {options.map((o) => {
        const selected = isSelected(o.value);
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onPress(o.value)}
            accessibilityRole="button"
            accessibilityLabel={o.accessibilityLabel ?? o.label}
            accessibilityState={{ selected }}
            style={[
              styles.chip,
              fill && styles.fillChip,
              { borderColor: ink, backgroundColor: selected ? ink : 'transparent' },
            ]}>
            <Text variant="labelLarge" style={{ color: selected ? paper : ink, fontWeight: selected ? Weight.bold : Weight.regular }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  wrapRow: { flexWrap: 'wrap', gap: Spacing.sm },
  fillRow: { gap: Spacing.xs },
  chip: {
    minHeight: Size.touch - Spacing.sm,
    paddingHorizontal: Spacing.md - Spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: Border.width,
  },
  fillChip: { flex: 1, paddingHorizontal: 0 },
});
