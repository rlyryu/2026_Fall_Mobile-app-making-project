import { makeRule } from '../__fixtures__/habit-rule';
import { buildLogsCsv, buildMonthReportCsv, CSV_BOM, csvCell, toCsv } from '../csv';
import { countOpenHabits, planReminders, reminderFireTime, REMINDER_ID_PREFIX } from '../reminders';
import type { Category, Habit, HabitLog } from '../types';

const habit = (id: number, over: Partial<Habit> = {}): Habit => ({
  ...makeRule({ startDate: '2026-11-01' }),
  id,
  name: `h${id}`,
  categoryId: null,
  color: '#1E88E5',
  unit: null,
  sortOrder: id,
  createdAt: 0,
  autoRule: null,
  ...over,
});
const cats: Category[] = [{ id: 1, name: '건강', emoji: null, sortOrder: 0, createdAt: 0 }];

describe('csvCell / toCsv', () => {
  it.each([
    ['plain', 'plain'],
    ['물, 2L', '"물, 2L"'],
    ['say "hi"', '"say ""hi"""'],
    ['two\nlines', '"two\nlines"'],
    ['=SUM(A1)', "'=SUM(A1)"],
    ['-3', "'-3"],
    [3.5, '3.5'],
    [null, ''],
    [Number.NaN, ''],
  ])('%p -> %p', (v, expected) => {
    expect(csvCell(v)).toBe(expected);
  });

  it('starts with a BOM and uses CRLF', () => {
    expect(toCsv([['a', 'b'], [1, 2]])).toBe(`${CSV_BOM}a,b\r\n1,2\r\n`);
  });
});

describe('buildLogsCsv', () => {
  it('one row per log, oldest first, with category, unit and source labels', () => {
    const habits = [habit(1, { name: '물 마시기', categoryId: 1, type: 'quantity', unit: '잔' }), habit(2, { name: '핸드폰' })];
    const logs: HabitLog[] = [
      { id: 1, habitId: 2, date: '2026-11-15', value: 1, source: 'auto', updatedAt: 0 },
      { id: 2, habitId: 1, date: '2026-11-15', value: 6, source: 'manual', updatedAt: 0 },
      { id: 3, habitId: 1, date: '2026-11-14', value: 8, source: 'manual', updatedAt: 0 },
      { id: 4, habitId: 99, date: '2026-11-14', value: 1, source: 'manual', updatedAt: 0 },
    ];
    const csv = buildLogsCsv(habits, cats, logs, {
      header: ['날짜', '습관', '카테고리', '값', '단위', '기록 방식'],
      uncategorized: '미분류',
      sourceManual: '직접',
      sourceAuto: '자동',
    });
    expect(csv.slice(1).split('\r\n')).toEqual([
      '날짜,습관,카테고리,값,단위,기록 방식',
      '2026-11-14,물 마시기,건강,8,잔,직접',
      '2026-11-15,물 마시기,건강,6,잔,직접',
      '2026-11-15,핸드폰,미분류,1,,자동',
      '',
    ]);
  });
});

describe('buildMonthReportCsv', () => {
  it('uses getRate per habit, days vs weeks, empty pct when nothing scheduled', () => {
    const habits = [
      habit(1, { name: '운동' }),
      habit(2, { name: '독서', recurrenceType: 'weekly_count', timesPerWeek: 2 }),
      habit(3, { name: '신규', startDate: '2026-12-01' }),
    ];
    const logs = { 1: { '2026-11-01': 1, '2026-11-02': 1 }, 2: { '2026-11-02': 1, '2026-11-03': 1 } };
    const csv = buildMonthReportCsv(habits, cats, logs, '2026-11', '2026-11-14', 'sun', {
      header: ['습관', '카테고리', '단위', '달성', '예정', '달성률(%)'],
      uncategorized: '미분류',
      unitDays: '일',
      unitWeeks: '주',
    });
    expect(csv.slice(1).split('\r\n')).toEqual([
      '습관,카테고리,단위,달성,예정,달성률(%)',
      '운동,미분류,일,2,13,15',
      '독서,미분류,주,1,1,100',
      '신규,미분류,일,0,0,',
      '',
    ]);
  });
});

describe('reminders', () => {
  const today = '2026-11-16'; // Monday
  const at = (d: number, h: number) => new Date(2026, 10, d, h).getTime();

  it('fire time: the hour on that day, or the next calendar day if before dayStartHour', () => {
    expect(reminderFireTime('2026-11-16', 21, 0)).toBe(at(16, 21));
    expect(reminderFireTime('2026-11-16', 1, 4)).toBe(at(17, 1));
  });

  it('counts only habits still open today', () => {
    const habits = [
      habit(1),
      habit(2),
      habit(3, { recurrenceType: 'weekdays', daysOfWeek: [2] }), // Tuesdays: not due
      habit(4, { recurrenceType: 'weekly_count', timesPerWeek: 1 }), // achieved on Sunday
      habit(5, { recurrenceType: 'weekly_count', timesPerWeek: 2 }), // 1 of 2: still open
    ];
    const logs = { 1: { [today]: 1 }, 4: { '2026-11-15': 1 }, 5: { '2026-11-15': 1 } };
    expect(countOpenHabits(habits, logs, today, today, 'sun')).toBe(2); // habits 2 and 5
  });

  it('plans today (open count) and upcoming days (due count), skipping past times and empty days', () => {
    const habits = [habit(1), habit(2, { recurrenceType: 'weekdays', daysOfWeek: [3] })]; // h2 on Wednesdays
    const plan = planReminders(habits, {}, today, at(16, 10), 21, 0, 'sun', 3);
    expect(plan).toEqual([
      { id: `${REMINDER_ID_PREFIX}0`, date: '2026-11-16', fireAt: at(16, 21), kind: 'today', count: 1 },
      { id: `${REMINDER_ID_PREFIX}1`, date: '2026-11-17', fireAt: at(17, 21), kind: 'upcoming', count: 1 },
      { id: `${REMINDER_ID_PREFIX}2`, date: '2026-11-18', fireAt: at(18, 21), kind: 'upcoming', count: 2 },
    ]);
  });

  it('no reminder today once everything is done, or after the hour has passed', () => {
    const habits = [habit(1)];
    expect(planReminders(habits, { 1: { [today]: 1 } }, today, at(16, 10), 21, 0, 'sun', 2).map((p) => p.date)).toEqual([
      '2026-11-17',
    ]);
    expect(planReminders(habits, {}, today, at(16, 22), 21, 0, 'sun', 2).map((p) => p.date)).toEqual(['2026-11-17']);
  });
});
