/**
 * Home's view of the shown day's week: the calendar above the checklist and the weekly goals
 * below it, each set apart by a divider line.
 */
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from 'react-native-paper';

import { WeekBlock } from '@/components/report/week-block';
import { WeeklyGoals } from '@/components/report/weekly-goals';
import { Border, Spacing } from '@/constants/theme';
import { useReportData } from '@/hooks/use-report-data';
import { useSettings } from '@/hooks/use-settings';
import { buildWeekDays, getWeeklyGoals, getWeekNumberInMonth } from '@/lib/calendar';
import type { ISODate } from '@/lib/types';
import { getWeekRange } from '@/lib/week';

/** The week containing `date`. `undefined` while loading or when it has no habits. */
export function useWeekOverview(date: ISODate, today: ISODate) {
  const { weekStart } = useSettings().settings;
  const { start, end } = getWeekRange(date, weekStart);
  const data = useReportData(start, end);

  return useMemo(() => {
    if (!data || data.habits.length === 0) return undefined;
    return {
      habits: data.habits,
      logs: data.logs,
      weekStart,
      days: buildWeekDays(start, weekStart),
      weekNumber: getWeekNumberInMonth(start, weekStart),
      goals: getWeeklyGoals(data.habits, data.logs, start, today, weekStart),
    };
  }, [data, start, today, weekStart]);
}

export type WeekOverviewData = NonNullable<ReturnType<typeof useWeekOverview>>;

interface CalendarProps {
  week: WeekOverviewData;
  /** The day shown in the checklist. */
  date: ISODate;
  today: ISODate;
  onSelectDate: (date: ISODate) => void;
}

/** Top of Home: the week's calendar (tap a day to pick it), with a line under it. */
export function WeekCalendarSection({ week, date, today, onSelectDate }: CalendarProps) {
  const theme = useTheme();
  return (
    <View style={[styles.calendar, { borderBottomColor: theme.colors.outlineVariant }]}>
      <WeekBlock
        week={week.days}
        habits={week.habits}
        logs={week.logs}
        today={today}
        weekStart={week.weekStart}
        weekNumber={week.weekNumber}
        selected={date}
        onSelectDate={onSelectDate}
      />
    </View>
  );
}

/** Below the checklist: the weekly goals, with a line above them. Nothing when there are none. */
export function WeeklyGoalsSection({ week }: { week: WeekOverviewData }) {
  const theme = useTheme();
  if (week.goals.length === 0) return null;
  return (
    <View style={[styles.goals, { borderTopColor: theme.colors.outlineVariant }]}>
      <WeeklyGoals goals={week.goals} />
    </View>
  );
}

const styles = StyleSheet.create({
  calendar: { borderBottomWidth: Border.width, paddingVertical: Spacing.md },
  goals: { borderTopWidth: Border.width, paddingBottom: Spacing.md },
});
