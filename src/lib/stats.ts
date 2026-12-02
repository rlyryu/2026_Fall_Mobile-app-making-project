/**
 * Statistics derived from habit logs. Pure functions, no UI.
 *
 * Every screen (monthly view, habit detail, today) must derive a day's display from
 * `getDayState` so the same habit/date can never look different in two places.
 *
 * `today` is always the *logical* today (`getLogicalDate`). `weekStart` is the week_start
 * setting; it is needed for biweekly parity and for weekly-goal week boundaries.
 */
import { isValueCompleted } from './completion';
import {
  addDays,
  addMonths,
  compareISODate,
  getMonthRange,
  type ISOMonth,
  getMonthOf,
} from './date';
import { getWeeklyProgress, type ValuesByDate } from './progress';
import { isHabitActiveOn, isHabitDueOn } from './recurrence';
import type { HabitLog, HabitRule, ISODate, WeekStart } from './types';
import { getWeekStart } from './week';

export type { ValuesByDate };

export type DayState =
  | 'done'
  | 'missed'
  | 'partial'
  | 'not_scheduled'
  | 'future'
  | 'today_pending';

export type HabitWithId = HabitRule & { id: number };
/** habitId -> (date -> value). */
export type LogsByHabit = Readonly<Record<number, ValuesByDate | undefined>>;

/** Groups raw log rows for fast per-habit/date lookup. */
export function groupLogsByHabit(logs: readonly HabitLog[]): Record<number, Record<ISODate, number>> {
  const out: Record<number, Record<ISODate, number>> = {};
  for (const l of logs) (out[l.habitId] ??= {})[l.date] = l.value;
  return out;
}

/**
 * State of one habit on one date.
 *
 * - Before `startDate` / on-or-after `archivedAt` -> `not_scheduled` (logs are kept, not shown).
 * - After `today` -> `future`.
 * - daily/weekdays on a scheduled day: `done` if the goal is met; `partial` if something
 *   was recorded but the goal is not met; otherwise `today_pending` (today) or `missed` (past).
 *   For `at_most`, a recorded value over the goal is `missed` (even today); no record is NOT
 *   success: it stays `missed`/`today_pending`.
 * - Not a scheduled weekday (incl. the off week of a biweekly habit) -> `not_scheduled`,
 *   even if a stray log exists.
 * A weekly goal does not change any of this: a scheduled day not done is `missed`.
 * Weekly success is judged apart, by `getWeekResult`.
 */
export function getDayState(
  habit: HabitRule,
  date: ISODate,
  values: ValuesByDate,
  today: ISODate,
  weekStart: WeekStart,
): DayState {
  if (!isHabitActiveOn(habit, date)) return 'not_scheduled';
  if (compareISODate(date, today) > 0) return 'future';

  if (!isHabitDueOn(habit, date, weekStart)) return 'not_scheduled';

  const value = values[date] ?? null;
  if (isValueCompleted(habit, value)) return 'done';

  const atMost = habit.type === 'quantity' && habit.goalDirection === 'at_most';
  const overLimit = atMost && value !== null && value > habit.goalValue;
  if (overLimit) return 'missed';

  if (!atMost && value !== null && value > 0) return 'partial';

  return date === today ? 'today_pending' : 'missed';
}

// ---------------------------------------------------------------------------
// Weekly goal results
// ---------------------------------------------------------------------------

export type WeekResult = 'done' | 'missed' | 'pending' | 'inactive';

/**
 * Weekly-goal result of the week that starts on `weekStartDate`: `done` when the goal is
 * reached; `missed` when the week is over without reaching it; `pending` while still in
 * progress; `inactive` when no day of that week is scheduled (not active yet / any more, or
 * the off week of a biweekly habit).
 */
