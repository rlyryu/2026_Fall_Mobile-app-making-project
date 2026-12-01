/**
 * Evaluates auto-check habits for yesterday and today and records successes (source = 'auto').
 * Runs on launch and whenever the app returns to the foreground. Never logs or sends data.
 */
import type { SQLiteDatabase } from 'expo-sqlite';

import { listHabitsActiveBetween } from '@/db/habits';
import { listLogsInRange, setAutoLog } from '@/db/logs';
import { getAutoCheckDates, getSleepQueryRange, loggedKey, planAutoChecks } from '@/lib/auto-check';
import { getLogicalDate } from '@/lib/date';
import type { AppSettings, Habit, ISODate } from '@/lib/types';
import { evaluateWakeScreen, getWakeTime, SCREEN_LOOKBACK_MS, type SleepSession } from '@/lib/wake-screen';

import { type Integrations, isReady } from './types';

export interface RunAutoChecksOptions {
  now?: number;
  /** Called after an auto record was actually written (e.g. to show a local notification). */
  onRecorded?: (habit: Habit, date: ISODate) => void;
}

export async function runAutoChecks(
  db: SQLiteDatabase,
  integrations: Integrations,
  settings: Pick<AppSettings, 'dayStartHour' | 'weekStart'>,
  { now = Date.now(), onRecorded }: RunAutoChecksOptions = {},
): Promise<void> {
  const today = getLogicalDate(new Date(now), settings.dayStartHour);
  const dates = getAutoCheckDates(today);

  const [habits, logs] = await Promise.all([
    listHabitsActiveBetween(db, dates[0], today),
    listLogsInRange(db, dates[0], today),
  ]);
  const logged = new Set(logs.map((l) => loggedKey(l.habitId, l.date)));
  const targets = planAutoChecks(habits, logged, dates, settings.weekStart);
  if (targets.length === 0) return;

  const [sleepStatus, screenStatus] = await Promise.all([
    integrations.sleep.status(),
    integrations.screen.status(),
  ]);
  if (!isReady(sleepStatus) || !isReady(screenStatus)) return;

  // Several habits on the same day share one sleep read.
  const sleepByDate = new Map<ISODate, SleepSession[] | null>();
  const readSleep = async (date: ISODate) => {
    if (!sleepByDate.has(date)) {
      const { from, to } = getSleepQueryRange(date, settings.dayStartHour);
      sleepByDate.set(date, await integrations.sleep.readSleep(from, to));
    }
    return sleepByDate.get(date) ?? null;
  };

  for (const { habit, date } of targets) {
    try {
      const sleep = await readSleep(date);
      if (!sleep) continue;
      const rule = habit.autoRule;
      const wake = getWakeTime(sleep, date, settings.dayStartHour, rule);
      if (wake === null || now < wake + rule.windowMin * 60_000) continue; // no data / pending

      const screen = await integrations.screen.readScreenEvents(wake - SCREEN_LOOKBACK_MS, now);
      const { result } = evaluateWakeScreen({
        rule,
        date,
        dayStartHour: settings.dayStartHour,
        sleep,
        screen,
        now,
      });
      // Only success is written; not_met / no_data leave the day to the user.
      if (result === 'met' && (await setAutoLog(db, habit.id, date, 1))) onRecorded?.(habit, date);
    } catch {
      // A failing source must never break the app; try again on the next foreground.
    }
  }
}
