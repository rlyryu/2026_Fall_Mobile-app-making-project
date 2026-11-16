import { DEFAULT_WAKE_SCREEN_RULE, parseAutoRule, serializeAutoRule, type WakeScreenRule } from '../auto-rule';
import {
  evaluateWakeScreen,
  getCountedIntervals,
  getWakeTime,
  mergeSleepSessions,
  type ScreenEvent,
  type SleepSession,
  sumClipped,
  type WakeScreenInput,
} from '../wake-screen';

/** Local wall-clock time -> epoch ms (tests run in America/New_York). */
const at = (y: number, mo: number, d: number, h: number, mi = 0, s = 0) =>
  new Date(y, mo - 1, d, h, mi, s).getTime();
const MIN = 60_000;
const rule = DEFAULT_WAKE_SCREEN_RULE; // 30 min window, < 5 min, ignore < 10 s, unlocked only

const sleep = (start: number, end: number): SleepSession => ({ start, end });
const ev = (type: ScreenEvent['type'], t: number): ScreenEvent => ({ type, t });
/** A normal "used the phone" stretch: screen on + unlock, then lock + off. */
const use = (from: number, to: number): ScreenEvent[] => [
  ev('on', from),
  ev('unlock', from + 1000),
  ev('lock', to),
  ev('off', to),
];

// ---------------------------------------------------------------------------

describe('getWakeTime', () => {
  it('sleep crossing midnight belongs to the day it ends on', () => {
    const s = [sleep(at(2026, 11, 15, 23), at(2026, 11, 16, 7))];
    expect(getWakeTime(s, '2026-11-16', 0, rule)).toBe(at(2026, 11, 16, 7));
    expect(getWakeTime(s, '2026-11-15', 0, rule)).toBeNull();
  });

  it('ignores naps (shorter than mainSleepMinHours), even several', () => {
    const s = [
      sleep(at(2026, 11, 16, 13), at(2026, 11, 16, 14)),
      sleep(at(2026, 11, 16, 0, 30), at(2026, 11, 16, 6, 45)),
      sleep(at(2026, 11, 16, 16), at(2026, 11, 16, 16, 40)),
    ];
    expect(getWakeTime(s, '2026-11-16', 0, rule)).toBe(at(2026, 11, 16, 6, 45));
  });

  it('a day with only naps has no wake time', () => {
    const s = [sleep(at(2026, 11, 16, 13), at(2026, 11, 16, 15))];
    expect(getWakeTime(s, '2026-11-16', 0, rule)).toBeNull();
  });

  it('merges a brief wake-up in the night into one sleep (gap <= 30 min)', () => {
    const s = [sleep(at(2026, 11, 15, 23), at(2026, 11, 16, 3)), sleep(at(2026, 11, 16, 3, 20), at(2026, 11, 16, 7))];
    expect(getWakeTime(s, '2026-11-16', 0, rule)).toBe(at(2026, 11, 16, 7));
  });

  it('a longer gap splits the night: the longest block wins', () => {
    const s = [sleep(at(2026, 11, 15, 23), at(2026, 11, 16, 3)), sleep(at(2026, 11, 16, 4), at(2026, 11, 16, 7))];
    expect(getWakeTime(s, '2026-11-16', 0, rule)).toBe(at(2026, 11, 16, 3));
  });

  it('respects dayStartHour: waking before it belongs to the previous logical day', () => {
    const early = [sleep(at(2026, 11, 15, 22), at(2026, 11, 16, 3, 30))];
    expect(getWakeTime(early, '2026-11-15', 4, rule)).toBe(at(2026, 11, 16, 3, 30));
    expect(getWakeTime(early, '2026-11-16', 4, rule)).toBeNull();
    const normal = [sleep(at(2026, 11, 15, 23), at(2026, 11, 16, 7))];
    expect(getWakeTime(normal, '2026-11-16', 4, rule)).toBe(at(2026, 11, 16, 7));
  });

  it('drops invalid sessions (end <= start)', () => {
    expect(mergeSleepSessions([sleep(5, 5), sleep(9, 3)], 0)).toEqual([]);
  });
});

const runsInNewYork =
  new Date(2026, 0, 15).getTimezoneOffset() === 300 && new Date(2026, 6, 15).getTimezoneOffset() === 240;

