/**
 * "Don't look at the phone right after waking up" evaluation. Pure functions only.
 *
 * Times here are instants (epoch ms) from sleep records and Android usage events. They are
 * turned into a calendar day only through `getLogicalDate`, so `dayStartHour` and DST are
 * handled the same way as everywhere else.
 */
import type { WakeScreenRule } from './auto-rule';
import { getLogicalDate } from './date';
import type { ISODate } from './types';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** How far before the wake-up time screen events should be fetched (to know the state at wake). */
export const SCREEN_LOOKBACK_MS = 12 * HOUR;

/** One sleep session (e.g. a Health Connect SleepSessionRecord), as instants. */
export interface SleepSession {
  start: number;
  end: number;
}

/**
 * Screen/lock events (Android UsageEvents):
 * on = SCREEN_INTERACTIVE, off = SCREEN_NON_INTERACTIVE, unlock = KEYGUARD_HIDDEN,
 * lock = KEYGUARD_SHOWN, shutdown = DEVICE_SHUTDOWN, startup = DEVICE_STARTUP.
 */
export type ScreenEventType = 'on' | 'off' | 'unlock' | 'lock' | 'shutdown' | 'startup';

export interface ScreenEvent {
  type: ScreenEventType;
  t: number;
}

export interface Interval {
  start: number;
  end: number;
}

// ---------------------------------------------------------------------------
// Wake-up time
// ---------------------------------------------------------------------------

/**
 * Merges sessions whose gap is at most `mergeGapMs` (waking up briefly in the night).
 * Invalid sessions (end <= start) are dropped. Result is sorted by start.
 */
export function mergeSleepSessions(sessions: readonly SleepSession[], mergeGapMs: number): SleepSession[] {
  const sorted = sessions.filter((s) => s.end > s.start).sort((a, b) => a.start - b.start);
  const out: SleepSession[] = [];
  for (const s of sorted) {
    const last = out[out.length - 1];
    if (last && s.start - last.end <= mergeGapMs) last.end = Math.max(last.end, s.end);
    else out.push({ ...s });
  }
  return out;
}

/**
 * Wake-up time for logical day `date`: the end of the longest main sleep that ends on that
 * logical day. Sessions are merged first (`mergeGapMin`); blocks shorter than
 * `mainSleepMinHours` (real elapsed time, so DST can't stretch them) are naps and ignored.
 * Ties go to the later block. `null` when there is no main sleep.
 */
export function getWakeTime(
  sessions: readonly SleepSession[],
  date: ISODate,
  dayStartHour: number,
  rule: Pick<WakeScreenRule, 'mainSleepMinHours' | 'mergeGapMin'>,
): number | null {
  const blocks = mergeSleepSessions(sessions, rule.mergeGapMin * MINUTE).filter(
    (b) =>
      b.end - b.start >= rule.mainSleepMinHours * HOUR &&
      getLogicalDate(new Date(b.end), dayStartHour) === date,
  );
  let best: SleepSession | null = null;
  for (const b of blocks) {
    const len = b.end - b.start;
    if (!best || len > best.end - best.start || (len === best.end - best.start && b.end > best.end)) best = b;
  }
  return best ? best.end : null;
}

// ---------------------------------------------------------------------------
// Screen time
// ---------------------------------------------------------------------------

/**
 * Turns the event stream into "counted" intervals: screen on, and (unless `countLockScreen`)
 * unlocked. Before the first event the screen is assumed off and locked. Repeated events are
 * harmless (on while on is ignored). A shutdown ends any open interval; a startup starts off and
 * locked. An interval still open at the end runs until `observedUntil` (the time events were
 * fetched up to), so "on without a matching off" means "still on".
 */
export function getCountedIntervals(
  events: readonly ScreenEvent[],
  observedUntil: number,
  countLockScreen: boolean,
): Interval[] {
  const sorted = [...events].sort((a, b) => a.t - b.t);
  const out: Interval[] = [];
  let screenOn = false;
  let unlocked = false;
  let openSince: number | null = null;

  const counting = () => screenOn && (countLockScreen || unlocked);
  const update = (t: number) => {
    if (counting()) {
      if (openSince === null) openSince = t;
    } else if (openSince !== null) {
      if (t > openSince) out.push({ start: openSince, end: t });
      openSince = null;
    }
  };

  for (const e of sorted) {
    if (e.t > observedUntil) break;
    switch (e.type) {
      case 'on':
        screenOn = true;
        break;
      case 'off':
        screenOn = false;
        break;
      case 'unlock':
        unlocked = true;
        break;
      case 'lock':
        unlocked = false;
        break;
      case 'shutdown':
      case 'startup':
        screenOn = false;
        unlocked = false;
        break;
    }
    update(e.t);
  }
  if (openSince !== null && observedUntil > openSince) out.push({ start: openSince, end: observedUntil });
  return out;
}

/** Total overlap of `intervals` with `[from, to)`, skipping intervals shorter than `minLengthMs`. */
export function sumClipped(intervals: readonly Interval[], from: number, to: number, minLengthMs: number): number {
  let total = 0;
  for (const i of intervals) {
    if (i.end - i.start < minLengthMs) continue;
    const start = Math.max(i.start, from);
    const end = Math.min(i.end, to);
    if (end > start) total += end - start;
  }
  return total;
}

// ---------------------------------------------------------------------------
// Evaluation
// ---------------------------------------------------------------------------

export type RuleResult = 'met' | 'not_met' | 'pending' | 'no_data';

export interface WakeScreenInput {
  rule: WakeScreenRule;
  date: ISODate;
  dayStartHour: number;
  sleep: readonly SleepSession[];
  /**
   * Screen events from at least `wake - SCREEN_LOOKBACK_MS` up to `now`.
   * `null` = not available (no usage access, device not unlocked since boot, Expo Go...).
   */
  screen: readonly ScreenEvent[] | null;
  now: number;
}

export interface WakeScreenEvaluation {
  result: RuleResult;
  /** Wake-up time, when known. */
  wake: number | null;
  /** End of the checked window, when known. */
  windowEnd: number | null;
  /** Counted screen time inside the window (ms), when evaluated. */
  screenMs: number | null;
}

/**
 * - no main sleep for `date` -> `no_data`
 * - window `[wake, wake + windowMin)` not over yet -> `pending`
 * - no screen data, or no events at all (can't tell "unused" from "missing") -> `no_data`
 * - counted screen time < maxScreenMin -> `met`, otherwise `not_met` (exactly the limit fails)
 */
export function evaluateWakeScreen(input: WakeScreenInput): WakeScreenEvaluation {
  const { rule, date, dayStartHour, sleep, screen, now } = input;
  const wake = getWakeTime(sleep, date, dayStartHour, rule);
  if (wake === null) return { result: 'no_data', wake: null, windowEnd: null, screenMs: null };

  const windowEnd = wake + rule.windowMin * MINUTE;
  if (now < windowEnd) return { result: 'pending', wake, windowEnd, screenMs: null };
  if (screen === null || screen.length === 0) return { result: 'no_data', wake, windowEnd, screenMs: null };

  const intervals = getCountedIntervals(screen, now, rule.countLockScreen);
  const screenMs = sumClipped(intervals, wake, windowEnd, rule.minIntervalSec * 1000);
  return {
    result: screenMs < rule.maxScreenMin * MINUTE ? 'met' : 'not_met',
    wake,
    windowEnd,
    screenMs,
  };
}
