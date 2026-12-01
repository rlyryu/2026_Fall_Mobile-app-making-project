/**
 * Simulated days for the class version (no Samsung Health / usage access in Expo Go).
 * Pure and deterministic: the same date always gives the same night, so results are reproducible.
 * A day can be overridden (the demo panel sets "today").
 */
import { addDays, compareISODate, formatISODate, parseISODate } from '@/lib/date';
import type { ISODate } from '@/lib/types';

import { type HealthConnectSleepRecord, type RawUsageEvent, UsageEventType as E } from '../native-shapes';

const MIN = 60_000;
const HOUR = 60 * MIN;

export interface DayScenario {
  /** Wake-up instant (end of the main sleep), or null = no sleep record (e.g. sync delay). */
  wake: number | null;
  sleepHours: number;
  /** Phone use starting 2 min after waking, in minutes (0 = none). */
  screenMinAfterWake: number;
  /** true: that use stays on the lock screen (never unlocked), e.g. snoozing the alarm. */
  lockScreenOnly: boolean;
  /** An afternoon nap (exercises the nap rule). */
  nap: boolean;
}

/** FNV-1a: tiny stable hash so each date gets its own fixed numbers. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

const SCREEN_CHOICES = [0, 0, 2, 4, 7, 12] as const;

/** The built-in night for `date`: wake 06:30–07:30, 6.5–8 h of sleep, varied morning phone use. */
export function defaultScenario(date: ISODate): DayScenario {
  const h = hashString(date);
  const d = parseISODate(date);
  const wakeMinutes = 6 * 60 + 30 + (h % 61);
  return {
    wake: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, wakeMinutes).getTime(),
    sleepHours: 6.5 + ((h >>> 8) % 4) * 0.5,
    screenMinAfterWake: SCREEN_CHOICES[(h >>> 12) % SCREEN_CHOICES.length],
    lockScreenOnly: (h >>> 20) % 4 === 0,
    nap: (h >>> 24) % 3 === 0,
  };
}

/** Calendar dates whose (simulated) night could touch `[from, to]`. */
function datesCovering(from: number, to: number): ISODate[] {
  const first = addDays(formatISODate(new Date(from)), -1);
  const last = addDays(formatISODate(new Date(to)), 1);
  const out: ISODate[] = [];
  for (let d = first; compareISODate(d, last) <= 0; d = addDays(d, 1)) out.push(d);
  return out;
}

// Health Connect returns instants as ISO strings; these are instants, not calendar dates.
const iso = (ms: number) => new Date(ms).toISOString();

/** Sleep records like Health Connect would return: overlapping `[from, to]` and already over at `now`. */
export function simulatedSleepRecords(
  from: number,
  to: number,
  now: number,
  scenarioFor: (date: ISODate) => DayScenario,
): HealthConnectSleepRecord[] {
  const out: HealthConnectSleepRecord[] = [];
  for (const date of datesCovering(from, to)) {
    const s = scenarioFor(date);
    if (s.wake === null) continue;
    const sessions: [number, number][] = [[s.wake - s.sleepHours * HOUR, s.wake]];
    if (s.nap) sessions.push([s.wake + 7 * HOUR, s.wake + 7 * HOUR + 40 * MIN]);
    for (const [start, end] of sessions) {
      if (end <= now && end >= from && start <= to) {
        out.push({ startTime: iso(start), endTime: iso(end), title: 'Simulated', stages: [] });
      }
    }
  }
  return out.sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
}

/** Raw usage events like UsageStatsManager.queryEvents would return, within `[from, to]` and up to `now`. */
export function simulatedUsageEvents(
  from: number,
  to: number,
  now: number,
  scenarioFor: (date: ISODate) => DayScenario,
): RawUsageEvent[] {
  const out: RawUsageEvent[] = [];
  const phoneSession = (start: number, minutes: number, unlock: boolean) => {
    const end = start + minutes * MIN;
    out.push({ eventType: E.SCREEN_INTERACTIVE, timeStamp: start });
    if (unlock) out.push({ eventType: E.KEYGUARD_HIDDEN, timeStamp: start + 5000 });
    out.push({ eventType: E.KEYGUARD_SHOWN, timeStamp: end });
    out.push({ eventType: E.SCREEN_NON_INTERACTIVE, timeStamp: end });
  };

  for (const date of datesCovering(from, to)) {
    const s = scenarioFor(date);
    // With no sleep record, still simulate a normal phone day so screen data exists.
    const wake = s.wake ?? defaultScenario(date).wake ?? 0;
    const sleepStart = wake - s.sleepHours * HOUR;
    phoneSession(sleepStart - 40 * MIN, 30, true); // scrolling in bed
    if (s.screenMinAfterWake > 0) phoneSession(wake + 2 * MIN, s.screenMinAfterWake, !s.lockScreenOnly);
    phoneSession(wake + 60 * MIN, 20, true); // later in the morning, outside the window
    phoneSession(wake + 6 * HOUR, 45, true); // afternoon
  }
  return out
    .filter((e) => e.timeStamp >= from && e.timeStamp <= to && e.timeStamp <= now)
    .sort((a, b) => a.timeStamp - b.timeStamp);
}
