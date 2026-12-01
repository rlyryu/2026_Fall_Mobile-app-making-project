/**
 * Which (habit, day) pairs the auto check should evaluate, and the time ranges to read.
 * Pure: the caller fetches habits/logs and the sleep/screen data.
 */
import type { AutoRule } from './auto-rule';
import { addDays, parseISODate } from './date';
import { isHabitDueOn } from './recurrence';
import type { Habit, ISODate, WeekStart } from './types';

export type HabitWithRule = Habit & { autoRule: AutoRule };

export interface AutoCheckTarget {
  habit: HabitWithRule;
  date: ISODate;
}

/** Logged (habitId, date) pairs, from any source. */
export type LoggedDays = ReadonlySet<string>;
export const loggedKey = (habitId: number, date: ISODate) => `${habitId}|${date}`;

/** The days evaluated on launch / foreground: yesterday and today (logical). */
export function getAutoCheckDates(today: ISODate): ISODate[] {
  return [addDays(today, -1), today];
}

/**
 * Pairs to evaluate: check habits with an auto rule, due that day, and with no log yet.
 * Any existing log is final: a manual one always wins, and an auto one is only written on success.
 */
export function planAutoChecks(
  habits: readonly Habit[],
  logged: LoggedDays,
  dates: readonly ISODate[],
  weekStart: WeekStart,
): AutoCheckTarget[] {
  const out: AutoCheckTarget[] = [];
  for (const date of dates) {
    for (const habit of habits) {
      if (habit.type !== 'check' || habit.autoRule === null) continue;
      if (!isHabitDueOn(habit, date, weekStart)) continue;
      if (logged.has(loggedKey(habit.id, date))) continue;
      out.push({ habit: habit as HabitWithRule, date });
    }
  }
  return out;
}

const HOUR = 3_600_000;

/**
 * Instants bounding logical day `date`: from `dayStartHour` local time on that date to the same
 * hour the next calendar day (so a DST day is 23 or 25 hours long).
 */
export function getLogicalDayBounds(date: ISODate, dayStartHour: number): { start: number; end: number } {
  const d = parseISODate(date);
  const next = parseISODate(addDays(date, 1));
  return {
    start: new Date(d.getFullYear(), d.getMonth(), d.getDate(), dayStartHour).getTime(),
    end: new Date(next.getFullYear(), next.getMonth(), next.getDate(), dayStartHour).getTime(),
  };
}

/**
 * Range of sleep records to read for `date`: any session that ends inside the logical day,
 * including one that started up to 24 h before the day began.
 */
export function getSleepQueryRange(date: ISODate, dayStartHour: number): { from: number; to: number } {
  const { start, end } = getLogicalDayBounds(date, dayStartHour);
  return { from: start - 24 * HOUR, to: end };
}
