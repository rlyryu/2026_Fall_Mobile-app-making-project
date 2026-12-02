import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { Text, useTheme } from 'react-native-paper';

import { useDialogs } from '@/components/common/dialogs';
import { EmptyState } from '@/components/common/empty-state';
import { ReorderList } from '@/components/habits/reorder-list';
import { Spacing } from '@/constants/theme';
import { reorderHabits } from '@/db/habits';
import { useCategories, useHabits } from '@/hooks/use-habits';

/** Change the order of the active habits by dragging. Each drop is saved at once. */
export default function ReorderScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const db = useSQLiteContext();
  const habits = useHabits({ archived: false });
  const categories = useCategories();
  const dialogs = useDialogs();

  const save = async (ids: number[]) => {
    try {
      await reorderHabits(db, ids);
      return true;
    } catch {
      dialogs.notifyError();
      return false;
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <Stack.Screen options={{ title: t('habits.reorderTitle') }} />
      {habits === undefined ? (
        <View style={styles.center}>
          <ActivityIndicator accessibilityLabel={t('common.loading')} />
        </View>
      ) : habits.length === 0 ? (
        <EmptyState title={t('habits.empty')} icon="format-list-bulleted" />
      ) : (
        <ScrollView>
          <Text variant="bodySmall" style={[styles.hint, { color: theme.colors.onSurfaceVariant }]}>
            {t('habits.reorderHint')}
          </Text>
          <ReorderList
            habits={habits}
            emojiOf={(habit) => categories?.find((c) => c.id === habit.categoryId)?.emoji}
            onReorder={save}
          />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  hint: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
});
