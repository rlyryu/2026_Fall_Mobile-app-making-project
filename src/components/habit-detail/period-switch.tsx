import { Pressable, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { Size, Spacing, Weight } from '@/constants/theme';

export interface PeriodOption<V extends string> {
  value: V;
  label: string;
  /** Spoken label (the visible one may be a single letter). */
  accessibilityLabel: string;
  disabled?: boolean;
}

interface Props<V extends string> {
  options: readonly PeriodOption<V>[];
  value: V;
  onChange: (value: V) => void;
}

/** Text-only segmented switch for a SectionHeader's right side. Selected = bold ink; disabled = faded. */
export function PeriodSwitch<V extends string>({ options, value, onChange }: Props<V>) {
  const theme = useTheme();
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            disabled={o.disabled}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityLabel={o.accessibilityLabel}
            accessibilityState={{ selected, disabled: !!o.disabled }}
            style={styles.option}>
            <Text
              variant="labelLarge"
              style={[
                { color: o.disabled ? theme.colors.onSurfaceDisabled : theme.colors.onSurfaceVariant },
                selected && { color: theme.colors.onSurface, ...styles.selected },
              ]}>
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
  option: { minWidth: Size.touch * 0.75, minHeight: Size.touch, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.xs },
  selected: { fontWeight: Weight.bold, textDecorationLine: 'underline' },
});
