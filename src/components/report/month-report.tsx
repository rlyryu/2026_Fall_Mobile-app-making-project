import { format } from 'date-fns';
import { type ReactNode, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useTheme } from 'react-native-paper';

import { EmptyState } from '@/components/common/empty-state';
import { Border, Size, Spacing } from '@/constants/theme';
import { useReportData } from '@/hooks/use-report-data';
import { useSettings } from '@/hooks/use-settings';
import { buildMonthWeeks, getReportRate } from '@/lib/calendar';
import { addMonths, getMonthRange, type ISOMonth, parseISODate } from '@/lib/date';
import type { ISODate } from '@/lib/types';

import { ReportHeader } from './report-header';
import { WeekBlock } from './week-block';

interface Props {
  month: ISOMonth;
  currentMonth: ISOMonth;
  today: ISODate;
  onChangeMonth: (month: ISOMonth) => void;
  /** Trailing control beside the headline rate (share). */
  action?: ReactNode;
}

/** Monthly report: the month as stacked week blocks. */
export function MonthReport({ month, currentMonth, today, onChangeMonth, action }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { settings, dateLocale } = useSettings();
  const { weekStart } = settings;
  const { start, end } = getMonthRange(month);
  const data = useReportData(start, end);

  const view = useMemo(
    () =>
      data && {
        weeks: buildMonthWeeks(month, weekStart),
        rate: getReportRate(data.habits, data.logs, start, end, today, weekStart),
      },
    [data, month, start, end, today, weekStart],
  );

  return (
    <View style={styles.screen}>
      <ReportHeader
        label={format(parseISODate(start), t('dateFormat.month'), { locale: dateLocale })}
        prevLabel={t('report.prevMonth')}
        nextLabel={t('report.nextMonth')}
        canGoNext={month < currentMonth}
        onPrev={() => onChangeMonth(addMonths(month, -1))}
        onNext={() => onChangeMonth(addMonths(month, 1))}
        rate={view?.rate}
        action={action}
      />

      {data === undefined || view === undefined ? (
        <View style={styles.center}>
          <ActivityIndicator accessibilityLabel={t('common.loading')} />
        </View>
      ) : data.habits.length === 0 ? (
        <EmptyState title={t('report.emptyMonth')} icon="calendar-month-outline" />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {view.weeks.map((week, i) => {
            const days = week.filter((d) => d.inMonth);
            const weekRate = getReportRate(
              data.habits,
              data.logs,
              days[0].date,
              days[days.length - 1].date,
              today,
              weekStart,
            );
            return (
              <View key={week[0].date} style={styles.week}>
                {/* A line between weeks (none above the first). */}
                {i > 0 ? <View style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} /> : null}
                <WeekBlock
                  week={week}
                  habits={data.habits}
                  logs={data.logs}
                  today={today}
                  weekStart={weekStart}
                  weekNumber={i + 1}
                  pct={weekRate.pct}
                />
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { gap: Size.weekBlockGap, paddingBottom: Spacing.md },
  week: { gap: Size.weekBlockGap },
  divider: { height: Border.width, marginHorizontal: Spacing.md },
});
