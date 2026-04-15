import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import {
  checkNotificationPermission,
  checkSmsPermissions,
  openBatteryOptimizationSettings,
  openNotificationAccessSettings,
  requestNotificationPermission,
  requestPhoneStatePermission,
  requestSmsPermissions,
  showGoToSettingsAlert,
  type PermissionStatus,
} from "@/services/permissions";
import { useColors } from "@/hooks/useColors";

const { width } = Dimensions.get("window");

type StepId = "welcome" | "notifications" | "notification_access" | "sms" | "phone_state" | "battery";

interface Step {
  id: StepId;
  icon: string;
  iconLib: "MaterialCommunityIcons" | "Ionicons";
  iconColor: string;
  title: string;
  description: string;
  permissionLabel?: string;
  isAction?: boolean;
  skippable?: boolean;
  androidOnly?: boolean;
}

const STEPS: Step[] = [
  {
    id: "welcome",
    icon: "shield-check",
    iconLib: "MaterialCommunityIcons",
    iconColor: "#2563EB",
    title: "Welcome to AlertPay",
    description:
      "AlertPay reads your incoming SMS messages aloud in real time. Everything stays on your device — nothing is shared externally.",
    isAction: false,
  },
  {
    id: "notifications",
    icon: "notifications",
    iconLib: "Ionicons",
    iconColor: "#8B5CF6",
    title: "Notifications",
    description:
      "Required to show you message alerts and keep the monitoring service running in the background with a persistent status notification.",
    permissionLabel: "Allow Notifications",
  },
  {
    id: "notification_access",
    icon: "bell-ring",
    iconLib: "MaterialCommunityIcons",
    iconColor: "#EC4899",
    title: "Notification Access",
    description:
      "Grants AlertPay access to read notifications from other apps — so it can detect and announce bank/payment alerts even when they arrive as notifications instead of SMS.",
    permissionLabel: "Open Notification Access",
    isAction: true,
    androidOnly: true,
    skippable: true,
  },
  {
    id: "sms",
    icon: "message-text",
    iconLib: "MaterialCommunityIcons",
    iconColor: "#3B82F6",
    title: "SMS Access",
    description:
      "Required to detect and read incoming SMS messages in real time. AlertPay never stores messages externally.",
    permissionLabel: "Allow SMS Access",
    androidOnly: true,
  },
  {
    id: "phone_state",
    icon: "phone-check",
    iconLib: "MaterialCommunityIcons",
    iconColor: "#10B981",
    title: "Phone State",
    description:
      "Helps AlertPay detect calls alongside SMS, and improves message accuracy for bank and financial messages.",
    permissionLabel: "Allow Phone State",
    androidOnly: true,
    skippable: true,
  },
  {
    id: "battery",
    icon: "battery-charging",
    iconLib: "MaterialCommunityIcons",
    iconColor: "#F59E0B",
    title: "Battery Optimization",
    description:
      "Disable battery optimization for AlertPay so the monitoring service stays active 24/7 and never gets killed in the background.",
    permissionLabel: "Open Battery Settings",
    isAction: true,
    androidOnly: true,
    skippable: true,
  },
];

function getVisibleSteps(): Step[] {
  return STEPS.filter(
    (s) => !s.androidOnly || Platform.OS === "android" || Platform.OS === "web",
  );
}

