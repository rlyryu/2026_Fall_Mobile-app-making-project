import { StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

import { Size, Spacing } from '@/constants/theme';

interface Props {
  count: number;
  /** Spoken form, e.g. "12-day streak": the visible text is only the flame and the number. */
  label: string;
}

/** Compact current streak: flame + number. A vector icon, not the emoji. */
export function StreakCount({ count, label }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.row} accessible accessibilityLabel={label}>
      <Icon source="fire" size={Size.streakIcon} color={theme.colors.onSurfaceVariant} />
      <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
        {count}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.hair },
});
