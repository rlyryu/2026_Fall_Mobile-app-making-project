import { router, useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { appIcon } from '@/components/common/app-icon';
import { EmptyState } from '@/components/common/empty-state';
import { useDialogs } from '@/components/common/dialogs';
import { openHabit } from '@/components/common/open-habit';
import { ProgressBar } from '@/components/common/progress-bar';
import { AddHabitRow } from '@/components/today/add-habit-row';
import { DateHeader } from '@/components/today/date-header';
import { HabitRow } from '@/components/today/habit-row';
import { PhotoDialog } from '@/components/today/photo-dialog';
import { QuantityDialog } from '@/components/today/quantity-dialog';
import { useWeekOverview, WeekCalendarSection, WeeklyGoalsSection } from '@/components/today/week-overview';
import { Border, Spacing } from '@/constants/theme';
import { useHabitStats } from '@/hooks/use-habit-stats';
import { useLogActions } from '@/hooks/use-log-actions';
import { useLogicalToday } from '@/hooks/use-logical-today';
import { usePhotos } from '@/hooks/use-photo-actions';
import { useTodaySections } from '@/hooks/use-today-sections';
import { addDays } from '@/lib/date';
import { compareHabitOrder } from '@/lib/order';
import { resolveSelectedDate, type TodayItem } from '@/lib/today';
import type { ISODate } from '@/lib/types';
import { photoUri } from '@/photos/store';

/**
 * Home (main screen): the shown day's week calendar, that day's checklist and the weekly goals.
 * ‹ › or a day of the calendar picks a past day to fix its records.
 */
export default function HomeScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const today = useLogicalToday();
  const insets = useSafeAreaInsets();

  // A past day picked with ‹ ›. null = today. It is reset only when the user switches to
  // another tab: opening a habit, the camera or the gallery keeps the picked day.
  const [selected, setSelected] = useState<ISODate | null>(null);
  const date = resolveSelectedDate(selected ?? undefined, today);

  const navigation = useNavigation();
  useFocusEffect(
    useCallback(
      () => () => {
        // Blur also happens when a screen is pushed on top; the tab state tells them apart.
        const tabs = navigation.getState();
        if (tabs && tabs.routes[tabs.index].name !== 'index') setSelected(null);
      },
      [navigation],
    ),
  );

  const sections = useTodaySections(date, today);
  // One flat list in the user's own order (see the reorder screen).
  const items = useMemo(
    () => sections?.flatMap((s) => s.data).sort((a, b) => compareHabitOrder(a.habit, b.habit)),
    [sections],
  );
  const habits = useMemo(() => items?.map((i) => i.habit), [items]);
  const stats = useHabitStats(habits);
  const doneCount = items?.filter((i) => i.state === 'done').length ?? 0;
  const actions = useLogActions(date);
  const dialogs = useDialogs();
  const [editing, setEditing] = useState<TodayItem | null>(null);
  const { photos, attach, remove } = usePhotos(date);
  // The habit whose photo dialog is open.
  const [photoFor, setPhotoFor] = useState<TodayItem | null>(null);

  const week = useWeekOverview(date, today);
  const goTo = (target: ISODate) => setSelected(target === today ? null : target);
  const addHabit = () => router.push('/habit/new');

  return (
    <View style={[styles.screen, { backgroundColor: theme.colors.background, paddingTop: insets.top }]}>
      <DateHeader
        date={date}
        today={today}
        onPrev={() => goTo(addDays(date, -1))}
        onNext={() => goTo(addDays(date, 1))}
        onToday={() => goTo(today)}
      />

      {items === undefined ? (
        <View style={styles.center}>
          <ActivityIndicator accessibilityLabel={t('common.loading')} />
        </View>
      ) : (
        <>
          <FlatList
            data={items}
            keyExtractor={(item) => String(item.habit.id)}
            style={styles.list}
            renderItem={({ item }) => {
              const current = stats?.[item.habit.id]?.currentStreak ?? 0;
              return (
                <HabitRow
                  item={item}
                  streak={
                    current > 0
                      ? { count: current, label: t('today.streakDays', { count: current }) }
                      : undefined
                  }
                  hasPhoto={!!photos?.[item.habit.id]}
                  onPhoto={() => setPhotoFor(item)}
                  onOpen={() => openHabit(item.habit.id)}
                  onToggle={() => void actions.toggleCheck(item)}
                  onStep={(direction) => void actions.step(item, direction)}
                  onEditValue={() => setEditing(item)}
                />
              );
            }}
            ListEmptyComponent={
              <EmptyState
                title={t('today.empty')}
                hint={t('today.emptyHint')}
                icon="calendar-blank-outline"
                action={
                  <Button mode="outlined" icon={appIcon('add-habit')} onPress={addHabit}>
                    {t('habits.add')}
                  </Button>
                }
              />
            }
            // Week calendar, then the day's checklist, then the weekly goals.
            ListHeaderComponent={
              week ? <WeekCalendarSection week={week} date={date} today={today} onSelectDate={goTo} /> : undefined
            }
            ListFooterComponent={
              <>
                {items.length > 0 ? <AddHabitRow label={t('habits.add')} onPress={addHabit} /> : null}
                {week ? <WeeklyGoalsSection week={week} /> : null}
              </>
            }
          />
          {items.length > 0 ? (
            <View
              accessible
              accessibilityLabel={`${doneCount} / ${items.length} ${t(date === today ? 'today.doneToday' : 'today.doneThatDay')}`}
              style={[styles.summary, { borderTopColor: theme.colors.outlineVariant }]}>
              <View style={styles.summaryCount}>
                <Text variant="headlineSmall">{`${doneCount} / ${items.length}`}</Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {t(date === today ? 'today.doneToday' : 'today.doneThatDay')}
                </Text>
              </View>
              <ProgressBar ratio={items.length > 0 ? doneCount / items.length : 0} color={theme.colors.onSurface} />
            </View>
          ) : null}
        </>
      )}

      {photoFor ? (
        <PhotoDialog
          habitName={photoFor.habit.name}
          uri={photos?.[photoFor.habit.id] ? photoUri(photos[photoFor.habit.id]) : undefined}
          willCheck={photoFor.habit.type === 'check' && photoFor.state !== 'done'}
          onDismiss={() => setPhotoFor(null)}
          onPick={(source) => {
            const item = photoFor;
            setPhotoFor(null);
            void attach(item, source, photos?.[item.habit.id]);
          }}
          onRemove={() => {
            const habitId = photoFor.habit.id;
            const fileName = photos?.[habitId];
            setPhotoFor(null);
            if (!fileName) return;
            dialogs.confirm({
              title: t('photo.removeConfirmTitle'),
              message: t('photo.removeConfirmMessage'),
              confirmLabel: t('common.delete'),
              onConfirm: () => void remove(habitId, fileName),
            });
          }}
        />
      ) : null}

      {editing ? (
        <QuantityDialog
          key={`${editing.habit.id}-${date}`}
          item={editing}
          onDismiss={() => setEditing(null)}
          onSubmit={(value) => {
            void actions.setValue(editing, value);
            setEditing(null);
          }}
          onClear={() => {
            void actions.clear(editing);
            setEditing(null);
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { flex: 1 },
  summary: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
    gap: Spacing.sm,
    borderTopWidth: Border.width,
  },
  summaryCount: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.sm },
});
