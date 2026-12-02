/** Conversions between stored habits and the add/edit form's draft state. */
import { DEFAULT_HABIT_COLOR } from './colors';
import type { Habit, ISODate } from './types';
import { formatNumber, type HabitDraft } from './validation';

/** Draft for a brand-new habit. */
export function emptyDraft(startDate: ISODate, categoryId: number | null = null): HabitDraft {
  return {
    name: '',
    type: 'check',
    goalValueText: '',
    unit: '',
    goalDirection: 'at_least',
    recurrenceType: 'daily',
    recurrenceInterval: 1,
    daysOfWeek: [],
    weeklyGoal: null,
    categoryId,
    color: DEFAULT_HABIT_COLOR,
    startDate,
    autoRule: null,
  };
}

/** Draft pre-filled from an existing habit (for editing). */
export function habitToDraft(habit: Habit): HabitDraft {
  return {
    name: habit.name,
    type: habit.type,
    goalValueText: habit.type === 'quantity' ? formatNumber(habit.goalValue) : '',
    unit: habit.unit ?? '',
    goalDirection: habit.goalDirection,
    recurrenceType: habit.recurrenceType,
    recurrenceInterval: habit.recurrenceInterval,
    daysOfWeek: [...habit.daysOfWeek],
    weeklyGoal: habit.weeklyGoal,
    categoryId: habit.categoryId,
    color: habit.color,
    startDate: habit.startDate,
    autoRule: habit.autoRule,
  };
}
