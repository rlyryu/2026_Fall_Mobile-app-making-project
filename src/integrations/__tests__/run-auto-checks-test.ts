import type { SQLiteDatabase } from 'expo-sqlite';

import { listHabitsActiveBetween } from '@/db/habits';
import { listLogsInRange, setAutoLog } from '@/db/logs';
import { DEFAULT_WAKE_SCREEN_RULE } from '@/lib/auto-rule';
import type { Habit, HabitLog } from '@/lib/types';
import type { ScreenEvent, SleepSession } from '@/lib/wake-screen';

import { createUnsupportedIntegrations } from '../stub';
import { runAutoChecks } from '../run-auto-checks';
import type { Integrations } from '../types';

jest.mock('@/db/habits', () => ({ listHabitsActiveBetween: jest.fn() }));
jest.mock('@/db/logs', () => ({ listLogsInRange: jest.fn(), setAutoLog: jest.fn() }));

const mockHabits = listHabitsActiveBetween as jest.Mock;
const mockLogs = listLogsInRange as jest.Mock;
const mockSetAuto = setAutoLog as jest.Mock;
const db = {} as SQLiteDatabase;
const settings = { dayStartHour: 0, weekStart: 'sun' as const };

const at = (d: number, h: number, mi = 0) => new Date(2026, 10, d, h, mi).getTime();

const habit: Habit = {
  id: 1,
  name: 'no phone',
  categoryId: null,
  color: '#1E88E5',
  type: 'check',
  goalValue: 1,
  unit: null,
  goalDirection: 'at_least',
  recurrenceType: 'daily',
  recurrenceInterval: 1,
  daysOfWeek: [],
  timesPerWeek: null,
  startDate: '2026-11-01',
  archivedAt: null,
  sortOrder: 0,
  createdAt: 0,
  autoRule: DEFAULT_WAKE_SCREEN_RULE,
};

/** Sleep 23:00 -> 07:00 every night; screen used only before bed unless `screen` is given. */
function fakeIntegrations(screen?: ScreenEvent[]): Integrations & { reads: { sleep: number; screen: number } } {
  const reads = { sleep: 0, screen: 0 };
  return {
    reads,
    sleep: {
      status: async () => ({ state: 'ready' }),
      requestAccess: async () => ({ state: 'ready' }),
      readSleep: async () => {
        reads.sleep++;
        const nights: SleepSession[] = [
          { start: at(14, 23), end: at(15, 7) },
          { start: at(15, 23), end: at(16, 7) },
        ];
        return nights;
      },
    },
    screen: {
      status: async () => ({ state: 'ready' }),
      requestAccess: async () => ({ state: 'ready' }),
      readScreenEvents: async () => {
        reads.screen++;
        return screen ?? [
          { type: 'on', t: at(14, 22) },
          { type: 'unlock', t: at(14, 22) },
          { type: 'lock', t: at(14, 22, 30) },
          { type: 'off', t: at(14, 22, 30) },
        ];
      },
    },
  };
}

beforeEach(() => {
  jest.resetAllMocks();
  mockHabits.mockResolvedValue([habit]);
  mockLogs.mockResolvedValue([]);
  mockSetAuto.mockResolvedValue(true);
});

it('records yesterday and today as auto when the rule is met, and reports each write', async () => {
  const onRecorded = jest.fn();
  await runAutoChecks(db, fakeIntegrations(), settings, { now: at(16, 9), onRecorded });
  expect(mockSetAuto.mock.calls).toEqual([
    [db, 1, '2026-11-15', 1],
    [db, 1, '2026-11-16', 1],
  ]);
  expect(onRecorded.mock.calls.map((c) => c[1])).toEqual(['2026-11-15', '2026-11-16']);
});

it('does not report when the row was not written (a manual row appeared meanwhile)', async () => {
  mockSetAuto.mockResolvedValue(false);
  const onRecorded = jest.fn();
  await runAutoChecks(db, fakeIntegrations(), settings, { now: at(16, 9), onRecorded });
  expect(onRecorded).not.toHaveBeenCalled();
});

it('leaves today alone while its window is still open (pending)', async () => {
  await runAutoChecks(db, fakeIntegrations(), settings, { now: at(16, 7, 10) });
  expect(mockSetAuto.mock.calls.map((c) => c[2])).toEqual(['2026-11-15']);
});

it('writes nothing when the rule is not met', async () => {
  const busy: ScreenEvent[] = [
    { type: 'on', t: at(16, 7) },
    { type: 'unlock', t: at(16, 7) },
    { type: 'lock', t: at(16, 7, 20) },
    { type: 'off', t: at(16, 7, 20) },
    { type: 'on', t: at(15, 7) },
    { type: 'unlock', t: at(15, 7) },
    { type: 'lock', t: at(15, 7, 20) },
    { type: 'off', t: at(15, 7, 20) },
  ];
  await runAutoChecks(db, fakeIntegrations(busy), settings, { now: at(16, 9) });
  expect(mockSetAuto).not.toHaveBeenCalled();
});

it('skips days that already have a log (manual wins)', async () => {
  const manual: HabitLog = { id: 9, habitId: 1, date: '2026-11-15', value: 0, source: 'manual', updatedAt: 0 };
  mockLogs.mockResolvedValue([manual]);
  await runAutoChecks(db, fakeIntegrations(), settings, { now: at(16, 9) });
  expect(mockSetAuto.mock.calls.map((c) => c[2])).toEqual(['2026-11-16']);
});

it('does nothing (and reads nothing) when the sources are unsupported, e.g. Expo Go', async () => {
  const stub = createUnsupportedIntegrations('expo_go');
  const spy = jest.spyOn(stub.sleep, 'readSleep');
  await runAutoChecks(db, stub, settings, { now: at(16, 9) });
  expect(spy).not.toHaveBeenCalled();
  expect(mockSetAuto).not.toHaveBeenCalled();
});

it('does not touch the sources when no habit has an auto rule', async () => {
  mockHabits.mockResolvedValue([{ ...habit, autoRule: null }]);
  const fake = fakeIntegrations();
  await runAutoChecks(db, fake, settings, { now: at(16, 9) });
  expect(fake.reads).toEqual({ sleep: 0, screen: 0 });
});

it('reads sleep once per day even with several auto habits', async () => {
  mockHabits.mockResolvedValue([habit, { ...habit, id: 2 }]);
  const fake = fakeIntegrations();
  await runAutoChecks(db, fake, settings, { now: at(16, 9) });
  expect(fake.reads.sleep).toBe(2); // yesterday + today
  expect(mockSetAuto).toHaveBeenCalledTimes(4);
});
