/**
 * Local notifications only (expo-notifications). Push is not used: it isn't available in Expo Go on
 * Android since SDK 53, and the app has no server. Every call is best-effort and never throws:
 * a notification problem must not break the app.
 */
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { type PlannedReminder, REMINDER_ID_PREFIX } from '@/lib/reminders';

export const CHANNEL_REMINDERS = 'reminders';
export const CHANNEL_AUTO_CHECK = 'auto-check';

const supported = Platform.OS === 'android' || Platform.OS === 'ios';

export interface ChannelNames {
  reminders: string;
  autoCheck: string;
}

let handlerSet = false;

/**
 * Shows notifications while the app is open too, and creates the Android channels.
 * Android 13+ only shows the permission prompt after a channel exists, so this runs first.
 * Safe to call again (e.g. after a language change, to rename the channels).
 */
export async function configureNotifications(names: ChannelNames): Promise<void> {
  if (!supported) return;
  try {
    if (!handlerSet) {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: false,
          shouldSetBadge: false,
        }),
      });
      handlerSet = true;
    }
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_REMINDERS, {
        name: names.reminders,
        importance: AndroidImportance.DEFAULT,
      });
      await Notifications.setNotificationChannelAsync(CHANNEL_AUTO_CHECK, {
        name: names.autoCheck,
        importance: AndroidImportance.DEFAULT,
      });
    }
  } catch {
    // ignore
  }
}

export async function hasNotificationPermission(): Promise<boolean> {
  if (!supported) return false;
  try {
    return (await Notifications.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Asks the user (system dialog). Resolves to whether notifications are allowed afterwards. */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!supported) return false;
  try {
    if (await hasNotificationPermission()) return true;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Removes every scheduled daily reminder (ours only, by identifier prefix). */
export async function cancelReminders(): Promise<void> {
  if (!supported) return;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((n) => n.identifier.startsWith(REMINDER_ID_PREFIX))
        .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
    );
  } catch {
    // ignore
  }
}

/** Replaces the scheduled reminders with `plan` (one-shot, at each `fireAt`). */
export async function scheduleReminders(
  plan: readonly PlannedReminder[],
  text: (r: PlannedReminder) => { title: string; body: string },
): Promise<void> {
  if (!supported) return;
  await cancelReminders();
  for (const r of plan) {
    try {
      await Notifications.scheduleNotificationAsync({
        identifier: r.id,
        content: text(r),
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.fireAt, channelId: CHANNEL_REMINDERS },
      });
    } catch {
      // ignore one failed slot
    }
  }
}

/** Immediate notification after an auto check recorded a habit. Silently skipped without permission. */
export async function notifyAutoChecked(title: string, body: string): Promise<void> {
  if (!(await hasNotificationPermission())) return;
  try {
    await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: { channelId: CHANNEL_AUTO_CHECK } });
  } catch {
    // ignore
  }
}
