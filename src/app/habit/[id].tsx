import { format } from 'date-fns';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';

import { EmptyState } from '@/components/common/empty-state';
import { CalendarGrid } from '@/components/habit-detail/calendar-grid';
import { type BarDatum, MonthBarChart } from '@/components/habit-detail/month-bar-chart';
import { PeriodSwitch } from '@/components/habit-detail/period-switch';
import { SectionHeader } from '@/components/habit-detail/section-header';
import { type StatTile, StatTiles } from '@/components/habit-detail/stat-tiles';
import { type StreakItem, StreakList } from '@/components/habit-detail/streak-list';
import { formatHabitSummary } from '@/components/habits/habit-summary';
import { Size, Spacing } from '@/constants/theme';
import { useHabitDetail } from '@/hooks/use-habit-detail';
import { useLogicalToday } from '@/hooks/use-logical-today';
import { useSettings } from '@/hooks/use-settings';
import { buildMonthWeeks } from '@/lib/calendar';
import { addMonths, getMonthOf, getMonthRange, type ISOMonth, parseISODate } from '@/lib/date';
import { type DayState, getDayState, getMonthHistory, getRate, getStreaks } from '@/lib/stats';
import type { ISODate } from '@/lib/types';
import { orderedWeekdays } from '@/lib/week';

type ChartPeriod = 'week' | 'month' | 'year';

/**
 * Habit detail. The habit-detail components are display-only: every figure is computed here
 * from getRate / getStreaks / getMonthHistory, and calendar cells use the same getDayState
 * call as the monthly report (WeekBlock), so the two screens can never disagree.
 */