export function getWeekResult(
  habit: HabitRule,
  values: ValuesByDate,
  weekStartDate: ISODate,
  today: ISODate,
  weekStart: WeekStart,
): WeekResult {
  const progress = getWeeklyProgress(habit, values, weekStartDate, weekStart);
  if (!progress.weekDates.some((d) => isHabitDueOn(habit, d, weekStart))) return 'inactive';

  if (progress.achieved) return 'done';
  return compareISODate(addDays(weekStartDate, 6), today) < 0 ? 'missed' : 'pending';
}

// ---------------------------------------------------------------------------
// Rate
// ---------------------------------------------------------------------------

export interface Rate {
  done: number;
  scheduled: number;
  /** Integer 0-100, or null when nothing is scheduled. */
  pct: number | null;
}

export function calcPct(done: number, scheduled: number): number | null {
  return scheduled > 0 ? Math.round((done / scheduled) * 100) : null;
}

export function sumRates(rates: readonly Rate[]): Rate {
  const done = rates.reduce((s, r) => s + r.done, 0);
  const scheduled = rates.reduce((s, r) => s + r.scheduled, 0);
  return { done, scheduled, pct: calcPct(done, scheduled) };
}

/**
 * Achievement rate over `from..to` (inclusive), in days. Weekly goals play no part.
 * Denominator = scheduled days in the past, plus today only if already done (an unrecorded
 * today is not counted against you). Unrecorded `at_most` days are in the denominator but
 * never in the numerator.
 */
export function getRate(
  habit: HabitRule,
  values: ValuesByDate,
  from: ISODate,
  to: ISODate,
  today: ISODate,
  weekStart: WeekStart,
): Rate {
  let done = 0;
  let scheduled = 0;

  const first = compareISODate(from, habit.startDate) > 0 ? from : habit.startDate;
  const last = compareISODate(to, today) < 0 ? to : today;
  for (let d = first; compareISODate(d, last) <= 0; d = addDays(d, 1)) {
    const state = getDayState(habit, d, values, today, weekStart);
    if (state === 'done') {
      done++;
      scheduled++;
    } else if (d !== today && (state === 'missed' || state === 'partial')) {
      scheduled++;
    }
  }
  return { done, scheduled, pct: calcPct(done, scheduled) };
}

// ---------------------------------------------------------------------------
// Streaks
// ---------------------------------------------------------------------------

export interface StreakRun {
  start: ISODate;
  end: ISODate;
  /** Number of days. */
  length: number;
}

export interface Streaks {
  current: number;
  best: number;
  top3: StreakRun[];
}

/**
 * Streaks of consecutive successes.
 * Consecutive *scheduled* days that are `done`; unscheduled days are skipped (they never break
 * a run). A `missed`/`partial` day breaks it. An unrecorded today does not.
 * `current` is the run that is still alive as of today (0 if the latest resolved day failed).
 * `top3` is sorted by length, then by recency.
 */
function computeStreaks(
  habit: HabitRule,
  values: ValuesByDate,
  today: ISODate,
  weekStart: WeekStart,
): { current: number; sorted: StreakRun[] } {
  const last =
    habit.archivedAt !== null && compareISODate(addDays(habit.archivedAt, -1), today) < 0
      ? addDays(habit.archivedAt, -1)
      : today;

  const runs: StreakRun[] = [];
  let cur: StreakRun | null = null;
  const extend = (start: ISODate, end: ISODate) => {
    cur = cur ? { ...cur, end, length: cur.length + 1 } : { start, end, length: 1 };
  };
  const breakRun = () => {
    if (cur) runs.push(cur);
    cur = null;
  };

  for (let d = habit.startDate; compareISODate(d, last) <= 0; d = addDays(d, 1)) {
    const state = getDayState(habit, d, values, today, weekStart);
    if (state === 'done') extend(d, d);
    else if (state === 'missed' || state === 'partial') breakRun();
  }

  const current = (cur as StreakRun | null)?.length ?? 0;
  breakRun();

  const sorted = [...runs].sort(
    (a, b) => b.length - a.length || compareISODate(b.end, a.end),
  );
  return { current, sorted };
}

