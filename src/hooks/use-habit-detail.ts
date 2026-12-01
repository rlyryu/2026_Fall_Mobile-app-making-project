import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { listCategories } from '@/db/categories';
import { getHabit } from '@/db/habits';
import { listLogsForHabit } from '@/db/logs';
import { listPhotosForHabit } from '@/db/photos';
import type { ValuesByDate } from '@/lib/stats';
import type { Category, Habit, ISODate } from '@/lib/types';

import { useDbQuery } from './use-db-query';

export interface HabitDetailData {
  habit: Habit;
  category: Category | null;
  /** All of this habit's logs, date -> value. */
  values: ValuesByDate;
  /** Proof photos, date -> file name. */
  photos: Record<ISODate, string>;
}

/** One habit with its category and every log: `undefined` while loading, `null` if it doesn't exist. */
export function useHabitDetail(id: number): HabitDetailData | null | undefined {
  const query = useCallback(
    async (db: SQLiteDatabase): Promise<HabitDetailData | null> => {
      const [habit, categories, logs, photos] = await Promise.all([
        getHabit(db, id),
        listCategories(db),
        listLogsForHabit(db, id),
        listPhotosForHabit(db, id),
      ]);
      if (!habit) return null;
      const values: Record<string, number> = {};
      for (const l of logs) values[l.date] = l.value;
      return {
        habit,
        category: categories.find((c) => c.id === habit.categoryId) ?? null,
        values,
        photos,
      };
    },
    [id],
  );
  return useDbQuery(query).data;
}
