import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { DayStateMark } from '@/components/common/day-state-mark';
import { openHabit } from '@/components/common/open-habit';
import { Size, Spacing, Weight } from '@/constants/theme';
import { useSettings } from '@/hooks/use-settings';
import type { CalendarDay } from '@/lib/calendar';
import { compareISODate, parseISODate } from '@/lib/date';
import { getDayState, type LogsByHabit } from '@/lib/stats';
import type { Habit, ISODate, WeekStart } from '@/lib/types';
import { orderedWeekdays } from '@/lib/week';

interface Props {
  week: CalendarDay[];
  habits: Habit[];
  logs: LogsByHabit;
  today: ISODate;
  weekStart: WeekStart;
  /** Header "Week 2" with the week's rate at the right (monthly and weekly report). */
  weekNumber?: number;
  pct?: number | null;
}

/**
 * One week of the report: a header, the weekday over date for each
 * column, then one row per habit. No rules or aggregates: just the day marks. A habit name
 * opens its detail; the day cells are view-only. Days with `inMonth: false` are left blank.
 */
export function WeekBlock({ week, habits, logs, today, weekStart, weekNumber, pct }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { dateLocale } = useSettings();

  const fmt = (date: ISODate) => format(parseISODate(date), t('dateFormat.short'), { locale: dateLocale });
  const weekdays = orderedWeekdays(weekStart);

  return (
    <View style={styles.block}>
      {weekNumber !== undefined ? (
        <View style={styles.header}>
          <Text variant="labelMedium">{t('report.weekN', { n: weekNumber })}</Text>
          <Text variant="labelMedium" style={styles.bold}>
            {pct === null || pct === undefined ? t('report.rateNone') : t('report.rate', { pct })}
          </Text>
        </View>
      ) : null}

      {/* Weekday over date */}
      <View style={styles.row}>
        <View style={styles.nameCell} />
        {week.map((d, i) => {
          if (!d.inMonth) return <View key={d.date} style={styles.dayHeader} />;
          const future = compareISODate(d.date, today) > 0;
          const isToday = d.date === today;
          return (
            <View
              key={d.date}
              accessible
              accessibilityLabel={fmt(d.date)}
              style={[styles.dayHeader, isToday && { backgroundColor: theme.colors.surfaceVariant }]}>
              <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                {t(`weekday.${weekdays[i]}`)}
              </Text>
              <Text
                variant="labelMedium"
                style={[isToday && styles.bold, future && { color: theme.colors.onSurfaceDisabled }]}>
                {Number(d.date.slice(8))}
              </Text>
            </View>
          );
        })}
      </View>

      {/* One row per habit */}
      {habits.map((h) => (
        <View key={h.id} style={styles.row}>
          <Pressable
            onPress={() => openHabit(h.id)}
            accessibilityRole="button"
            accessibilityLabel={t('habits.openDetail', { name: h.name })}
            style={[styles.nameCell, styles.nameButton]}>
            <Text variant="labelMedium" numberOfLines={1}>
              {h.name}
            </Text>
          </Pressable>
          {week.map((d) => {
            if (!d.inMonth) return <View key={d.date} style={styles.cell} />;
            const state = getDayState(h, d.date, logs[h.id] ?? {}, today, weekStart);
            return (
              <View
                key={d.date}
                accessible
                accessibilityLabel={t('report.cell', {
                  date: fmt(d.date),
                  name: h.name,
                  state: t(`dayState.${state}`),
                })}
                style={styles.cell}>
                <DayStateMark state={state} />
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { paddingHorizontal: Spacing.md, gap: Size.monthCellGap },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingBottom: Spacing.xs },
  // Square cells sit close together (gap); the habit-name column takes the remaining width.
  row: { flexDirection: 'row', alignItems: 'center', gap: Size.monthCellGap },
  nameCell: { flex: 1, minWidth: Size.monthNameColumn },
  nameButton: { height: Size.monthCell, justifyContent: 'center' },
  cell: { width: Size.monthCell, height: Size.monthCell, alignItems: 'center', justifyContent: 'center' },
  dayHeader: { width: Size.monthCell, alignItems: 'center' },
  bold: { fontWeight: Weight.bold },
});
