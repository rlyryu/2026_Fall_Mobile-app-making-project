import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { listCategories } from '@/db/categories';
import { getHabit } from '@/db/habits';
import { listLogsForHabit } from '@/db/logs';
import type { ValuesByDate } from '@/lib/stats';
import type { Category, Habit } from '@/lib/types';

import { useDbQuery } from './use-db-query';

export interface HabitDetailData {
  habit: Habit;
  category: Category | null;
  /** All of this habit's logs, date -> value. */
  values: ValuesByDate;
}

/** One habit with its category and every log: `undefined` while loading, `null` if it doesn't exist. */
export function useHabitDetail(id: number): HabitDetailData | null | undefined {
  const query = useCallback(
    async (db: SQLiteDatabase): Promise<HabitDetailData | null> => {
      const [habit, categories, logs] = await Promise.all([
        getHabit(db, id),
        listCategories(db),
        listLogsForHabit(db, id),
      ]);
      if (!habit) return null;
      const values: Record<string, number> = {};
      for (const l of logs) values[l.date] = l.value;
      return {
        habit,
        category: categories.find((c) => c.id === habit.categoryId) ?? null,
        values,
      };
    },
    [id],
  );
  return useDbQuery(query).data;
}