export default function HabitDetailScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { settings, dateLocale } = useSettings();
  const { weekStart } = settings;
  const today = useLogicalToday();
  const currentMonth = getMonthOf(today);

  const { id } = useLocalSearchParams<{ id: string }>();
  const habitId = Number(id);
  const data = useHabitDetail(habitId);
  const [calMonth, setCalMonth] = useState<ISOMonth>(currentMonth);

  const fmt = (date: ISODate, key: 'dateFormat.short' | 'dateFormat.month' | 'dateFormat.monthShort') =>
    format(parseISODate(date), t(key), { locale: dateLocale });

  const stats = useMemo(() => {
    if (!data) return undefined;
    const { habit, values } = data;
    const { start, end } = getMonthRange(currentMonth);
    return {
      monthRate: getRate(habit, values, start, end, today, weekStart),
      streaks: getStreaks(habit, values, today, weekStart),
      history: getMonthHistory(habit, values, currentMonth, today, weekStart, 6),
    };
  }, [data, currentMonth, today, weekStart]);

  const header = (
    <Stack.Screen
      options={{
        title: t('habitDetail.title'),
        headerRight: data
          ? () => (
              <IconButton
                icon="pencil-outline"
                accessibilityLabel={t('habitDetail.edit')}
                onPress={() => router.push(`/habit/${habitId}/edit`)}
              />
            )
          : undefined,
      }}
    />
  );

  if (data === undefined || stats === undefined) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
        {header}
        <ActivityIndicator accessibilityLabel={t('common.loading')} />
      </View>
    );
  }
  if (data === null) {
    return (
      <>
        {header}
        <EmptyState title={t('habitForm.notFound')} icon="alert-circle-outline" />
      </>
    );
  }

  const { habit, category, values } = data;
  const weekly = habit.recurrenceType === 'weekly_count';
  const { monthRate, streaks, history } = stats;
  const pctText = (pct: number | null) => (pct === null ? t('report.rateNone') : `${pct}%`);
  const unitKey = weekly ? 'habitDetail.unitWeeks' : 'habitDetail.unitDays';
  const lengthKey = weekly ? 'habitDetail.streakWeeks' : 'habitDetail.streakDays';

  const tiles: StatTile[] = [
    {
      label: t('habitDetail.thisMonth'),
      value: monthRate.pct === null ? t('report.rateNone') : String(monthRate.pct),
      unit: monthRate.pct === null ? undefined : t('habitDetail.unitPct'),
    },
    { label: t('habitDetail.currentStreak'), value: String(streaks.current), unit: t(unitKey, { count: streaks.current }) },
    { label: t('habitDetail.bestStreak'), value: String(streaks.best), unit: t(unitKey, { count: streaks.best }) },
  ];

  const bars: BarDatum[] = history.map((m) => {
    const label = fmt(getMonthRange(m.month).start, 'dateFormat.monthShort');
    const pct = pctText(m.pct);
    return {
      label,
      value: m.pct ?? 0,
      inProgress: m.inProgress,
      accessibilityLabel: t(m.inProgress ? 'habitDetail.barA11yInProgress' : 'habitDetail.barA11y', {
        month: label,
        pct,
      }),
    };
  });

  const streakItems: StreakItem[] = streaks.top3.map((run) => ({
    key: run.start,
    rangeLabel: t('report.weekRange', { start: fmt(run.start, 'dateFormat.short'), end: fmt(run.end, 'dateFormat.short') }),
    lengthLabel: t(lengthKey, { count: run.length }),
    ratio: streaks.best > 0 ? run.length / streaks.best : 0,
  }));

  // Calendar: from the habit's first month up to the current month.
  const firstMonth = getMonthOf(habit.startDate) < currentMonth ? getMonthOf(habit.startDate) : currentMonth;
  // Same call as WeekBlock in the monthly report.
  const stateFor = (date: ISODate) => getDayState(habit, date, values, today, weekStart);
  const labelFor = (date: ISODate, state: DayState) =>
    t('report.cell', { date: fmt(date, 'dateFormat.short'), name: habit.name, state: t(`dayState.${state}`) });

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}>
      {header}

      {/* Name, category, recurrence, this month's rate */}
      <View style={styles.intro}>
        <Text variant="headlineSmall" accessibilityRole="header">
          {habit.name}
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {[category?.name ?? t('habits.uncategorized'), formatHabitSummary(habit, t, weekStart)].join(' · ')}
        </Text>
        <Text variant="bodyMedium">
          {t('habitDetail.monthRate', { pct: pctText(monthRate.pct) })}
          {monthRate.scheduled > 0
            ? ` · ${t(weekly ? 'report.rateWeeks' : 'report.rateDays', { done: monthRate.done, scheduled: monthRate.scheduled })}`
            : ''}
        </Text>
        {habit.archivedAt ? (
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {t('habitDetail.archivedOn', { date: fmt(habit.archivedAt, 'dateFormat.short') })}
          </Text>
        ) : null}
      </View>

      <StatTiles tiles={tiles} />

      <View style={styles.section}>
        <SectionHeader
          title={t('habitDetail.chart')}
          right={
            <PeriodSwitch<ChartPeriod>
              value="month"
              onChange={() => {}}
              options={[
                {
                  value: 'week',
                  label: t('habitDetail.periodWeek'),
                  accessibilityLabel: t('habitDetail.periodSoon', { period: t('habitDetail.periodWeek') }),
                  disabled: true,
                },
                { value: 'month', label: t('habitDetail.periodMonth'), accessibilityLabel: t('habitDetail.chart') },
                {
                  value: 'year',
                  label: t('habitDetail.periodYear'),
                  accessibilityLabel: t('habitDetail.periodSoon', { period: t('habitDetail.periodYear') }),
                  disabled: true,
                },
              ]}
            />
          }
        />
        <MonthBarChart bars={bars} max={100} />
      </View>

      <View style={styles.section}>
        <SectionHeader
          title={t('habitDetail.calendar')}
          right={
            <View style={styles.monthNav}>
              <IconButton
                icon="chevron-left"
                size={Size.tabIcon * 0.75}
                disabled={calMonth <= firstMonth}
                onPress={() => setCalMonth((m) => addMonths(m, -1))}
                accessibilityLabel={t('report.prevMonth')}
              />
              <Text variant="labelLarge">{fmt(getMonthRange(calMonth).start, 'dateFormat.month')}</Text>
              <IconButton
                icon="chevron-right"
                size={Size.tabIcon * 0.75}
                disabled={calMonth >= currentMonth}
                onPress={() => setCalMonth((m) => addMonths(m, 1))}
                accessibilityLabel={t('report.nextMonth')}
              />
            </View>
          }
        />
        <CalendarGrid
          weeks={buildMonthWeeks(calMonth, weekStart)}
          weekdayLabels={orderedWeekdays(weekStart).map((d) => t(`weekday.${d}`))}
          today={today}
          stateFor={stateFor}
          labelFor={labelFor}
        />
      </View>

      <View style={styles.section}>
        <SectionHeader title={t('habitDetail.streaks')} />
        {streakItems.length > 0 ? (
          <StreakList items={streakItems} />
        ) : (
          <Text variant="bodyMedium" style={[styles.empty, { color: theme.colors.onSurfaceVariant }]}>
            {t('habitDetail.noStreaks')}
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingBottom: Spacing.xl },
  intro: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.lg, gap: Spacing.xs },
  section: { marginTop: Spacing.lg },
  monthNav: { flexDirection: 'row', alignItems: 'center' },
  empty: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.md },
});
