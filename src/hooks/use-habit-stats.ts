import { useMemo } from 'react';

import { listAllLogs } from '@/db/logs';
import { getMonthOf, getMonthRange } from '@/lib/date';
import { getRate, getStreaks, groupLogsByHabit, type Rate } from '@/lib/stats';
import type { Habit } from '@/lib/types';

import { useDbQuery } from './use-db-query';
import { useLogicalToday } from './use-logical-today';
import { useSettings } from './use-settings';

export interface HabitStat {
  /** Achievement over the current month (same rules as the habit detail "This month"). */
  monthRate: Rate;
  /** Consecutive successes as of today (days; weeks for weekly_count habits). */
  currentStreak: number;
}

/**
 * Per-habit figures for list rows (Home streak, Habits month rate), keyed by habit id.
 * `undefined` while loading. Re-runs after any DB write, like every other `useDbQuery`.
 */
export function useHabitStats(habits: readonly Habit[] | undefined): Record<number, HabitStat> | undefined {
  const logs = useDbQuery(listAllLogs).data;
  const today = useLogicalToday();
  const { weekStart } = useSettings().settings;

  return useMemo(() => {
    if (!habits || !logs) return undefined;
    const byHabit = groupLogsByHabit(logs);
    const { start, end } = getMonthRange(getMonthOf(today));
    const out: Record<number, HabitStat> = {};
    for (const h of habits) {
      const values = byHabit[h.id] ?? {};
      out[h.id] = {
        monthRate: getRate(h, values, start, end, today, weekStart),
        currentStreak: getStreaks(h, values, today, weekStart).current,
      };
    }
    return out;
  }, [habits, logs, today, weekStart]);
}
