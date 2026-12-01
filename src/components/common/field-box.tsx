import { Pressable, StyleSheet } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

import { Border, Size, Spacing } from '@/constants/theme';

interface Props {
  label: string;
  /** Right-hand icon (MaterialCommunityIcons name), e.g. "chevron-down". */
  icon: string;
  onPress: () => void;
  accessibilityLabel?: string;
}

/** Input-looking pressable: 1px outline, text left, icon right (date and category pickers). */
export function FieldBox({ label, icon, onPress, accessibilityLabel }: Props) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={[styles.box, { borderColor: theme.colors.outline }]}>
      <Text variant="bodyLarge" numberOfLines={1} style={styles.label}>
        {label}
      </Text>
      <Icon source={icon} size={Size.checkMark - Spacing.xs} color={theme.colors.onSurface} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: Size.touch - Spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md - Spacing.xs,
    borderWidth: Border.width,
  },
  label: { flex: 1 },
});
