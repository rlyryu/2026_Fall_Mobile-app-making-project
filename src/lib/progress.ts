import { isValueCompleted } from './completion';
import { getWeekDates } from './week';
import { isHabitDueOn } from './recurrence';
import type { HabitRule, ISODate, WeekStart } from './types';

export interface WeeklyProgress {
  /** Dates of the week (per `weekStart`) containing the reference date. */
  weekDates: ISODate[];
  /** Days in that week on which the habit was due and completed. */
  completedDays: number;
  /** The habit's weekly goal, or else the number of due days in the week. */
  target: number;
  /** `completedDays >= target` (false when target is 0). */
  achieved: boolean;
  /** completedDays / target, clamped to [0, 1]. */
  ratio: number;
}

/** Map from date to recorded value. Missing key = no log. */
export type ValuesByDate = Readonly<Record<ISODate, number | undefined>>;

/**
 * Weekly progress for the week containing `date`: "completed days / goal". Completions
 * beyond the goal still count.
 */
export function getWeeklyProgress(
  habit: HabitRule,
  values: ValuesByDate,
  date: ISODate,
  weekStart: WeekStart,
): WeeklyProgress {
  const weekDates = getWeekDates(date, weekStart);
  const dueDates = weekDates.filter((d) => isHabitDueOn(habit, d, weekStart));

  const completedDays = dueDates.filter((d) => isValueCompleted(habit, values[d] ?? null)).length;

  const target = habit.weeklyGoal ?? dueDates.length;

  return {
    weekDates,
    completedDays,
    target,
    achieved: target > 0 && completedDays >= target,
    ratio: target > 0 ? Math.min(1, completedDays / target) : 0,
  };
}