(runsInNewYork ? describe : describe.skip)('DST (America/New_York)', () => {
  it('spring forward: sleep length is real elapsed time, not wall-clock', () => {
    // 2026-03-08 02:00 -> 03:00. 23:30 -> 03:00 looks like 3.5 h but is 2.5 h: a nap.
    const s = [sleep(at(2026, 3, 7, 23, 30), at(2026, 3, 8, 3))];
    expect(getWakeTime(s, '2026-03-08', 0, rule)).toBeNull();
    const longer = [sleep(at(2026, 3, 7, 23), at(2026, 3, 8, 7))];
    expect(getWakeTime(longer, '2026-03-08', 0, rule)).toBe(at(2026, 3, 8, 7));
  });

  it('fall back: the 30-minute window is 30 real minutes', () => {
    // 2026-11-01 02:00 -> 01:00. Wake at 01:45 (EDT); window ends 30 real minutes later.
    const wake = new Date('2026-11-01T01:45:00-04:00').getTime();
    const input: WakeScreenInput = {
      rule,
      date: '2026-11-01',
      dayStartHour: 0,
      sleep: [sleep(wake - 7 * 60 * MIN, wake)],
      screen: [...use(wake + 26 * MIN, wake + 40 * MIN)], // 4 min inside the window
      now: wake + 3 * 60 * MIN,
    };
    const r = evaluateWakeScreen(input);
    expect(r.windowEnd).toBe(wake + 30 * MIN);
    expect(r.screenMs).toBe(4 * MIN - 1000); // counted from the unlock, 1 s after screen on
    expect(r.result).toBe('met');
  });
});

// ---------------------------------------------------------------------------

describe('getCountedIntervals / sumClipped', () => {
  const t0 = at(2026, 11, 16, 7);

  it('counts only unlocked screen time by default; lock-screen glances are excluded', () => {
    const events = [ev('on', t0), ev('off', t0 + 2 * MIN)]; // alarm dismissed on the lock screen
    expect(getCountedIntervals(events, t0 + 60 * MIN, false)).toEqual([]);
    expect(getCountedIntervals(events, t0 + 60 * MIN, true)).toEqual([{ start: t0, end: t0 + 2 * MIN }]);
  });

  it('clips a stretch that straddles the window start or end', () => {
    const intervals = [
      { start: t0 - 10 * MIN, end: t0 + 3 * MIN },
      { start: t0 + 28 * MIN, end: t0 + 40 * MIN },
    ];
    expect(sumClipped(intervals, t0, t0 + 30 * MIN, 0)).toBe(5 * MIN);
  });

  it('an "on" without a matching "off" runs until observedUntil', () => {
    const events = [ev('on', t0 + 25 * MIN), ev('unlock', t0 + 25 * MIN)];
    expect(getCountedIntervals(events, t0 + 50 * MIN, false)).toEqual([{ start: t0 + 25 * MIN, end: t0 + 50 * MIN }]);
  });

  it('an "off" without a prior "on" and repeated events are harmless', () => {
    const events = [ev('off', t0), ev('on', t0 + MIN), ev('on', t0 + 2 * MIN), ev('unlock', t0 + MIN), ev('off', t0 + 3 * MIN), ev('off', t0 + 4 * MIN)];
    expect(getCountedIntervals(events, t0 + 10 * MIN, false)).toEqual([{ start: t0 + MIN, end: t0 + 3 * MIN }]);
  });

  it('a shutdown ends an open stretch; startup begins off and locked', () => {
    const events = [ev('on', t0), ev('unlock', t0), ev('shutdown', t0 + 2 * MIN), ev('startup', t0 + 5 * MIN)];
    expect(getCountedIntervals(events, t0 + 10 * MIN, false)).toEqual([{ start: t0, end: t0 + 2 * MIN }]);
  });

  it('ignores stretches shorter than minIntervalSec (measured before clipping)', () => {
    const intervals = [
      { start: t0 + MIN, end: t0 + MIN + 8000 }, // 8 s glance: ignored
      { start: t0 - 5 * MIN, end: t0 + 5000 }, // long use ending 5 s into the window: counted
    ];
    expect(sumClipped(intervals, t0, t0 + 30 * MIN, 10_000)).toBe(5000);
  });
});

// ---------------------------------------------------------------------------

