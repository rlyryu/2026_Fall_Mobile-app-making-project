import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { Border, Size, Spacing } from '@/constants/theme';

interface Props {
  title: string;
  /** Trailing control (e.g. ‹ › month buttons or a segmented text switch). */
  right?: ReactNode;
}

/** Small muted section title on a hairline, used by the habit detail screen. */
export function SectionHeader({ title, right }: Props) {
  const theme = useTheme();
  return (
    <View style={[styles.row, { borderBottomColor: theme.colors.outlineVariant }]}>
      <Text variant="labelMedium" accessibilityRole="header" style={{ color: theme.colors.onSurfaceVariant }}>
        {title}
      </Text>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: Size.touch,
    marginHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: Border.width,
  },
});
