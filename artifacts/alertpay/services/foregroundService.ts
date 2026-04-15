import * as BackgroundFetch from "expo-background-fetch";
import * as Notifications from "expo-notifications";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";

export const BACKGROUND_TASK_NAME = "ALERTPAY_SMS_MONITOR";
export const FOREGROUND_NOTIFICATION_ID = "alertpay-foreground";

// Configure how notifications appear when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Register the background task
TaskManager.defineTask(BACKGROUND_TASK_NAME, async () => {
  try {
    // Background heartbeat - keeps service alive
    await updateForegroundNotification("AlertPay is monitoring messages...", 0);
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

// Show the persistent foreground service notification
export async function showForegroundNotification(unreadCount: number = 0) {
  if (Platform.OS === "web") return;

  try {
    await Notifications.dismissNotificationAsync(FOREGROUND_NOTIFICATION_ID);
  } catch {}

  await Notifications.scheduleNotificationAsync({
    identifier: FOREGROUND_NOTIFICATION_ID,
    content: {
      title: "AlertPay is active",
      body:
        unreadCount > 0
          ? `Monitoring messages · ${unreadCount} unread`
          : "Monitoring incoming messages in the background",
      data: { type: "foreground_service" },
      sticky: true,
      autoDismiss: false,
      priority: Notifications.AndroidNotificationPriority.LOW,
      color: "#2563EB",
    },
    trigger: null,
  });
}

// Update the persistent notification (e.g. when new SMS arrives)
export async function updateForegroundNotification(
  body: string,
  unreadCount: number,
) {
  if (Platform.OS === "web") return;
  try {
    await Notifications.dismissNotificationAsync(FOREGROUND_NOTIFICATION_ID);
  } catch {}
  await Notifications.scheduleNotificationAsync({
    identifier: FOREGROUND_NOTIFICATION_ID,
    content: {
      title: "AlertPay is active",
      body,
      data: { type: "foreground_service" },
      sticky: true,
      autoDismiss: false,
      priority: Notifications.AndroidNotificationPriority.LOW,
      color: "#2563EB",
    },
    trigger: null,
  });
}

// Show a per-message notification with Replay/Dismiss actions
export async function showSmsNotification(
  sender: string,
  body: string,
  msgId: string,
) {
  if (Platform.OS === "web") return;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: sender,
      body,
      data: { type: "sms", msgId },
      priority: Notifications.AndroidNotificationPriority.HIGH,
      color: "#2563EB",
      categoryIdentifier: "sms_message",
    },
    trigger: null,
  });
}

// Register notification action categories (Replay / Dismiss)
export async function registerNotificationCategories() {
  if (Platform.OS === "web") return;
  await Notifications.setNotificationCategoryAsync("sms_message", [
    {
      identifier: "replay",
      buttonTitle: "Replay",
      options: { opensAppToForeground: false },
    },
    {
      identifier: "dismiss",
      buttonTitle: "Dismiss",
      isDestructive: true,
      options: { opensAppToForeground: false },
    },
  ]);
}

// Start the background fetch task (keeps service alive)
export async function startBackgroundService() {
  if (Platform.OS === "web") return;
  try {
    const status = await BackgroundFetch.getStatusAsync();
    if (
      status === BackgroundFetch.BackgroundFetchStatus.Available ||
      status === BackgroundFetch.BackgroundFetchStatus.Restricted
    ) {
      const isRegistered = await TaskManager.isTaskRegisteredAsync(
        BACKGROUND_TASK_NAME,
      );
      if (!isRegistered) {
        await BackgroundFetch.registerTaskAsync(BACKGROUND_TASK_NAME, {
          minimumInterval: 15 * 60, // 15 minutes minimum (OS enforced)
          stopOnTerminate: false,
          startOnBoot: true,
        });
      }
    }
  } catch {}
}

// Stop the background service and dismiss persistent notification
export async function stopBackgroundService() {
  if (Platform.OS === "web") return;
  try {
    await Notifications.dismissNotificationAsync(FOREGROUND_NOTIFICATION_ID);
    const isRegistered = await TaskManager.isTaskRegisteredAsync(
      BACKGROUND_TASK_NAME,
    );
    if (isRegistered) {
      await BackgroundFetch.unregisterTaskAsync(BACKGROUND_TASK_NAME);
    }
  } catch {}
}
