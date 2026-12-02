import { router, useNavigation } from 'expo-router';
import { useLayoutEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { IconButton, useTheme } from 'react-native-paper';

import { EmptyState } from '@/components/common/empty-state';
import { openHabit } from '@/components/common/open-habit';
import { appIcon } from '@/components/common/app-icon';
import { type CategoryTab, CategoryTabs } from '@/components/habits/category-tabs';
import { HabitListRow } from '@/components/habits/habit-list-row';
import { RateMeter } from '@/components/habits/rate-meter';
import { Spacing } from '@/constants/theme';
import { useHabitStats } from '@/hooks/use-habit-stats';
import { useCategories, useHabits } from '@/hooks/use-habits';
import { groupByCategory } from '@/lib/grouping';

export default function HabitsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const navigation = useNavigation();
  const habits = useHabits({ archived: false });
  const categories = useCategories();
  const stats = useHabitStats(habits);
  const [selectedId, setSelectedId] = useState<number | null>(null); // null = All

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={styles.headerActions}>
          <IconButton
            icon={appIcon('reorder')}
            accessibilityLabel={t('habits.reorder')}
            onPress={() => router.push('/reorder')}
          />
          <IconButton
            icon="folder-outline"
            accessibilityLabel={t('habits.manageCategories')}
            onPress={() => router.push('/categories')}
          />
          <IconButton
            icon="archive-outline"
            accessibilityLabel={t('habits.archive')}
            onPress={() => router.push('/archive')}
          />
          <IconButton icon="plus" accessibilityLabel={t('habits.add')} onPress={() => router.push('/habit/new')} />
        </View>
      ),
    });
  }, [navigation, t]);

  const groups = useMemo(
    () => (habits && categories ? groupByCategory(habits, categories, (h) => h.categoryId) : undefined),
    [habits, categories],
  );
  const emojiById = useMemo(() => new Map((categories ?? []).map((c) => [c.id, c.emoji])), [categories]);

  // Tabs: "All" + only the categories that currently have habits.
  const tabs = useMemo<CategoryTab[]>(
    () => [
      { id: null, label: t('habits.tabAll') },
      ...(groups ?? []).flatMap((g) => (g.categoryId === null ? [] : [{ id: g.categoryId, label: g.title ?? '' }])),
    ],
    [groups, t],
  );
  // A category tab that no longer exists (deleted / emptied) falls back to "All".
  const activeId = tabs.some((tab) => tab.id === selectedId) ? selectedId : null;
  // The user's own order (habits already arrive in it), filtered by the chosen category.
  const rows = useMemo(
    () => (habits ?? []).filter((h) => activeId === null || h.categoryId === activeId),
    [habits, activeId],
  );

  return (
    <View style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      {groups === undefined ? (
        <View style={styles.center}>
          <ActivityIndicator accessibilityLabel={t('common.loading')} />
        </View>
      ) : (
        <>
          {tabs.length > 1 ? <CategoryTabs tabs={tabs} selectedId={activeId} onSelect={setSelectedId} /> : null}
          <FlatList
            data={rows}
            keyExtractor={(h) => String(h.id)}
            contentContainerStyle={rows.length === 0 ? styles.emptyContent : styles.listContent}
            renderItem={({ item }) => (
              <HabitListRow
                habit={item}
                emoji={item.categoryId === null ? null : emojiById.get(item.categoryId)}
                right={
                  stats?.[item.id] ? (
                    <RateMeter
                      pct={stats[item.id].monthRate.pct}
                      emptyLabel={t('report.rateNone')}
                      accessibilityLabel={t('habitDetail.monthRate', {
                        pct: stats[item.id].monthRate.pct === null ? t('report.rateNone') : `${stats[item.id].monthRate.pct}%`,
                      })}
                    />
                  ) : null
                }
                onPress={() => openHabit(item.id)}
              />
            )}
            ListEmptyComponent={
              <EmptyState title={t('habits.empty')} hint={t('habits.emptyHint')} icon="format-list-bulleted" />
            }
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { paddingBottom: Spacing.lg },
  emptyContent: { flexGrow: 1 },
  headerActions: { flexDirection: 'row' },
});
