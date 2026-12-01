/**
 * The shapes the real native sources return, and pure adapters to the app's types.
 * Both the simulated modules (Expo Go / class version) and the real ones (development build:
 * `react-native-health-connect`, local `modules/screen-events`) produce these shapes, so the
 * adapters below are shared and swapping the source changes nothing else.
 */
import type { ScreenEvent, ScreenEventType, SleepSession } from '@/lib/wake-screen';

/** Subset of Health Connect's SleepSessionRecord as returned by `readRecords('SleepSession', …)`. */
export interface HealthConnectSleepRecord {
  /** Instant, ISO-8601 with offset/Z (e.g. "2026-11-16T07:02:00.000Z"). */
  startTime: string;
  endTime: string;
  startZoneOffset?: string;
  endZoneOffset?: string;
  title?: string;
  /** stage: 1 awake, 2 sleeping, 4 light, 5 deep, 6 rem, 7 awake in bed (androidx constants). */
  stages?: { startTime: string; endTime: string; stage: number }[];
}

export interface HealthConnectReadResult<T> {
  records: T[];
}

/** android.app.usage.UsageEvents.Event types we read. Anything else is ignored. */
export const UsageEventType = {
  SCREEN_INTERACTIVE: 15,
  SCREEN_NON_INTERACTIVE: 16,
  KEYGUARD_SHOWN: 17,
  KEYGUARD_HIDDEN: 18,
  DEVICE_SHUTDOWN: 26,
  DEVICE_STARTUP: 27,
} as const;

/** One raw usage event (only screen/lock/device types; no package names ever cross over). */
export interface RawUsageEvent {
  eventType: number;
  /** epoch ms */
  timeStamp: number;
}

/** HC sleep records -> sleep sessions (instants). Unparseable or empty records are dropped. */
export function sleepRecordsToSessions(records: readonly HealthConnectSleepRecord[]): SleepSession[] {
  const out: SleepSession[] = [];
  for (const r of records) {
    // These are instants with an explicit offset, not calendar dates, so Date.parse is exact.
    const start = Date.parse(r.startTime);
    const end = Date.parse(r.endTime);
    if (Number.isFinite(start) && Number.isFinite(end) && end > start) out.push({ start, end });
  }
  return out;
}

const TYPE_MAP: Record<number, ScreenEventType | undefined> = {
  [UsageEventType.SCREEN_INTERACTIVE]: 'on',
  [UsageEventType.SCREEN_NON_INTERACTIVE]: 'off',
  [UsageEventType.KEYGUARD_SHOWN]: 'lock',
  [UsageEventType.KEYGUARD_HIDDEN]: 'unlock',
  [UsageEventType.DEVICE_SHUTDOWN]: 'shutdown',
  [UsageEventType.DEVICE_STARTUP]: 'startup',
};

/** Raw usage events -> screen events, unknown types dropped, sorted by time. */
export function usageEventsToScreenEvents(events: readonly RawUsageEvent[]): ScreenEvent[] {
  const out: ScreenEvent[] = [];
  for (const e of events) {
    const type = TYPE_MAP[e.eventType];
    if (type && Number.isFinite(e.timeStamp)) out.push({ type, t: e.timeStamp });
  }
  return out.sort((a, b) => a.t - b.t);
}
