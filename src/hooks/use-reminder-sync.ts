import type { SQLiteDatabase } from 'expo-sqlite';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState } from 'react-native';

import { subscribeDbChanges } from '@/db/events';
import { listHabitsActiveBetween } from '@/db/habits';
import { listLogsInRange } from '@/db/logs';
import { addDays, getLogicalDate } from '@/lib/date';
import { planReminders, REMINDER_DAYS } from '@/lib/reminders';
import { groupLogsByHabit } from '@/lib/stats';
import type { AppSettings } from '@/lib/types';
import { getWeekStart } from '@/lib/week';
import {
  cancelReminders,
  configureNotifications,
  hasNotificationPermission,
  scheduleReminders,
} from '@/notifications';

import { useSettings } from './use-settings';

type T = ReturnType<typeof useTranslation>['t'];

async function syncReminders(db: SQLiteDatabase, settings: AppSettings, t: T): Promise<void> {
  if (settings.reminderHour === null) return cancelReminders();
  if (!(await hasNotificationPermission())) return; // never prompt from the background

  const now = Date.now();
  const today = getLogicalDate(new Date(now), settings.dayStartHour);
  const [habits, logs] = await Promise.all([
    listHabitsActiveBetween(db, today, addDays(today, REMINDER_DAYS - 1)),
    // today's week too, so a weekly_count habit already achieved this week isn't counted
    listLogsInRange(db, getWeekStart(today, settings.weekStart), today),
  ]);
  const plan = planReminders(
    habits,
    groupLogsByHabit(logs),
    today,
    now,
    settings.reminderHour,
    settings.dayStartHour,
    settings.weekStart,
  );
  await scheduleReminders(plan, (r) =>
    r.kind === 'today'
      ? { title: t('notifications.reminderTodayTitle', { count: r.count }), body: t('notifications.reminderTodayBody') }
      : {
          title: t('notifications.reminderUpcomingTitle', { count: r.count }),
          body: t('notifications.reminderUpcomingBody'),
        },
  );
}

/**
 * Keeps the daily reminders in sync: re-plans on launch, on every return to the foreground, after
 * any DB write (debounced) and when the settings change, so the count is always current and a
 * finished day gets no reminder.
 */
export function useReminderSync(): void {
  const db = useSQLiteContext();
  const { t, i18n } = useTranslation();
  const { settings } = useSettings();

  useEffect(() => {
    void configureNotifications({
      reminders: t('notifications.channelReminders'),
      autoCheck: t('notifications.channelAutoCheck'),
    });
  }, [t, i18n.language]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void syncReminders(db, settings, t).catch(() => {}), 800);
    };
    schedule();
    const unsubscribeDb = subscribeDbChanges(schedule);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') schedule();
    });
    return () => {
      if (timer) clearTimeout(timer);
      unsubscribeDb();
      sub.remove();
    };
  }, [db, settings, t]);
}
