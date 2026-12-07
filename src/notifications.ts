import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getSettings, Settings } from './storage';
import { slotMinutes } from './lockState';

export const CHANNEL_ID = 'hydration-reminders';
const STICKY_ID = 'hydration-lock-sticky';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Creates the Android reminder channel. Never throws: tries full options, then a minimal
 * channel. Omits `sound` on purpose; on Android it names a bundled file, and leaving it
 * out gives the system default sound.
 */
async function createChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Hydration reminders',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 400, 250, 400],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
    return;
  } catch (e) {
    console.warn('Full notification channel failed, retrying minimal', e);
  }
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Hydration reminders',
      importance: Notifications.AndroidImportance.HIGH,
    });
  } catch (e) {
    console.warn('Notification channel unavailable; using default channel', e);
  }
}

/** Our channel if it exists, otherwise undefined so Android uses Expo's default channel. */
async function channelId(): Promise<string | undefined> {
  if (Platform.OS !== 'android') return undefined;
  try {
    return (await Notifications.getNotificationChannelAsync(CHANNEL_ID)) ? CHANNEL_ID : undefined;
  } catch {
    return undefined;
  }
}

/** Creates the Android channel and asks for notification permission. Returns true if granted. */
export async function ensureNotificationSetup(): Promise<boolean> {
  await createChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

function reminderContent(): Notifications.NotificationContentInput {
  return {
    title: '💧 Time to hydrate!',
    body: 'The app is locked until you prove it: a live photo with water, or a hydration note.',
    sticky: true, // can't be swiped away on Android
    autoDismiss: false,
    priority: Notifications.AndroidNotificationPriority.MAX,
    data: { kind: 'hydration' },
  };
}

async function doSchedule(s: Settings): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!s.enabled) return;
  const channel = await channelId();

  for (const m of slotMinutes(s)) {
    await Notifications.scheduleNotificationAsync({
      content: reminderContent(),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: Math.floor(m / 60),
        minute: m % 60,
        channelId: channel,
      },
    });
  }
}

// Serialize so overlapping calls can't interleave cancel/schedule and duplicate reminders.
let queue: Promise<void> = Promise.resolve();

/** Replaces all scheduled reminders with repeating daily ones matching the settings. */
export function scheduleReminders(s: Settings): Promise<void> {
  const run = queue.then(() => doSchedule(s));
  queue = run.catch(() => {});
  return run;
}

/** Same as scheduleReminders, reading the saved settings when it runs. */
export function rescheduleReminders(): Promise<void> {
  const run = queue.then(async () => doSchedule(await getSettings()));
  queue = run.catch(() => {});
  return run;
}

export async function cancelReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
}

/** Shows a sticky "you're locked" notification if no reminder is already visible. */
export async function showStickyLockNotification(): Promise<void> {
  const presented = await Notifications.getPresentedNotificationsAsync();
  if (presented.length > 0) return;
  await Notifications.scheduleNotificationAsync({
    identifier: STICKY_ID,
    content: reminderContent(),
    trigger: (await channelId()) ? { channelId: CHANNEL_ID } : null,
  });
}

export async function clearPresentedReminders(): Promise<void> {
  await Notifications.dismissAllNotificationsAsync();
}