export function getStreaks(
  habit: HabitRule,
  values: ValuesByDate,
  today: ISODate,
  weekStart: WeekStart,
): Streaks {
  const { current, sorted } = computeStreaks(habit, values, today, weekStart);
  return { current, best: sorted[0]?.length ?? 0, top3: sorted.slice(0, 3) };
}

/** Every streak run of the habit, longest first (ties: most recent first). Same rules as `getStreaks`. */
export function getStreakRuns(
  habit: HabitRule,
  values: ValuesByDate,
  today: ISODate,
  weekStart: WeekStart,
): StreakRun[] {
  return computeStreaks(habit, values, today, weekStart).sorted;
}

// ---------------------------------------------------------------------------
// Month history / day aggregate
// ---------------------------------------------------------------------------

export interface MonthStat extends Rate {
  month: ISOMonth;
  /** True for the month containing `today` (still accumulating). */
  inProgress: boolean;
}

/**
 * Achievement per month for the `n` months ending at `endMonth`, oldest first.
 * `done` = achieved days, using the same rules as `getRate`.
 */
export function getMonthHistory(
  habit: HabitRule,
  values: ValuesByDate,
  endMonth: ISOMonth,
  today: ISODate,
  weekStart: WeekStart,
  n = 6,
): MonthStat[] {
  const currentMonth = getMonthOf(today);
  return Array.from({ length: n }, (_, i) => {
    const month = addMonths(endMonth, i - (n - 1));
    const { start, end } = getMonthRange(month);
    return {
      month,
      inProgress: month === currentMonth,
      ...getRate(habit, values, start, end, today, weekStart),
    };
  });
}

export type HistoryPeriod = 'week' | 'month' | 'year';

export interface PeriodStat extends Rate {
  /** First day of the period (unique per bar). */
  start: ISODate;
  end: ISODate;
  /** True for the period containing `today` (still accumulating). */
  inProgress: boolean;
}

/**
 * Achievement per week / month / year for the `n` periods ending at the one that contains
 * `today`, oldest first. Same rules as `getRate`.
 */
export function getPeriodHistory(
  habit: HabitRule,
  values: ValuesByDate,
  period: HistoryPeriod,
  today: ISODate,
  weekStart: WeekStart,
  n = 6,
): PeriodStat[] {
  return Array.from({ length: n }, (_, i) => {
    const back = n - 1 - i;
    let start: ISODate;
    let end: ISODate;
    if (period === 'week') {
      start = addDays(getWeekStart(today, weekStart), -7 * back);
      end = addDays(start, 6);
    } else if (period === 'month') {
      ({ start, end } = getMonthRange(addMonths(getMonthOf(today), -back)));
    } else {
      const year = Number(today.slice(0, 4)) - back;
      start = `${year}-01-01`;
      end = `${year}-12-31`;
    }
    const inProgress = compareISODate(start, today) <= 0 && compareISODate(today, end) <= 0;
    return { start, end, inProgress, ...getRate(habit, values, start, end, today, weekStart) };
  });
}

/**
 * Done/scheduled across habits on one date (for the monthly view's per-day bar).
 * `scheduled` counts every habit whose state is done, partial, missed or today_pending
 * (so today's bar shows progress so far).
 */
export function getDayAggregate(
  date: ISODate,
  habits: readonly HabitWithId[],
  logs: LogsByHabit,
  today: ISODate,
  weekStart: WeekStart,
): { done: number; scheduled: number } {
  let done = 0;
  let scheduled = 0;
  for (const h of habits) {
    const state = getDayState(h, date, logs[h.id] ?? {}, today, weekStart);
    if (state === 'done') {
      done++;
      scheduled++;
    } else if (state === 'missed' || state === 'partial' || state === 'today_pending') {
      scheduled++;
    }
  }
  return { done, scheduled };
}
