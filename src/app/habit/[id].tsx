import { format } from 'date-fns';
import { router, useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBar, AppBarButton, BackButton } from '@/components/common/app-bar';
import { useDialogs } from '@/components/common/dialogs';
import { EmptyState } from '@/components/common/empty-state';
import { CalendarGrid } from '@/components/habit-detail/calendar-grid';
import { type BarDatum, MonthBarChart } from '@/components/habit-detail/month-bar-chart';
import { PeriodSwitch } from '@/components/habit-detail/period-switch';
import { PhotoViewer } from '@/components/habit-detail/photo-viewer';
import { SectionHeader } from '@/components/habit-detail/section-header';
import { type StatTile, StatTiles } from '@/components/habit-detail/stat-tiles';
import { type StreakItem, StreakList } from '@/components/habit-detail/streak-list';
import { Size, Spacing } from '@/constants/theme';
import { shareViewAsPng } from '@/export/share-image';
import { useHabitDetail } from '@/hooks/use-habit-detail';
import { useLogicalToday } from '@/hooks/use-logical-today';
import { useSettings } from '@/hooks/use-settings';
import { buildMonthWeeks } from '@/lib/calendar';
import { addMonths, getMonthOf, getMonthRange, type ISOMonth, parseISODate } from '@/lib/date';
import {
  type DayState,
  getDayState,
  getPeriodHistory,
  getRate,
  getStreakRuns,
  getStreaks,
  type HistoryPeriod,
} from '@/lib/stats';
import type { ISODate } from '@/lib/types';
import { orderedWeekdays } from '@/lib/week';
import { photoUri } from '@/photos/store';

/**
 * Habit detail. The habit-detail components are display-only: every figure is computed here
 * from getRate / getStreaks / getMonthHistory, and calendar cells use the same getDayState
 * call as the monthly report (WeekBlock), so the two screens can never disagree.
 */
