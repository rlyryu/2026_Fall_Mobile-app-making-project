/**
 * Demo overrides for simulated days (in memory; cleared when the app restarts).
 * The auto-check screen's simulation panel writes here; the fake modules read it.
 */
import { useSyncExternalStore } from 'react';

import type { ISODate } from '@/lib/types';

import { type DayScenario, defaultScenario } from './scenario';

const overrides = new Map<ISODate, DayScenario>();
const listeners = new Set<() => void>();
let version = 0;

const emit = () => {
  version++;
  listeners.forEach((l) => l());
};

export function getScenario(date: ISODate): DayScenario {
  return overrides.get(date) ?? defaultScenario(date);
}

export function getOverride(date: ISODate): DayScenario | undefined {
  return overrides.get(date);
}

export function setOverride(date: ISODate, scenario: DayScenario | null): void {
  if (scenario) overrides.set(date, scenario);
  else overrides.delete(date);
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Re-renders when an override changes; returns a version number to use as a dependency. */
export function useSimulationVersion(): number {
  return useSyncExternalStore(subscribe, () => version);
}
