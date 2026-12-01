import { format } from 'date-fns';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState } from 'react-native';

import { getIntegrations } from '@/integrations';
import { runAutoChecks } from '@/integrations/run-auto-checks';
import { parseISODate } from '@/lib/date';
import { notifyAutoChecked } from '@/notifications';

import { useSettings } from './use-settings';

/**
 * Runs the auto checks on mount and whenever the app comes back to the foreground, and shows a
 * local notification for each habit it records. Overlapping runs are skipped. Results reach the
 * screens through `notifyDbChanged()`.
 */
export function useAutoChecks(): void {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const { settings, dateLocale } = useSettings();
  const { dayStartHour, weekStart } = settings;
  const running = useRef(false);

  useEffect(() => {
    const run = () => {
      if (running.current) return;
      running.current = true;
      runAutoChecks(db, getIntegrations(), { dayStartHour, weekStart }, {
        onRecorded: (habit, date) =>
          void notifyAutoChecked(
            t('notifications.autoCheckedTitle'),
            t('notifications.autoCheckedBody', {
              name: habit.name,
              date: format(parseISODate(date), t('dateFormat.short'), { locale: dateLocale }),
            }),
          ),
      })
        .catch(() => {})
        .finally(() => {
          running.current = false;
        });
    };
    run();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    return () => sub.remove();
  }, [db, dayStartHour, weekStart, t, dateLocale]);
}