export default function HabitDetailScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { settings, dateLocale } = useSettings();
  const { weekStart } = settings;
  const today = useLogicalToday();
  const currentMonth = getMonthOf(today);

  const { id } = useLocalSearchParams<{ id: string }>();
  const habitId = Number(id);
  const data = useHabitDetail(habitId);
  const [calMonth, setCalMonth] = useState<ISOMonth>(currentMonth);
  const [period, setPeriod] = useState<HistoryPeriod>('month');
  // Streak list order. Longest first by default; the toggle shows the order it will switch to.
  const [longestFirst, setLongestFirst] = useState(true);
  // Calendar: the plain marks, or the proof photos on done days.
  const [showPhotos, setShowPhotos] = useState(false);
  // The day whose photo is shown large.
  const [viewing, setViewing] = useState<ISODate | null>(null);
  // Exporting as an image: the part of the screen that is captured, and whether it is being
  // captured (the buttons are hidden meanwhile, so they don't end up in the picture).
  const shot = useRef<ComponentRef<typeof View>>(null);
  const [capturing, setCapturing] = useState(false);
  const dialogs = useDialogs();

  const fmt = (date: ISODate, key: 'dateFormat.short' | 'dateFormat.month' | 'dateFormat.monthShort' | 'dateFormat.monthYearShort') =>
    format(parseISODate(date), t(key), { locale: dateLocale });

  const stats = useMemo(() => {
    if (!data) return undefined;
    const { habit, values } = data;
    const { start, end } = getMonthRange(currentMonth);
    return {
      monthRate: getRate(habit, values, start, end, today, weekStart),
      streaks: getStreaks(habit, values, today, weekStart),
      runs: getStreakRuns(habit, values, today, weekStart),
      history: getPeriodHistory(habit, values, period, today, weekStart, 6),
    };
  }, [data, currentMonth, period, today, weekStart]);

  // No header bar: just back and edit, scrolling away with the content (see the design).
  const exportImage = async () => {
    setCapturing(true);
    try {
      // Let the screen redraw without the buttons before capturing it.
      await new Promise((resolve) => setTimeout(resolve, 150));
      const result = await shareViewAsPng(shot, `habit-${habitId}-${today}`, t('habitDetail.exportTitle'));
      if (result === 'unavailable') dialogs.notify(t('settings.exportUnavailable'));
    } catch {
      dialogs.notifyError();
    } finally {
      setCapturing(false);
    }
  };

  const appBar = (
    <AppBar
      left={<BackButton />}
      right={
        data ? (
          <>
            <AppBarButton icon="export-variant" label={t('habitDetail.export')} onPress={() => void exportImage()} />
            <AppBarButton
              icon="pencil-outline"
              label={t('habitDetail.edit')}
              onPress={() => router.push(`/habit/${habitId}/edit`)}
            />
          </>
        ) : null
      }
    />
  );
  const screen = [styles.screen, { backgroundColor: theme.colors.background, paddingTop: insets.top }];

  if (data === undefined || stats === undefined) {
    return (
      <View style={screen}>
        {appBar}
        <View style={styles.center}>
          <ActivityIndicator accessibilityLabel={t('common.loading')} />
        </View>
      </View>
    );
  }
  if (data === null) {
    return (
      <View style={screen}>
        {appBar}
        <EmptyState title={t('habitForm.notFound')} icon="alert-circle-outline" />
      </View>
    );
  }

  const { habit, category, values, photos } = data;
  const { monthRate, streaks, runs, history } = stats;
  const pctText = (pct: number | null) => (pct === null ? t('report.rateNone') : `${pct}%`);

  const tiles: StatTile[] = [
    {
      label: t('habitDetail.thisMonth'),
      value: monthRate.pct === null ? t('report.rateNone') : String(monthRate.pct),
      unit: monthRate.pct === null ? undefined : t('habitDetail.unitPct'),
    },
    { label: t('habitDetail.currentStreak'), value: String(streaks.current), unit: t('habitDetail.unitDays', { count: streaks.current }) },
    { label: t('habitDetail.bestStreak'), value: String(streaks.best), unit: t('habitDetail.unitDays', { count: streaks.best }) },
  ];

  const bars: BarDatum[] = history.map((m) => {
    const label =
      period === 'year'
        ? m.start.slice(0, 4)
        : fmt(m.start, period === 'week' ? 'dateFormat.short' : 'dateFormat.monthShort');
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

  // Every streak (not just the top 3). The run that is still going is the latest one, and only
  // when the current streak is its whole length.
  const latestEnd = runs.reduce((acc, r) => (r.end > acc ? r.end : acc), '');
  const ordered = longestFirst ? runs : [...runs].reverse();
  const streakItems: StreakItem[] = ordered.map((run) => {
    const ongoing = streaks.current > 0 && run.end === latestEnd && run.length === streaks.current;
    const range = t('report.weekRange', { start: fmt(run.start, 'dateFormat.short'), end: fmt(run.end, 'dateFormat.short') });
    return {
      key: run.start,
      rangeLabel: ongoing ? `${range} · ${t('habitDetail.ongoing')}` : range,
      lengthLabel: t('habitDetail.streakDays', { count: run.length }),
      ratio: streaks.best > 0 ? run.length / streaks.best : 0,
    };
  });

  // Same call as WeekBlock in the monthly report.
  const stateFor = (date: ISODate) => getDayState(habit, date, values, today, weekStart);
  const labelFor = (date: ISODate, state: DayState) => {
    const label = t('report.cell', { date: fmt(date, 'dateFormat.short'), name: habit.name, state: t(`dayState.${state}`) });
    return showPhotos && state === 'done' && photos[date] ? `${label}, ${t('photo.title')}` : label;
  };
  const photoFor = (date: ISODate) => (photos[date] ? photoUri(photos[date]) : undefined);

  return (
    <View style={screen}>
    <ScrollView contentContainerStyle={styles.content}>
      {appBar}

      {/* Everything below the app bar is what the exported picture shows. */}
      <View ref={shot} collapsable={false} style={{ backgroundColor: theme.colors.background }}>
      {/* Category above the name (no subtitle) */}
      <View style={styles.intro}>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {category?.name ?? t('habits.uncategorized')}
        </Text>
        <Text variant="headlineSmall" accessibilityRole="header">
          {habit.name}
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
            <PeriodSwitch<HistoryPeriod>
              value={period}
              onChange={setPeriod}
              options={[
                { value: 'week', label: t('habitDetail.periodWeek'), accessibilityLabel: t('habitDetail.periodWeek') },
                { value: 'month', label: t('habitDetail.periodMonth'), accessibilityLabel: t('habitDetail.periodMonth') },
                { value: 'year', label: t('habitDetail.periodYear'), accessibilityLabel: t('habitDetail.periodYear') },
              ]}
            />
          }
        />
        <MonthBarChart bars={bars} max={100} />
      </View>

      <View style={styles.section}>
        <SectionHeader
          title={fmt(getMonthRange(calMonth).start, 'dateFormat.monthYearShort')}
          right={
            capturing ? undefined : (
            <View style={styles.monthNav}>
              <IconButton
                icon={showPhotos ? 'image' : 'image-outline'}
                size={Size.tabIcon * 0.75}
                style={styles.navButton}
                // Selected = inverted square, like the app's segmented controls.
                containerColor={showPhotos ? theme.colors.onSurface : undefined}
                iconColor={showPhotos ? theme.colors.background : undefined}
                onPress={() => setShowPhotos((v) => !v)}
                accessibilityState={{ selected: showPhotos }}
                accessibilityLabel={t(showPhotos ? 'habitDetail.hidePhotos' : 'habitDetail.showPhotos')}
              />
              <IconButton
                icon="chevron-left"
                size={Size.tabIcon * 0.75}
                style={styles.navButton}
                onPress={() => setCalMonth((m) => addMonths(m, -1))}
                accessibilityLabel={t('report.prevMonth')}
              />
              <IconButton
                icon="chevron-right"
                size={Size.tabIcon * 0.75}
                style={styles.navButton}
                disabled={calMonth >= currentMonth}
                onPress={() => setCalMonth((m) => addMonths(m, 1))}
                accessibilityLabel={t('report.nextMonth')}
              />
            </View>
            )
          }
        />
        <CalendarGrid
          weeks={buildMonthWeeks(calMonth, weekStart)}
          weekdayLabels={orderedWeekdays(weekStart).map((d) => t(`weekday.${d}`))}
          today={today}
          stateFor={stateFor}
          labelFor={labelFor}
          photoFor={showPhotos ? photoFor : undefined}
          onOpenPhoto={setViewing}
        />
      </View>

      <View style={styles.section}>
        <SectionHeader
          title={t('habitDetail.streaks')}
          right={
            // The arrow shows the order the next tap switches to. A vector icon: arrow
            // characters render as color emoji on some phones.
            capturing ? undefined : (
            <IconButton
              icon={longestFirst ? 'arrow-up' : 'arrow-down'}
              size={Size.tabIcon * 0.75}
              style={styles.navButton}
              onPress={() => setLongestFirst((v) => !v)}
              accessibilityLabel={t(longestFirst ? 'habitDetail.sortAsc' : 'habitDetail.sortDesc')}
            />
            )
          }
        />
        {streakItems.length > 0 ? (
          <StreakList items={streakItems} />
        ) : (
          <Text variant="bodyMedium" style={[styles.empty, { color: theme.colors.onSurfaceVariant }]}>
            {t('habitDetail.noStreaks')}
          </Text>
        )}
      </View>
      </View>
    </ScrollView>
      {viewing && photos[viewing] ? (
        <PhotoViewer
          title={fmt(viewing, 'dateFormat.short')}
          uri={photoUri(photos[viewing])}
          accessibilityLabel={t('photo.current', { name: habit.name })}
          onDismiss={() => setViewing(null)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingBottom: Spacing.xl },
  intro: { paddingHorizontal: Spacing.md, paddingBottom: Spacing.sm + Spacing.xs, gap: Spacing.hair },
  section: { marginTop: Spacing.lg },
  monthNav: { flexDirection: 'row', alignItems: 'center' },
  navButton: { margin: 0, width: Size.sectionButton, height: Size.sectionButton },
  empty: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.md },
});
