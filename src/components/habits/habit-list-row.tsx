import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { Text, TouchableRipple, useTheme } from 'react-native-paper';

import { Border, Opacity, Size, Spacing, Type } from '@/constants/theme';
import type { Habit } from '@/lib/types';

interface Props {
  habit: Habit;
  /** The habit's category emoji, shown before the name (the only category cue in the list). */
  emoji?: string | null;
  onPress?: () => void;
  /** Extra line under the name (e.g. archived date). */
  note?: string;
  /** Trailing display inside the row (e.g. the month rate). */
  right?: ReactNode;
  /** Trailing buttons beside the row (e.g. restore/delete in the archive), outside `onPress`. */
  actions?: ReactNode;
  /** Extra row style (e.g. a fixed height). */
  style?: StyleProp<ViewStyle>;
}

/** One habit in the Habits list: emoji + name. No subtitle; details live in the habit detail screen. */
export function HabitListRow({ habit, emoji, onPress, note, right, actions, style }: Props) {
  const theme = useTheme();
  const secondary = { color: theme.colors.onSurfaceVariant, opacity: Opacity.secondaryText };

  const content = (
    <View style={styles.content}>
      <View style={styles.body}>
        <View style={styles.nameLine}>
          {emoji ? (
            <Text style={styles.emoji} accessibilityElementsHidden importantForAccessibility="no">
              {emoji}
            </Text>
          ) : null}
          <Text variant="bodyLarge" numberOfLines={1} style={styles.name}>
            {habit.name}
          </Text>
        </View>
        {note ? (
          <Text variant="bodySmall" style={secondary}>
            {note}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );

  const rowStyle = [styles.row, { borderBottomColor: theme.colors.outlineVariant }, style];
  if (actions) {
    return (
      <View style={[rowStyle, styles.withActions]}>
        {onPress ? (
          <TouchableRipple onPress={onPress} accessibilityRole="button" style={styles.main}>
            {content}
          </TouchableRipple>
        ) : (
          <View style={styles.main}>{content}</View>
        )}
        {actions}
      </View>
    );
  }
  return onPress ? (
    <TouchableRipple onPress={onPress} accessibilityRole="button" style={rowStyle}>
      {content}
    </TouchableRipple>
  ) : (
    <View style={rowStyle}>{content}</View>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    minHeight: Size.touch,
    justifyContent: 'center',
    borderBottomWidth: Border.width,
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  body: { flex: 1, gap: Spacing.hair },
  withActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  main: { flex: 1 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  name: { flexShrink: 1 },
  emoji: { fontSize: Type.name.size, lineHeight: Type.name.line },
});
