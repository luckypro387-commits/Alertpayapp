import * as Notifications from "expo-notifications";
import { Alert, Linking, PermissionsAndroid, Platform } from "react-native";

export type PermissionStatus = "granted" | "denied" | "undetermined" | "unavailable";

export interface PermissionResult {
  status: PermissionStatus;
  canAskAgain: boolean;
}

// ── Notification Permission ─────────────────────────────────────────────────
export async function requestNotificationPermission(): Promise<PermissionResult> {
  if (Platform.OS === "web") return { status: "granted", canAskAgain: false };

  try {
    const { status, canAskAgain } =
      await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
        },
      });
    return {
      status: status === "granted" ? "granted" : "denied",
      canAskAgain: canAskAgain ?? false,
    };
  } catch {
    return { status: "unavailable", canAskAgain: false };
  }
}

export async function checkNotificationPermission(): Promise<PermissionResult> {
  if (Platform.OS === "web") return { status: "granted", canAskAgain: false };
  try {
    const { status, canAskAgain } = await Notifications.getPermissionsAsync();
    return {
      status: status === "granted" ? "granted" : status === "undetermined" ? "undetermined" : "denied",
      canAskAgain: canAskAgain ?? false,
    };
  } catch {
    return { status: "unavailable", canAskAgain: false };
  }
}

// ── SMS Permissions (Android only) ────────────────────────────────────────
export async function requestSmsPermissions(): Promise<PermissionResult> {
  if (Platform.OS !== "android") {
    return { status: "unavailable", canAskAgain: false };
  }
  try {
    const results = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
      PermissionsAndroid.PERMISSIONS.READ_SMS,
    ]);

    const receiveSms = results[PermissionsAndroid.PERMISSIONS.RECEIVE_SMS];
    const readSms = results[PermissionsAndroid.PERMISSIONS.READ_SMS];

    if (
      receiveSms === PermissionsAndroid.RESULTS.GRANTED &&
      readSms === PermissionsAndroid.RESULTS.GRANTED
    ) {
      return { status: "granted", canAskAgain: true };
    } else if (
      receiveSms === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ||
      readSms === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN
    ) {
      return { status: "denied", canAskAgain: false };
    }
    return { status: "denied", canAskAgain: true };
  } catch {
    return { status: "unavailable", canAskAgain: false };
  }
}

export async function checkSmsPermissions(): Promise<PermissionResult> {
  if (Platform.OS !== "android") return { status: "unavailable", canAskAgain: false };
  try {
    const receive = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
    );
    const read = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.READ_SMS,
    );
    return {
      status: receive && read ? "granted" : "undetermined",
      canAskAgain: true,
    };
  } catch {
    return { status: "unavailable", canAskAgain: false };
  }
}

// ── Phone State Permission (Android only) ─────────────────────────────────
export async function requestPhoneStatePermission(): Promise<PermissionResult> {
  if (Platform.OS !== "android") return { status: "unavailable", canAskAgain: false };
  try {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
    );
    if (result === PermissionsAndroid.RESULTS.GRANTED)
      return { status: "granted", canAskAgain: true };
    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN)
      return { status: "denied", canAskAgain: false };
    return { status: "denied", canAskAgain: true };
  } catch {
    return { status: "unavailable", canAskAgain: false };
  }
}

// ── Notification Listener Access ──────────────────────────────────────────
// Opens Settings → Notification Access so user can allow AlertPay
export async function openNotificationAccessSettings(): Promise<void> {
  if (Platform.OS !== "android") return;
  try {
    await Linking.sendIntent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS");
  } catch {
    // Fallback to generic settings if the intent isn't supported
    try {
      await Linking.openSettings();
    } catch {}
  }
}

export async function checkNotificationListenerEnabled(): Promise<boolean> {
  // On Android, we can't check this from JS without a native module.
  // We return false by default so the user is always prompted to check.
  return false;
}

// ── Battery Optimization ──────────────────────────────────────────────────
export async function openBatteryOptimizationSettings(): Promise<void> {
  if (Platform.OS !== "android") return;
  try {
    await Linking.openSettings();
  } catch {}
}

export function showGoToSettingsAlert(permission: string) {
  Alert.alert(
    "Permission Required",
    `${permission} permission was permanently denied. Please enable it in Settings to use this feature.`,
    [
      { text: "Cancel", style: "cancel" },
      { text: "Open Settings", onPress: () => Linking.openSettings() },
    ],
  );
}
