import { StyleSheet, View } from 'react-native';
import { Text, TouchableRipple, useTheme } from 'react-native-paper';

import { AppIcon } from '@/components/common/app-icon';
import { Size, Spacing } from '@/constants/theme';

/** Last row of the Home list: add a habit without going to the Habits tab. */
export function AddHabitRow({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <TouchableRipple onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.row}>
      <View style={styles.content}>
        <AppIcon name="add-habit" size={Size.checkMark} color={theme.colors.onSurfaceVariant} />
        <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant }}>
          {label}
        </Text>
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: Spacing.md, minHeight: Size.touch + Spacing.sm, justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});
