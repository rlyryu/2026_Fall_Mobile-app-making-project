import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { getIntegrations, type IntegrationStatus } from '@/integrations';

export interface IntegrationStatuses {
  sleep: IntegrationStatus;
  screen: IntegrationStatus;
}

async function fetchStatuses(): Promise<IntegrationStatuses> {
  const { sleep, screen } = getIntegrations();
  const [s, sc] = await Promise.all([sleep.status(), screen.status()]);
  return { sleep: s, screen: sc };
}

/**
 * Current status of both auto-check sources (`undefined` while loading). Re-checked when the
 * app returns to the foreground, e.g. after the user granted usage access in Settings.
 */
export function useIntegrationStatus() {
  const [statuses, setStatuses] = useState<IntegrationStatuses | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    const apply = (s: IntegrationStatuses) => {
      if (!cancelled) setStatuses(s);
    };
    fetchStatuses().then(apply, () => {});
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') fetchStatuses().then(apply, () => {});
    });
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);

  /** Re-check now (e.g. after the Health Connect permission dialog closes). */
  const refresh = useCallback(() => fetchStatuses().then(setStatuses, () => {}), []);

  return { statuses, refresh };
}
