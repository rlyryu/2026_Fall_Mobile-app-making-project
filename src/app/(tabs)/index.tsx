import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, AppState, FlatList, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/common/empty-state';
import { openHabit } from '@/components/common/open-habit';
import { ProgressBar } from '@/components/common/progress-bar';
import { DateHeader } from '@/components/today/date-header';
import { HabitRow } from '@/components/today/habit-row';
import { PhotoDialog } from '@/components/today/photo-dialog';
import { QuantityDialog } from '@/components/today/quantity-dialog';
import { Border, Spacing } from '@/constants/theme';
import { useHabitStats } from '@/hooks/use-habit-stats';
import { useLogActions } from '@/hooks/use-log-actions';
import { useLogicalToday } from '@/hooks/use-logical-today';
import { usePhotos } from '@/hooks/use-photo-actions';
import { useTodaySections } from '@/hooks/use-today-sections';
import { addDays } from '@/lib/date';
import { resolveSelectedDate, type TodayItem } from '@/lib/today';
import type { ISODate } from '@/lib/types';
import { photoUri } from '@/photos/store';

/** Home (main screen): today's habits, with ‹ › to fix a past day's records. */
export default function HomeScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const today = useLogicalToday();
  const insets = useSafeAreaInsets();

  // A past day picked with ‹ ›. null = today. It is reset whenever the user leaves this tab
  // or the app goes to the background, so Home always reopens on today.
  const [selected, setSelected] = useState<ISODate | null>(null);
  const date = resolveSelectedDate(selected ?? undefined, today);

  useFocusEffect(useCallback(() => () => setSelected(null), []));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') setSelected(null);
    });
    return () => sub.remove();
  }, []);

  const sections = useTodaySections(date, today);
  // Flat list (no category grouping), in the same order the sections would have.
  const items = useMemo(() => sections?.flatMap((s) => s.data), [sections]);
  const habits = useMemo(() => items?.map((i) => i.habit), [items]);
  const stats = useHabitStats(habits);
  const doneCount = items?.filter((i) => i.state === 'done').length ?? 0;
  const actions = useLogActions(date);
  const [editing, setEditing] = useState<TodayItem | null>(null);
  const { photos, attach, remove } = usePhotos(date);
  // The habit whose photo dialog is open.
  const [photoFor, setPhotoFor] = useState<TodayItem | null>(null);

  const goTo = (target: ISODate) => setSelected(target === today ? null : target);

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
            contentContainerStyle={items.length === 0 ? styles.emptyContent : undefined}
            renderItem={({ item }) => {
              const current = stats?.[item.habit.id]?.currentStreak ?? 0;
              const weekly = item.habit.recurrenceType === 'weekly_count';
              return (
                <HabitRow
                  item={item}
                  streak={
                    current > 0
                      ? { count: current, label: t(weekly ? 'today.streakWeeks' : 'today.streakDays', { count: current }) }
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
              <EmptyState title={t('today.empty')} hint={t('today.emptyHint')} icon="calendar-blank-outline" />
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
            const fileName = photos?.[photoFor.habit.id];
            setPhotoFor(null);
            if (fileName) void remove(photoFor.habit.id, fileName);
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
  emptyContent: { flexGrow: 1 },
  summary: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
    gap: Spacing.sm,
    borderTopWidth: Border.width,
  },
  summaryCount: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.sm },
});
