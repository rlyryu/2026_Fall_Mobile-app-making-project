import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { Border, Size, Spacing } from '@/constants/theme';

export interface BarDatum {
  /** x-axis label, e.g. "11월". */
  label: string;
  value: number;
  /** The period is still accumulating: drawn paler. */
  inProgress?: boolean;
  /** Spoken label for the whole column. */
  accessibilityLabel?: string;
}

interface Props {
  bars: readonly BarDatum[];
  /** Value that maps to the full plot height. Defaults to the largest bar (at least 1). */
  max?: number;
}

/** Plain-View bar chart (no chart library): one thin ink bar per period over a single baseline. */
export function MonthBarChart({ bars, max }: Props) {
  const theme = useTheme();
  const top = max ?? Math.max(1, ...bars.map((b) => b.value));

  return (
    <View style={styles.wrap}>
      <View style={[styles.plot, { borderBottomColor: theme.colors.onSurface }]}>
        {bars.map((b) => {
          const h = Math.round((Math.max(0, b.value) / top) * Size.chartHeight);
          return (
            <View
              key={b.label}
              accessible
              accessibilityLabel={b.accessibilityLabel ?? `${b.label} ${b.value}`}
              style={styles.column}>
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {b.value}
              </Text>
              <View
                style={{
                  width: Size.chartBar,
                  height: h,
                  backgroundColor: b.inProgress ? theme.colors.outline : theme.colors.onSurface,
                }}
              />
            </View>
          );
        })}
      </View>
      <View style={styles.axis}>
        {bars.map((b) => (
          <Text
            key={b.label}
            variant="labelSmall"
            style={[styles.axisLabel, { color: theme.colors.onSurfaceVariant }]}
            accessibilityElementsHidden
            importantForAccessibility="no">
            {b.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: Spacing.md, marginTop: Spacing.md },
  plot: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
    // room for the value label above the tallest bar
    height: Size.chartHeight + Spacing.lg,
    borderBottomWidth: Border.width,
  },
  column: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: Spacing.xs },
  axis: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.xs },
  axisLabel: { flex: 1, textAlign: 'center' },
});
