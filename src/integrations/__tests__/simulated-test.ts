import type { SQLiteDatabase } from 'expo-sqlite';

import { listHabitsActiveBetween } from '@/db/habits';
import { listLogsInRange, setAutoLog } from '@/db/logs';
import { DEFAULT_WAKE_SCREEN_RULE } from '@/lib/auto-rule';
import type { Habit, ISODate } from '@/lib/types';

import { sleepRecordsToSessions, UsageEventType, usageEventsToScreenEvents } from '../native-shapes';
import { runAutoChecks } from '../run-auto-checks';
import { createSimulatedIntegrations } from '../simulated';
import { type DayScenario, defaultScenario, hashString, simulatedSleepRecords, simulatedUsageEvents } from '../simulated/scenario';

jest.mock('@/db/habits', () => ({ listHabitsActiveBetween: jest.fn() }));
jest.mock('@/db/logs', () => ({ listLogsInRange: jest.fn(), setAutoLog: jest.fn() }));

const at = (d: number, h: number, mi = 0) => new Date(2026, 10, d, h, mi).getTime();
const MIN = 60_000;

describe('adapters (shared with the real modules)', () => {
  it('maps Health Connect sleep records to sessions and drops bad ones', () => {
    expect(
      sleepRecordsToSessions([
        { startTime: '2026-11-16T04:00:00.000Z', endTime: '2026-11-16T12:00:00.000Z' },
        { startTime: 'garbage', endTime: '2026-11-16T12:00:00.000Z' },
        { startTime: '2026-11-16T12:00:00.000Z', endTime: '2026-11-16T11:00:00.000Z' },
      ]),
    ).toEqual([{ start: Date.UTC(2026, 10, 16, 4), end: Date.UTC(2026, 10, 16, 12) }]);
  });

  it('maps usage event types, ignores others, sorts by time', () => {
    expect(
      usageEventsToScreenEvents([
        { eventType: UsageEventType.SCREEN_NON_INTERACTIVE, timeStamp: 30 },
        { eventType: 1, timeStamp: 15 }, // ACTIVITY_RESUMED: not ours
        { eventType: UsageEventType.SCREEN_INTERACTIVE, timeStamp: 10 },
        { eventType: UsageEventType.KEYGUARD_HIDDEN, timeStamp: 12 },
        { eventType: UsageEventType.KEYGUARD_SHOWN, timeStamp: 29 },
        { eventType: UsageEventType.DEVICE_SHUTDOWN, timeStamp: 40 },
        { eventType: UsageEventType.DEVICE_STARTUP, timeStamp: 50 },
      ]).map((e) => e.type),
    ).toEqual(['on', 'unlock', 'lock', 'off', 'shutdown', 'startup']);
  });
});

describe('simulated scenario', () => {
  it('is deterministic per date and within the documented ranges', () => {
    expect(defaultScenario('2026-11-16')).toEqual(defaultScenario('2026-11-16'));
    expect(hashString('2026-11-16')).not.toBe(hashString('2026-11-17'));
    for (let d = 1; d <= 30; d++) {
      const date = `2026-11-${String(d).padStart(2, '0')}` as ISODate;
      const s = defaultScenario(date);
      const wake = new Date(s.wake ?? 0);
      const minutes = wake.getHours() * 60 + wake.getMinutes();
      expect(minutes).toBeGreaterThanOrEqual(6 * 60 + 30);
      expect(minutes).toBeLessThanOrEqual(7 * 60 + 30);
      expect(s.sleepHours).toBeGreaterThanOrEqual(6.5);
      expect(s.sleepHours).toBeLessThanOrEqual(8);
    }
  });

  const fixed: DayScenario = { wake: at(16, 7), sleepHours: 8, screenMinAfterWake: 3, lockScreenOnly: false, nap: true };

  it('sleep records: only finished sessions, like a real sync', () => {
    const before = simulatedSleepRecords(at(15, 0), at(17, 0), at(16, 6), () => fixed);
    expect(before.some((r) => Date.parse(r.endTime) === at(16, 7))).toBe(false);
    const after = simulatedSleepRecords(at(15, 0), at(17, 0), at(16, 20), () => fixed);
    expect(after.some((r) => Date.parse(r.endTime) === at(16, 7))).toBe(true);
  });

  it('usage events never come from the future', () => {
    const events = simulatedUsageEvents(at(15, 0), at(17, 0), at(16, 7, 3), () => fixed);
    expect(events.every((e) => e.timeStamp <= at(16, 7, 3))).toBe(true);
  });
});

describe('simulated integrations end to end (same path as the real modules)', () => {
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
  const db = {} as SQLiteDatabase;
  const settings = { dayStartHour: 0, weekStart: 'sun' as const };

  beforeEach(() => {
    jest.resetAllMocks();
    (listHabitsActiveBetween as jest.Mock).mockResolvedValue([habit]);
    (listLogsInRange as jest.Mock).mockResolvedValue([]);
  });

  const run = async (today: DayScenario) => {
    const now = at(16, 9);
    const integrations = createSimulatedIntegrations({
      now: () => now,
      scenarioFor: (date) =>
        date === '2026-11-16' ? today : { ...defaultScenario(date), wake: null }, // yesterday: no data
    });
    await runAutoChecks(db, integrations, settings, { now });
    return (setAutoLog as jest.Mock).mock.calls.map((c) => c[2]);
  };

  const base: DayScenario = { wake: at(16, 7), sleepHours: 7.5, screenMinAfterWake: 0, lockScreenOnly: false, nap: true };

  it('no phone after waking -> auto check', async () => {
    expect(await run(base)).toEqual(['2026-11-16']);
  });

  it('3 min of use -> still met; 7 min -> not met', async () => {
    expect(await run({ ...base, screenMinAfterWake: 3 })).toEqual(['2026-11-16']);
    jest.clearAllMocks();
    expect(await run({ ...base, screenMinAfterWake: 7 })).toEqual([]);
  });

  it('7 min only on the lock screen (alarm) -> met with the default rule', async () => {
    expect(await run({ ...base, screenMinAfterWake: 7, lockScreenOnly: true })).toEqual(['2026-11-16']);
  });

  it('no sleep record (sync delay) -> nothing written', async () => {
    expect(await run({ ...base, wake: null })).toEqual([]);
  });

  it('a nap later in the day does not move the wake-up time', async () => {
    // Nap ends 7 h after waking; if it were taken as the wake-up, the window would still be open.
    expect(await run({ ...base, nap: true, screenMinAfterWake: 7 })).toEqual([]);
  });

  it('morning phone use starts 2 minutes after waking', () => {
    const ev = simulatedUsageEvents(at(16, 6), at(16, 9), at(16, 9), () => ({ ...base, screenMinAfterWake: 3 }));
    const on = ev.find((e) => e.eventType === UsageEventType.SCREEN_INTERACTIVE && e.timeStamp > at(16, 7));
    expect(on?.timeStamp).toBe(at(16, 7) + 2 * MIN);
  });
});
