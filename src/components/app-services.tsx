import { useAutoChecks } from '@/hooks/use-auto-checks';
import { useReminderSync } from '@/hooks/use-reminder-sync';

/**
 * App-wide background work that has no UI: auto checks (+ their notifications) and the daily
 * reminder schedule. Mount once inside SQLiteProvider and SettingsProvider. Renders nothing.
 */
export function AppServices(): null {
  useAutoChecks();
  useReminderSync();
  return null;
}
