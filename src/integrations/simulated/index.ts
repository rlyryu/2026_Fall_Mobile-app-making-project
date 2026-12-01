/**
 * Integrations backed by the fake modules: "as if Health Connect and usage access were connected".
 * Uses exactly the adapter path the real modules will use (native shapes -> app types).
 */
import { sleepRecordsToSessions, usageEventsToScreenEvents } from '../native-shapes';
import type { Integrations, IntegrationStatus } from '../types';
import { createFakeHealthConnect, createFakeScreenEvents, type FakeModuleOptions } from './fake-modules';
import { getScenario } from './store';

const READY: IntegrationStatus = { state: 'ready', simulated: true };

export function createSimulatedIntegrations(
  options: FakeModuleOptions = { now: () => Date.now(), scenarioFor: getScenario },
): Integrations {
  const hc = createFakeHealthConnect(options);
  const screen = createFakeScreenEvents(options);
  const iso = (ms: number) => new Date(ms).toISOString(); // instant for the HC API, not a date

  return {
    sleep: {
      status: async () => READY,
      requestAccess: async () => {
        await hc.requestPermission([{ accessType: 'read', recordType: 'SleepSession' }]);
        return READY;
      },
      readSleep: async (from, to) => {
        const { records } = await hc.readRecords('SleepSession', {
          timeRangeFilter: { operator: 'between', startTime: iso(from), endTime: iso(to) },
        });
        return sleepRecordsToSessions(records);
      },
    },
    screen: {
      status: async () => (screen.hasUsageAccess() ? READY : { state: 'needs_permission' }),
      requestAccess: async () => {
        screen.openUsageAccessSettings();
        return READY;
      },
      readScreenEvents: async (from, to) => usageEventsToScreenEvents(await screen.queryScreenEvents(from, to)),
    },
  };
}
