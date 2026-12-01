import { makeRule } from '../__fixtures__/habit-rule';
import {
  getAutoCheckDates,
  getLogicalDayBounds,
  getSleepQueryRange,
  loggedKey,
  planAutoChecks,
} from '../auto-check';
import { DEFAULT_WAKE_SCREEN_RULE } from '../auto-rule';
import type { Habit } from '../types';

const habit = (id: number, over: Partial<Habit> = {}): Habit => ({
  ...makeRule({ startDate: '2026-11-01' }),
  id,
  name: `h${id}`,
  categoryId: null,
  color: '#1E88E5',
  unit: null,
  sortOrder: id,
  createdAt: 0,
  autoRule: DEFAULT_WAKE_SCREEN_RULE,
  ...over,
});

describe('getAutoCheckDates', () => {
  it('is yesterday and today, across a month boundary too', () => {
    expect(getAutoCheckDates('2026-12-01')).toEqual(['2026-11-30', '2026-12-01']);
  });
});

describe('planAutoChecks', () => {
  const dates = ['2026-11-15', '2026-11-16'];

  it('takes check habits with a rule, due that day, not logged yet', () => {
    const habits = [
      habit(1),
      habit(2, { autoRule: null }), // manual habit
      habit(3, { type: 'quantity' }), // quantity: never auto
      habit(4, { startDate: '2026-11-16' }), // not active on the 15th
      habit(5, { recurrenceType: 'weekdays', daysOfWeek: [1] }), // Mondays only (11-16)
    ];
    const plan = planAutoChecks(habits, new Set(), dates, 'sun');
    expect(plan.map((p) => [p.habit.id, p.date])).toEqual([
      [1, '2026-11-15'],
      [1, '2026-11-16'],
      [4, '2026-11-16'],
      [5, '2026-11-16'],
    ]);
  });

  it('skips any day that already has a log (manual or auto)', () => {
    const logged = new Set([loggedKey(1, '2026-11-15')]);
    const plan = planAutoChecks([habit(1)], logged, dates, 'sun');
    expect(plan.map((p) => p.date)).toEqual(['2026-11-16']);
  });

  it('archived habits are not checked on/after the archive date', () => {
    const plan = planAutoChecks([habit(1, { archivedAt: '2026-11-16' })], new Set(), dates, 'sun');
    expect(plan.map((p) => p.date)).toEqual(['2026-11-15']);
  });
});

describe('getLogicalDayBounds / getSleepQueryRange', () => {
  const HOUR = 3_600_000;

  it('starts at dayStartHour local time', () => {
    const b = getLogicalDayBounds('2026-11-16', 4);
    expect(b.start).toBe(new Date(2026, 10, 16, 4).getTime());
    expect(b.end).toBe(new Date(2026, 10, 17, 4).getTime());
    expect(getSleepQueryRange('2026-11-16', 4)).toEqual({ from: b.start - 24 * HOUR, to: b.end });
  });

  const runsInNewYork =
    new Date(2026, 0, 15).getTimezoneOffset() === 300 && new Date(2026, 6, 15).getTimezoneOffset() === 240;
  (runsInNewYork ? it : it.skip)('a DST day is 23 / 25 hours long (America/New_York)', () => {
    const spring = getLogicalDayBounds('2026-03-08', 0);
    expect(spring.end - spring.start).toBe(23 * HOUR);
    const fall = getLogicalDayBounds('2026-11-01', 0);
    expect(fall.end - fall.start).toBe(25 * HOUR);
  });
});
