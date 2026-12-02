import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { openHabit } from '@/components/common/open-habit';
import { ProgressBar } from '@/components/common/progress-bar';
import { Border, Spacing, Weight } from '@/constants/theme';
import type { WeeklyGoal } from '@/lib/calendar';
import type { Habit } from '@/lib/types';

const RESULT_KEY = {
  done: 'report.goalDone',
  missed: 'report.goalMissed',
  pending: 'report.goalPending',
} as const;

type Result = keyof typeof RESULT_KEY;

/** Achieved = solid, in progress = outlined, missed = dashed (shape, not color). */
function ResultBadge({ result, label }: { result: Result; label: string }) {
  const theme = useTheme();
  const ink = theme.colors.onSurface;
  return (
    <View
      style={[
        styles.badge,
        { borderColor: ink },
        result === 'done' && { backgroundColor: ink },
        result === 'missed' && styles.dashed,
      ]}>
      <Text variant="labelMedium" style={result === 'done' ? [styles.bold, { color: theme.colors.background }] : null}>
        {label}
      </Text>
    </View>
  );
}

/** Home: progress of each habit with a weekly goal in the shown week. */
export function WeeklyGoals({ goals }: { goals: WeeklyGoal<Habit>[] }) {
  const { t } = useTranslation();
  const theme = useTheme();
  if (goals.length === 0) return null;

  return (
    <View style={styles.section}>
      <Text variant="labelLarge" style={{ color: theme.colors.onSurfaceVariant }} accessibilityRole="header">
        {t('report.weeklyGoals')}
      </Text>
      {goals.map(({ habit, completedDays, target, ratio, result }) => {
        const progress = t('report.goalProgress', { done: completedDays, target });
        const resultText = t(RESULT_KEY[result]);
        return (
          <Pressable
            key={habit.id}
            style={styles.goal}
            onPress={() => openHabit(habit.id)}
            accessibilityRole="button"
            accessibilityLabel={t('report.goalA11y', {
              name: habit.name,
              done: completedDays,
              target,
              result: resultText,
            })}>
            <View style={styles.goalText}>
              <Text variant="bodyLarge" numberOfLines={1} style={styles.name}>
                {habit.name}
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {progress}
              </Text>
              <ResultBadge result={result} label={resultText} />
            </View>
            <ProgressBar ratio={ratio} color={theme.colors.onSurface} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingHorizontal: Spacing.md, paddingTop: Spacing.lg, gap: Spacing.sm },
  goal: { gap: Spacing.sm, paddingVertical: Spacing.sm },
  goalText: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  name: { flex: 1 },
  badge: { borderWidth: Border.width, paddingHorizontal: Spacing.tight, paddingVertical: Spacing.hair },
  dashed: { borderStyle: 'dashed' },
  bold: { fontWeight: Weight.bold },
});
