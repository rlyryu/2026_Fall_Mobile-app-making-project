/**
 * Device data sources for auto checks. Implementations must keep everything on the device:
 * no network calls and no logging of sleep or screen data.
 */
import type { ScreenEvent, SleepSession } from '@/lib/wake-screen';

/** Why a source can't be used in this build at all. */
export type UnsupportedReason = 'expo_go' | 'platform' | 'not_built';

export type IntegrationStatus =
  /** Not in this build (Expo Go, not Android, or native module missing). Nothing the user can do in-app. */
  | { state: 'unsupported'; reason: UnsupportedReason }
  /** Supported but the provider isn't usable (e.g. Health Connect not installed / needs update). */
  | { state: 'unavailable' }
  | { state: 'needs_permission' }
  /** `simulated`: the fake modules stand in for Health Connect / usage access (class version). */
  | { state: 'ready'; simulated?: boolean };

export interface SleepSource {
  status(): Promise<IntegrationStatus>;
  /** Shows the system permission UI (Health Connect). Resolves to the status afterwards. */
  requestAccess(): Promise<IntegrationStatus>;
  /** Sleep sessions overlapping `[from, to]` (epoch ms), or null when not readable. */
  readSleep(from: number, to: number): Promise<SleepSession[] | null>;
}

export interface ScreenSource {
  status(): Promise<IntegrationStatus>;
  /** Opens Settings > Usage access (the result is only known when the app comes back). */
  requestAccess(): Promise<IntegrationStatus>;
  /** Screen/lock events in `[from, to]` (epoch ms), or null when not readable. */
  readScreenEvents(from: number, to: number): Promise<ScreenEvent[] | null>;
}

export interface Integrations {
  sleep: SleepSource;
  screen: ScreenSource;
}

export const isReady = (s: IntegrationStatus) => s.state === 'ready';
