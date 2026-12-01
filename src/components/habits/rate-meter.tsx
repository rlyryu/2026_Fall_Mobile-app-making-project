import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { ProgressBar } from '@/components/common/progress-bar';
import { Size, Spacing } from '@/constants/theme';

interface Props {
  /** Rounded percentage, or null when nothing was scheduled (shown as `emptyLabel`). */
  pct: number | null;
  emptyLabel: string;
  /** Spoken label for the whole meter. */
  accessibilityLabel: string;
}

/** This month's achievement in the Habits list: percentage over a thin bar. */
export function RateMeter({ pct, emptyLabel, accessibilityLabel }: Props) {
  const theme = useTheme();
  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={styles.wrap}>
      <Text variant="labelSmall" style={[styles.pct, { color: theme.colors.onSurfaceVariant }]}>
        {pct === null ? emptyLabel : `${pct}%`}
      </Text>
      <ProgressBar ratio={(pct ?? 0) / 100} color={theme.colors.onSurface} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: Size.rateBarWidth, gap: Spacing.xs },
  pct: { textAlign: 'right' },
});
