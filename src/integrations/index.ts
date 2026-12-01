import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import { createSimulatedIntegrations } from './simulated';
import type { Integrations, UnsupportedReason } from './types';

export * from './types';

/**
 * Why the real native sources can't be used here, or null when they could be.
 * Expo Go doesn't contain our native modules, so it must never try to load them.
 */
export function getUnsupportedReason(): UnsupportedReason | null {
  if (Platform.OS !== 'android') return 'platform';
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return 'expo_go';
  return 'not_built'; // until the real modules are added (see docs/auto-check-native.md)
}

let cached: Integrations | null = null;

/**
 * The device data sources for this build.
 *
 * Class version: always the simulated sources (fake Health Connect + fake usage events), which
 * return the same shapes as the real modules and go through the same adapters.
 *
 * Real version (development build): when `getUnsupportedReason()` is null, load the real
 * implementation lazily here with `require(...)` — never a top-level import, so Expo Go can't
 * crash on a missing native module. See docs/auto-check-native.md.
 */
export function getIntegrations(): Integrations {
  cached ??= createSimulatedIntegrations();
  return cached;
}
