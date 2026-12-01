/**
 * Stand-ins for the two native modules, with the same call shapes:
 * - `FakeHealthConnect` mirrors the parts of `react-native-health-connect` we use.
 * - `FakeScreenEvents` mirrors the planned local module `modules/screen-events`.
 * Everything is generated on the device; nothing is sent anywhere.
 */
import type { ISODate } from '@/lib/types';

import type { HealthConnectReadResult, HealthConnectSleepRecord, RawUsageEvent } from '../native-shapes';
import { type DayScenario, simulatedSleepRecords, simulatedUsageEvents } from './scenario';

export interface TimeRangeFilter {
  operator: 'between';
  /** ISO instants, as react-native-health-connect expects. */
  startTime: string;
  endTime: string;
}

export interface FakeModuleOptions {
  now: () => number;
  scenarioFor: (date: ISODate) => DayScenario;
}

export function createFakeHealthConnect({ now, scenarioFor }: FakeModuleOptions) {
  return {
    /** Real: SdkAvailabilityStatus.SDK_AVAILABLE = 3. */
    getSdkStatus: async () => 3,
    initialize: async () => true,
    /** Real: shows the Health Connect permission UI. Simulated: always granted. */
    requestPermission: async (perms: { accessType: 'read'; recordType: 'SleepSession' }[]) => perms,
    getGrantedPermissions: async () => [{ accessType: 'read' as const, recordType: 'SleepSession' as const }],
    readRecords: async (
      recordType: 'SleepSession',
      { timeRangeFilter }: { timeRangeFilter: TimeRangeFilter },
    ): Promise<HealthConnectReadResult<HealthConnectSleepRecord>> => {
      const from = Date.parse(timeRangeFilter.startTime);
      const to = Date.parse(timeRangeFilter.endTime);
      return { records: simulatedSleepRecords(from, to, now(), scenarioFor) };
    },
  };
}

export function createFakeScreenEvents({ now, scenarioFor }: FakeModuleOptions) {
  return {
    hasUsageAccess: () => true,
    openUsageAccessSettings: () => {},
    /** Real: UsageStatsManager.queryEvents filtered to screen/lock/device types. */
    queryScreenEvents: async (beginMs: number, endMs: number): Promise<RawUsageEvent[]> =>
      simulatedUsageEvents(beginMs, endMs, now(), scenarioFor),
  };
}
