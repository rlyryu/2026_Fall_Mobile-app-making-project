/**
 * Auto-check rules stored on a habit (`habits.auto_rule`, JSON). Pure: no React, DB or native code.
 *
 * Only one kind exists so far: `wake_screen` ("don't look at the phone right after waking up").
 * New kinds get their own `kind` value; unknown or invalid JSON parses to `null` (= manual habit).
 */

export interface WakeScreenRule {
  kind: 'wake_screen';
  /** Minutes after the wake-up time that are checked. */
  windowMin: number;
  /** Screen time in the window must be strictly less than this (minutes). */
  maxScreenMin: number;
  /** Screen-on stretches shorter than this (seconds, measured before clipping) are ignored. */
  minIntervalSec: number;
  /** false: only time with the phone unlocked counts (alarm/lock-screen glances don't). */
  countLockScreen: boolean;
  /** Sleep blocks shorter than this (hours) are naps and never define the wake-up time. */
  mainSleepMinHours: number;
  /** Sleep sessions separated by at most this many minutes are one sleep (woke up briefly). */
  mergeGapMin: number;
}

export type AutoRule = WakeScreenRule;
export type AutoRuleKind = AutoRule['kind'];

export const DEFAULT_WAKE_SCREEN_RULE: WakeScreenRule = {
  kind: 'wake_screen',
  windowMin: 30,
  maxScreenMin: 5,
  minIntervalSec: 10,
  countLockScreen: false,
  mainSleepMinHours: 3,
  mergeGapMin: 30,
};

const inRange = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

/** Validates a rule. Returns the problems (empty = valid). */
export function validateWakeScreenRule(rule: WakeScreenRule): string[] {
  const errors: string[] = [];
  if (!inRange(rule.windowMin, 1, 240) || !Number.isInteger(rule.windowMin)) errors.push('windowMin');
  if (!inRange(rule.maxScreenMin, 0, rule.windowMin)) errors.push('maxScreenMin');
  if (!inRange(rule.minIntervalSec, 0, 600)) errors.push('minIntervalSec');
  if (typeof rule.countLockScreen !== 'boolean') errors.push('countLockScreen');
  if (!inRange(rule.mainSleepMinHours, 0, 24)) errors.push('mainSleepMinHours');
  if (!inRange(rule.mergeGapMin, 0, 240)) errors.push('mergeGapMin');
  return errors;
}

/**
 * Parses the `auto_rule` column. Missing fields take their defaults (so older JSON keeps working);
 * an unknown kind, malformed JSON or an out-of-range value gives `null`.
 */
export function parseAutoRule(json: string | null | undefined): AutoRule | null {
  if (!json) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (obj.kind !== 'wake_screen') return null;

  const rule = { ...DEFAULT_WAKE_SCREEN_RULE };
  for (const key of Object.keys(DEFAULT_WAKE_SCREEN_RULE) as (keyof WakeScreenRule)[]) {
    if (key !== 'kind' && obj[key] !== undefined) (rule as Record<string, unknown>)[key] = obj[key];
  }
  return validateWakeScreenRule(rule).length === 0 ? rule : null;
}

/** JSON for the `auto_rule` column (`null` = manual habit). */
export function serializeAutoRule(rule: AutoRule | null): string | null {
  return rule === null ? null : JSON.stringify(rule);
}