describe('evaluateWakeScreen', () => {
  const wake = at(2026, 11, 16, 7);
  const base: WakeScreenInput = {
    rule,
    date: '2026-11-16',
    dayStartHour: 0,
    sleep: [sleep(at(2026, 11, 15, 23), wake)],
    screen: [...use(at(2026, 11, 15, 22), at(2026, 11, 15, 22, 50))], // used before bed only
    now: at(2026, 11, 16, 9),
  };
  /** Screen used from the moment of waking for `ms` (counted from the unlock). */
  const usedFor = (ms: number) => [ev('on', wake), ev('unlock', wake), ev('lock', wake + ms), ev('off', wake + ms)];

  it('met: no screen use in the window', () => {
    expect(evaluateWakeScreen(base)).toMatchObject({ result: 'met', wake, windowEnd: wake + 30 * MIN, screenMs: 0 });
  });

  it('exactly 5 minutes is not met; just under is met', () => {
    expect(evaluateWakeScreen({ ...base, screen: usedFor(5 * MIN) }).result).toBe('not_met');
    expect(evaluateWakeScreen({ ...base, screen: usedFor(5 * MIN - 1000) }).result).toBe('met');
  });

  it('screen use split across the window boundary only counts the inside part', () => {
    const screen = [...use(wake + 27 * MIN, wake + 45 * MIN)]; // 3 min inside (minus 1 s to unlock)
    expect(evaluateWakeScreen({ ...base, screen }).result).toBe('met');
  });

  it('pending until the window is over', () => {
    expect(evaluateWakeScreen({ ...base, now: wake + 29 * MIN }).result).toBe('pending');
    expect(evaluateWakeScreen({ ...base, now: wake + 30 * MIN }).result).toBe('met');
  });

  it('screen still on (no "off" yet) counts up to now', () => {
    const screen = [ev('on', wake + 20 * MIN), ev('unlock', wake + 20 * MIN)];
    expect(evaluateWakeScreen({ ...base, screen, now: wake + 31 * MIN })).toMatchObject({
      result: 'not_met',
      screenMs: 10 * MIN,
    });
  });

  it('no_data: no sleep record, no screen access, or no events at all', () => {
    expect(evaluateWakeScreen({ ...base, sleep: [] }).result).toBe('no_data');
    expect(evaluateWakeScreen({ ...base, screen: null }).result).toBe('no_data');
    expect(evaluateWakeScreen({ ...base, screen: [] }).result).toBe('no_data');
  });

  it('counting the lock screen is a parameter', () => {
    const screen = [ev('on', wake), ev('off', wake + 6 * MIN)]; // alarm left ringing on the lock screen
    expect(evaluateWakeScreen({ ...base, screen }).result).toBe('met');
    expect(evaluateWakeScreen({ ...base, screen, rule: { ...rule, countLockScreen: true } }).result).toBe('not_met');
  });
});

// ---------------------------------------------------------------------------

describe('parseAutoRule', () => {
  it('round-trips the default rule', () => {
    expect(parseAutoRule(serializeAutoRule(DEFAULT_WAKE_SCREEN_RULE))).toEqual(DEFAULT_WAKE_SCREEN_RULE);
    expect(serializeAutoRule(null)).toBeNull();
  });

  it('fills missing fields with defaults', () => {
    expect(parseAutoRule('{"kind":"wake_screen","windowMin":45}')).toEqual({ ...DEFAULT_WAKE_SCREEN_RULE, windowMin: 45 });
  });

  it.each([
    [null],
    [''],
    ['not json'],
    ['[]'],
    ['{"kind":"other"}'],
    ['{"kind":"wake_screen","windowMin":0}'],
    ['{"kind":"wake_screen","windowMin":10,"maxScreenMin":20}'], // limit longer than the window
    ['{"kind":"wake_screen","countLockScreen":"no"}'],
  ])('%p -> null', (json) => {
    expect(parseAutoRule(json)).toBeNull();
  });

  it('accepts a custom valid rule', () => {
    const custom: WakeScreenRule = { ...DEFAULT_WAKE_SCREEN_RULE, windowMin: 60, maxScreenMin: 10, countLockScreen: true };
    expect(parseAutoRule(JSON.stringify(custom))).toEqual(custom);
  });
});
