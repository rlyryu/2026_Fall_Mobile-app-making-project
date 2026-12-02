import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { listHabitsActiveBetween } from '@/db/habits';
import { listLogsInRange } from '@/db/logs';
import { groupLogsByHabit } from '@/lib/stats';
import type { ISODate } from '@/lib/types';

import { useDbQuery } from './use-db-query';

/**
 * Habits active at some point in `from..to` (in the user's order) and logs for the period.
 * `undefined` while loading.
 */
export function useReportData(from: ISODate, to: ISODate) {
  const query = useCallback(
    async (db: SQLiteDatabase) => {
      const [habits, logs] = await Promise.all([
        listHabitsActiveBetween(db, from, to),
        listLogsInRange(db, from, to),
      ]);
      return { habits, logs: groupLogsByHabit(logs) };
    },
    [from, to],
  );
  return useDbQuery(query).data;
}
