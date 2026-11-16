import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { ProgressBar } from '@/components/common/progress-bar';
import { Border, Size, Spacing } from '@/constants/theme';

export interface StreakItem {
  key: string;
  /** Already formatted, e.g. "10월 2일 – 10월 10일". */
  rangeLabel: string;
  /** Already formatted, e.g. "9일" or "3주". */
  lengthLabel: string;
  /** length / best length, 0-1. */
  ratio: number;
}

interface Props {
  items: readonly StreakItem[];
}

/** Top streaks: date range, a thin proportional line, and the length. */
export function StreakList({ items }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.wrap}>
      {items.map((it) => (
        <View
          key={it.key}
          accessible
          accessibilityLabel={`${it.rangeLabel}, ${it.lengthLabel}`}
          style={[styles.row, { borderBottomColor: theme.colors.outlineVariant }]}>
          <View style={styles.body}>
            <Text variant="bodySmall">{it.rangeLabel}</Text>
            <ProgressBar ratio={it.ratio} color={theme.colors.onSurface} />
          </View>
          <Text variant="titleSmall" style={styles.length}>
            {it.lengthLabel}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: Spacing.md },
  row: {
    minHeight: Size.touch + Spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderBottomWidth: Border.width,
  },
  body: { flex: 1, gap: Spacing.sm - 2 },
  length: { minWidth: Size.touch - Spacing.sm, textAlign: 'right', fontWeight: '700' },
});
