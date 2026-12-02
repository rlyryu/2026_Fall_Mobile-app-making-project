import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { Opacity, Size, Spacing } from '@/constants/theme';

interface Props {
  title: string;
  hint?: string;
  icon?: ComponentProps<typeof MaterialCommunityIcons>['name'];
  /** A button under the text (e.g. add the first item). */
  action?: ReactNode;
}

export function EmptyState({ title, hint, icon = 'checkbox-blank-circle-outline', action }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.container}>
      <MaterialCommunityIcons
        name={icon}
        size={Size.emptyStateIcon}
        color={theme.colors.outline}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <Text variant="titleMedium" style={styles.text}>
        {title}
      </Text>
      {hint ? (
        <Text
          variant="bodyMedium"
          style={[styles.text, { color: theme.colors.onSurfaceVariant, opacity: Opacity.secondaryText }]}>
          {hint}
        </Text>
      ) : null}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    padding: Spacing.xl,
  },
  text: { textAlign: 'center' },
});
