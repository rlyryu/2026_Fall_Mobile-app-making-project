import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';

import { useAutoChecks } from '@/hooks/use-auto-checks';
import { useReminderSync } from '@/hooks/use-reminder-sync';
import { sweepPhotos } from '@/photos/store';

/**
 * App-wide background work that has no UI: auto checks (+ their notifications), the daily
 * reminder schedule, and removing photo files without a record. Mount once inside
 * SQLiteProvider and SettingsProvider. Renders nothing.
 */
export function AppServices(): null {
  const db = useSQLiteContext();
  useAutoChecks();
  useReminderSync();
  useEffect(() => {
    void sweepPhotos(db);
  }, [db]);
  return null;
}
