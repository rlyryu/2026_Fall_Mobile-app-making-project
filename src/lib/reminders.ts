/**
 * Daily reminder planning. Pure: decides which one-shot notifications to schedule for the next
 * few days and with which count. The app re-plans on every launch / foreground / DB change, so the
 * text is always current and a day with nothing left gets no reminder.
 */
import { addDays, parseISODate } from './date';
import { getWeeklyProgress } from './progress';
import { isHabitDueOn } from './recurrence';
import { getDayState, type LogsByHabit } from './stats';
import type { Habit, ISODate, WeekStart } from './types';

export interface PlannedReminder {
  /** Stable per slot, so re-planning replaces instead of duplicating. */
  id: string;
  date: ISODate;
  fireAt: number;
  /** 'today': habits still open today. 'upcoming': habits due that day. */
  kind: 'today' | 'upcoming';
  count: number;
}

export const REMINDER_ID_PREFIX = 'daily-reminder-';
export const REMINDER_DAYS = 7;

/**
 * When the reminder for logical day `date` fires: `hour` local time on that day, or on the next
 * calendar day when `hour` is before `dayStartHour` (those hours still belong to `date`).
 */
export function reminderFireTime(date: ISODate, hour: number, dayStartHour: number): number {
  const d = parseISODate(hour < dayStartHour ? addDays(date, 1) : date);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour).getTime();
}

/** Habits still open on `date`: due, not done; a weekly_count habit only while its week isn't achieved. */
export function countOpenHabits(
  habits: readonly Habit[],
  logs: LogsByHabit,
  date: ISODate,
  today: ISODate,
  weekStart: WeekStart,
): number {
  let n = 0;
  for (const h of habits) {
    const values = logs[h.id] ?? {};
    if (!isHabitDueOn(h, date, weekStart)) continue;
    const state = getDayState(h, date, values, today, weekStart);
    if (state === 'done' || state === 'not_scheduled') continue;
    if (h.recurrenceType === 'weekly_count' && getWeeklyProgress(h, values, date, weekStart).achieved) continue;
    n++;
  }
  return n;
}

/** Up to `days` reminders from today on, skipping times already past and days with nothing to do. */
export function planReminders(
  habits: readonly Habit[],
  logs: LogsByHabit,
  today: ISODate,
  now: number,
  hour: number,
  dayStartHour: number,
  weekStart: WeekStart,
  days = REMINDER_DAYS,
): PlannedReminder[] {
  const out: PlannedReminder[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(today, i);
    const fireAt = reminderFireTime(date, hour, dayStartHour);
    if (fireAt <= now) continue;
    const count =
      i === 0
        ? countOpenHabits(habits, logs, date, today, weekStart)
        : habits.filter((h) => isHabitDueOn(h, date, weekStart)).length;
    if (count === 0) continue;
    out.push({ id: `${REMINDER_ID_PREFIX}${i}`, date, fireAt, kind: i === 0 ? 'today' : 'upcoming', count });
  }
  return out;
}
