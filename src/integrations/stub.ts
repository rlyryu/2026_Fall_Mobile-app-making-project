import type { Integrations, IntegrationStatus, UnsupportedReason } from './types';

/** Used where the native modules can't exist (Expo Go, web, iOS): always "unsupported", never throws. */
export function createUnsupportedIntegrations(reason: UnsupportedReason): Integrations {
  const status: IntegrationStatus = { state: 'unsupported', reason };
  const get = async () => status;
  return {
    sleep: { status: get, requestAccess: get, readSleep: async () => null },
    screen: { status: get, requestAccess: get, readScreenEvents: async () => null },
  };
}
