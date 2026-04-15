import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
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
import { useColors } from "@/hooks/useColors";

const { width } = Dimensions.get("window");

const STEPS = [
  {
    icon: "shield-check",
    iconLib: "MaterialCommunityIcons",
    title: "Your Privacy Matters",
    description:
      "AlertPay processes all SMS messages locally on your device. We never store, transmit, or share your message data externally.",
    color: "#10B981",
  },
  {
    icon: "message-text",
    iconLib: "MaterialCommunityIcons",
    title: "SMS Access",
    description:
      "We need permission to read and receive incoming SMS messages so we can detect and announce them in real time.",
    color: "#3B82F6",
  },
  {
    icon: "notifications",
    iconLib: "Ionicons",
    title: "Notifications",
    description:
      "AlertPay shows clean, actionable notifications for each message — with quick replay and dismiss actions.",
    color: "#8B5CF6",
  },
  {
    icon: "volume-high",
    iconLib: "MaterialCommunityIcons",
    title: "Text-to-Speech",
    description:
      "Messages are automatically read aloud as they arrive. Hear the sender name and message content hands-free.",
    color: "#F59E0B",
  },
];

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { setPermissionsGranted } = useApp();
  const [step, setStep] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const isLast = step === STEPS.length - 1;

  function goNext() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isLast) {
      handleGrant();
      return;
    }
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
    ]).start();
    setStep((s) => s + 1);
    scrollRef.current?.scrollTo({ x: (step + 1) * width, animated: true });
  }

  async function handleGrant() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await setPermissionsGranted(true);
    router.replace("/(tabs)");
  }

  const current = STEPS[step];

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: colors.background,
          paddingTop: Platform.OS === "web" ? 67 : insets.top,
          paddingBottom: Platform.OS === "web" ? 34 : insets.bottom,
        },
      ]}
    >
      <View style={styles.logoRow}>
        <View style={[styles.logoBg, { backgroundColor: colors.primary }]}>
          <MaterialCommunityIcons name="shield-check" size={26} color="#fff" />
        </View>
        <Text style={[styles.logoText, { color: colors.foreground }]}>AlertPay</Text>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        style={styles.scroll}
      >
        {STEPS.map((s, i) => (
          <Animated.View
            key={i}
            style={[
              styles.slide,
              { width, opacity: i === step ? fadeAnim : 0 },
            ]}
          >
            <View style={[styles.iconCircle, { backgroundColor: s.color + "18" }]}>
              {s.iconLib === "MaterialCommunityIcons" ? (
                <MaterialCommunityIcons name={s.icon as any} size={56} color={s.color} />
              ) : (
                <Ionicons name={s.icon as any} size={56} color={s.color} />
              )}
            </View>
            <Text style={[styles.stepTitle, { color: colors.foreground }]}>{s.title}</Text>
            <Text style={[styles.stepDesc, { color: colors.mutedForeground }]}>
              {s.description}
            </Text>
          </Animated.View>
        ))}
      </ScrollView>

      <View style={styles.dotsRow}>
        {STEPS.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor: i === step ? colors.primary : colors.border,
                width: i === step ? 22 : 8,
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.bottom}>
        <TouchableOpacity
          onPress={goNext}
          activeOpacity={0.85}
          style={[
            styles.primaryBtn,
            { backgroundColor: colors.primary, borderRadius: colors.radius },
          ]}
        >
          <Text style={[styles.primaryBtnText, { color: colors.primaryForeground }]}>
            {isLast ? "Get Started" : "Continue"}
          </Text>
          <Ionicons
            name={isLast ? "checkmark-circle" : "arrow-forward"}
            size={20}
            color={colors.primaryForeground}
          />
        </TouchableOpacity>

        {!isLast && (
          <TouchableOpacity
            onPress={handleGrant}
            activeOpacity={0.7}
            style={styles.skipBtn}
          >
            <Text style={[styles.skipText, { color: colors.mutedForeground }]}>
              Skip setup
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
    paddingTop: 16,
    paddingBottom: 8,
  },
  logoBg: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  scroll: {
    flex: 1,
    width,
  },
  slide: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 36,
    paddingBottom: 40,
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 36,
  },
  stepTitle: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  stepDesc: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 24,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 24,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  bottom: {
    width: "100%",
    paddingHorizontal: 24,
    paddingBottom: 16,
    gap: 12,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
  },
  primaryBtnText: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
  },
  skipBtn: {
    alignItems: "center",
    paddingVertical: 8,
  },
  skipText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
});
