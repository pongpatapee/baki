/**
 * Local notifications for the rest timer. Configured lazily: the handler and Android channel are
 * set up, and permission requested, the first time a rest timer starts.
 */
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

const REST_CHANNEL_ID = 'rest-timer';

let configured: Promise<boolean> | null = null;

async function configure(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    // The channel must exist before requesting permission on Android 13+.
    await Notifications.setNotificationChannelAsync(REST_CHANNEL_ID, {
      name: 'Rest timer',
      description: 'Tells you when your rest between sets is over',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 150, 250],
      enableVibrate: true,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const requested = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return requested.granted;
}

/** Sets up notifications once; resolves to whether we may post them. Never throws. */
export function ensureNotificationsReady(): Promise<boolean> {
  if (!configured) {
    configured = configure().catch(() => {
      configured = null;
      return false;
    });
  }
  return configured;
}

/**
 * The rest notification always uses this identifier, so there is at most one, scheduling a new one
 * replaces the old, and it can be dismissed without tracking ids.
 */
const REST_NOTIFICATION_ID = 'rest-timer';

/**
 * Notification calls are async; run them strictly in order so a cancel can never overtake the
 * schedule it is meant to undo (or cancel a newer one).
 */
let queue: Promise<unknown> = Promise.resolve();
function enqueue(op: () => Promise<unknown>): void {
  queue = queue.then(op).catch(() => {});
}

async function cancelAndDismiss() {
  await Notifications.cancelScheduledNotificationAsync(REST_NOTIFICATION_ID).catch(() => {});
  await Notifications.dismissNotificationAsync(REST_NOTIFICATION_ID).catch(() => {});
}

/**
 * Schedules the "Rest complete" notification, replacing any pending or delivered one. Does nothing
 * if notifications aren't allowed.
 */
export function scheduleRestNotification(seconds: number): void {
  enqueue(async () => {
    await cancelAndDismiss();
    if (seconds < 1) return;
    if (!(await ensureNotificationsReady())) return;
    await Notifications.scheduleNotificationAsync({
      identifier: REST_NOTIFICATION_ID,
      content: { title: 'Rest complete', body: 'Time for your next set.', sound: 'default' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, Math.round(seconds)),
        channelId: REST_CHANNEL_ID,
      },
    });
  });
}

/** Cancels a pending rest notification and removes a delivered one from the notification shade. */
export function cancelRestNotification(): void {
  enqueue(cancelAndDismiss);
}

/** Removes a delivered rest notification from the shade (a pending one stays scheduled). */
export function dismissRestNotification(): void {
  enqueue(() => Notifications.dismissNotificationAsync(REST_NOTIFICATION_ID));
}