type PermMap = Partial<Record<StepId, PermissionStatus>>;

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { setPermissionsGranted } = useApp();
  const steps = getVisibleSteps();

  const [stepIndex, setStepIndex] = useState(0);
  const [permStatuses, setPermStatuses] = useState<PermMap>({});
  const [loading, setLoading] = useState(false);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const current = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;
  const pStatus = current ? permStatuses[current.id] : undefined;
  const alreadyGranted = pStatus === "granted";

  useEffect(() => {
    checkExistingPermissions();
  }, []);

  async function checkExistingPermissions() {
    const notif = await checkNotificationPermission();
    const sms = await checkSmsPermissions();
    setPermStatuses((p) => ({
      ...p,
      notifications: notif.status,
      sms: sms.status,
    }));
  }

  function animateTransition(dir: 1 | -1, cb: () => void) {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(slideAnim, {
        toValue: dir * -40,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => {
      cb();
      slideAnim.setValue(dir * 40);
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start();
    });
  }

  async function handlePrimaryAction() {
    if (!current) return;

    if (current.id === "welcome" || alreadyGranted) {
      advance();
      return;
    }

    if (current.id === "notification_access") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await openNotificationAccessSettings();
      // After opening settings, mark as granted so the user can continue
      setPermStatuses((p) => ({ ...p, notification_access: "granted" }));
      setTimeout(advance, 800);
      return;
    }

    if (current.id === "battery") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await openBatteryOptimizationSettings();
      advance();
      return;
    }

    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    let result = { status: "undetermined" as PermissionStatus, canAskAgain: true };

    try {
      if (current.id === "notifications") {
        result = await requestNotificationPermission();
      } else if (current.id === "sms") {
        result = await requestSmsPermissions();
      } else if (current.id === "phone_state") {
        result = await requestPhoneStatePermission();
      }
    } catch {}

    setPermStatuses((p) => ({ ...p, [current.id]: result.status }));
    setLoading(false);

    if (result.status === "granted") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTimeout(advance, 400);
    } else if (!result.canAskAgain) {
      showGoToSettingsAlert(current.title);
    }
  }

  function advance() {
    if (isLast) {
      finish();
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    animateTransition(1, () => setStepIndex((i) => i + 1));
  }

  async function finish() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await setPermissionsGranted(true);
    router.replace("/(tabs)");
  }

  function skip() {
    if (isLast) {
      finish();
    } else {
      animateTransition(1, () => setStepIndex((i) => i + 1));
    }
  }

  if (!current) return null;

  const primaryLabel = (() => {
    if (current.id === "welcome") return "Get Started";
    if (alreadyGranted) return "Granted — Continue";
    if (current.id === "battery") return "Open Settings";
    return current.permissionLabel ?? "Continue";
  })();

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: colors.background, paddingTop: topInset, paddingBottom: bottomInset },
      ]}
    >
      {/* Header */}
      <View style={styles.logoRow}>
        <View style={[styles.logoBg, { backgroundColor: colors.primary }]}>
          <MaterialCommunityIcons name="shield-check" size={22} color="#fff" />
        </View>
        <Text style={[styles.logoText, { color: colors.foreground }]}>AlertPay</Text>
      </View>

      {/* Progress bar */}
      <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
        <Animated.View
          style={[
            styles.progressFill,
            {
              backgroundColor: colors.primary,
              width: `${((stepIndex + 1) / steps.length) * 100}%`,
            },
          ]}
        />
      </View>

      <Text style={[styles.stepCounter, { color: colors.mutedForeground }]}>
        Step {stepIndex + 1} of {steps.length}
      </Text>

      {/* Step content */}
      <Animated.View
        style={[
          styles.slideContent,
          { opacity: fadeAnim, transform: [{ translateX: slideAnim }] },
        ]}
      >
        <View style={[styles.iconCircle, { backgroundColor: current.iconColor + "18" }]}>
          {current.iconLib === "MaterialCommunityIcons" ? (
            <MaterialCommunityIcons
              name={current.icon as any}
              size={56}
              color={current.iconColor}
            />
          ) : (
            <Ionicons name={current.icon as any} size={56} color={current.iconColor} />
          )}

          {alreadyGranted && (
            <View style={[styles.grantedBadge, { backgroundColor: colors.success }]}>
              <Ionicons name="checkmark" size={13} color="#fff" />
            </View>
          )}
        </View>

        <Text style={[styles.stepTitle, { color: colors.foreground }]}>
          {current.title}
        </Text>
        <Text style={[styles.stepDesc, { color: colors.mutedForeground }]}>
          {current.description}
        </Text>

        {pStatus === "denied" && !alreadyGranted && (
          <View style={[styles.deniedBox, { backgroundColor: colors.destructive + "15", borderColor: colors.destructive + "30" }]}>
            <Ionicons name="warning" size={16} color={colors.destructive} />
            <Text style={[styles.deniedText, { color: colors.destructive }]}>
              Permission denied. Tap below to open Settings.
            </Text>
          </View>
        )}
      </Animated.View>

      {/* Bottom actions */}
      <View style={[styles.bottom, { paddingBottom: bottomInset > 0 ? 0 : 16 }]}>
        <TouchableOpacity
          onPress={handlePrimaryAction}
          activeOpacity={0.85}
          disabled={loading}
          style={[
            styles.primaryBtn,
            {
              backgroundColor: alreadyGranted ? colors.success : colors.primary,
              borderRadius: colors.radius,
              opacity: loading ? 0.75 : 1,
            },
          ]}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              {alreadyGranted && (
                <Ionicons name="checkmark-circle" size={20} color="#fff" />
              )}
              <Text style={styles.primaryBtnText}>{primaryLabel}</Text>
              {!alreadyGranted && !loading && (
                <Ionicons
                  name={isLast ? "checkmark-circle" : "arrow-forward"}
                  size={20}
                  color="#fff"
                />
              )}
            </>
          )}
        </TouchableOpacity>

        {(current.skippable || isLast) && (
          <TouchableOpacity onPress={skip} style={styles.skipBtn} activeOpacity={0.7}>
            <Text style={[styles.skipText, { color: colors.mutedForeground }]}>
              {isLast ? "Finish setup" : "Skip for now"}
            </Text>
          </TouchableOpacity>
        )}

        {stepIndex === 0 && (
          <TouchableOpacity onPress={finish} style={styles.skipBtn} activeOpacity={0.7}>
            <Text style={[styles.skipText, { color: colors.mutedForeground }]}>
              Skip all
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 12,
    paddingBottom: 20,
  },
  logoBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  progressBar: {
    width: width - 48,
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
  },
  stepCounter: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginBottom: 32,
    letterSpacing: 0.3,
  },
  slideContent: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 32,
    width,
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 32,
  },
  grantedBadge: {
    position: "absolute",
    bottom: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  stepTitle: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
    marginBottom: 14,
    letterSpacing: -0.5,
  },
  stepDesc: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 23,
  },
  deniedBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  deniedText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    flex: 1,
  },
  bottom: {
    width: "100%",
    paddingHorizontal: 24,
    gap: 10,
    paddingBottom: 16,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
  },
  primaryBtnText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  skipBtn: {
    alignItems: "center",
    paddingVertical: 8,
  },
  skipText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
});
