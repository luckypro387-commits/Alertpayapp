import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Slider from "@react-native-community/slider";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

interface SettingsRowProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress?: () => void;
}

function SettingsRow({ icon, title, subtitle, right, onPress }: SettingsRowProps) {
  const colors = useColors();
  const Wrapper = onPress ? TouchableOpacity : View;
  return (
    <Wrapper
      onPress={onPress}
      activeOpacity={0.7}
      style={[styles.row, { borderBottomColor: colors.border }]}
    >
      <View style={[styles.rowIcon, { backgroundColor: colors.muted }]}>
        {icon}
      </View>
      <View style={styles.rowContent}>
        <Text style={[styles.rowTitle, { color: colors.foreground }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.rowSubtitle, { color: colors.mutedForeground }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right && <View style={styles.rowRight}>{right}</View>}
    </Wrapper>
  );
}

function SettingsGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const colors = useColors();
  return (
    <View style={styles.group}>
      <Text style={[styles.groupTitle, { color: colors.mutedForeground }]}>{title}</Text>
      <View
        style={[
          styles.groupBox,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderRadius: colors.radius,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { settings, updateSettings, speakMessage } = useApp();

  const topInset = Platform.OS === "web" ? 67 + 16 : insets.top + 16;
  const bottomInset = Platform.OS === "web" ? 34 + 84 : insets.bottom + 84;

  function handleTestTts() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    speakMessage({
      id: "test",
      sender: "HDFC Bank",
      body: "Your OTP for transaction is 847291. Valid for 10 minutes. Do not share with anyone.",
      timestamp: new Date(),
      isOtp: true,
      isRead: false,
    });
  }

  const rateLabel =
    settings.speechRate < 0.7
      ? "Slow"
      : settings.speechRate < 1.2
      ? "Normal"
      : settings.speechRate < 1.7
      ? "Fast"
      : "Very Fast";

  const pitchLabel =
    settings.speechPitch < 0.8
      ? "Low"
      : settings.speechPitch < 1.2
      ? "Normal"
      : "High";

  const LANGUAGES = [
    { code: "en-IN", label: "English (India)" },
    { code: "en-US", label: "English (US)" },
    { code: "hi-IN", label: "Hindi (India)" },
    { code: "ta-IN", label: "Tamil (India)" },
    { code: "te-IN", label: "Telugu (India)" },
    { code: "bn-IN", label: "Bengali (India)" },
  ];

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: topInset, paddingBottom: bottomInset }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerWrapper}>
        <Text style={[styles.heading, { color: colors.foreground }]}>Settings</Text>
        <Text style={[styles.subheading, { color: colors.mutedForeground }]}>
          Customize AlertPay
        </Text>
      </View>

      <SettingsGroup title="Text-to-Speech">
        <SettingsRow
          icon={<MaterialCommunityIcons name="volume-high" size={20} color={colors.primary} />}
          title="Enable TTS"
          subtitle="Read messages aloud automatically"
          right={
            <Switch
              value={settings.ttsEnabled}
              onValueChange={(v) => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                updateSettings({ ttsEnabled: v });
              }}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#fff"
            />
          }
        />

        {/* Language Selector */}
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <View style={[styles.rowIcon, { backgroundColor: colors.muted }]}>
            <MaterialCommunityIcons name="translate" size={20} color={colors.primary} />
          </View>
          <View style={styles.rowContent}>
            <Text style={[styles.rowTitle, { color: colors.foreground }]}>Voice Language</Text>
            <Text style={[styles.rowSubtitle, { color: colors.mutedForeground }]}>
              {LANGUAGES.find((l) => l.code === settings.speechLanguage)?.label ?? settings.speechLanguage}
            </Text>
            <View style={styles.langGrid}>
              {LANGUAGES.map((lang) => {
                const active = settings.speechLanguage === lang.code;
                return (
                  <TouchableOpacity
                    key={lang.code}
                    style={[
                      styles.langChip,
                      {
                        backgroundColor: active ? colors.primary : colors.muted,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      updateSettings({ speechLanguage: lang.code });
                    }}
                    activeOpacity={0.7}
                    disabled={!settings.ttsEnabled}
                  >
                    <Text
                      style={[
                        styles.langChipText,
                        { color: active ? "#fff" : colors.mutedForeground },
                      ]}
                    >
                      {lang.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {/* Speech Rate */}
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <View style={[styles.rowIcon, { backgroundColor: colors.muted }]}>
            <MaterialCommunityIcons name="speedometer" size={20} color={colors.primary} />
          </View>
          <View style={styles.rowContent}>
            <Text style={[styles.rowTitle, { color: colors.foreground }]}>Speech Rate</Text>
            <Text style={[styles.rowSubtitle, { color: colors.mutedForeground }]}>
              {rateLabel} ({settings.speechRate.toFixed(1)}x)
            </Text>
            <Slider
              style={styles.slider}
              minimumValue={0.5}
              maximumValue={2.0}
              value={settings.speechRate}
              step={0.1}
              minimumTrackTintColor={colors.primary}
              maximumTrackTintColor={colors.border}
              thumbTintColor={colors.primary}
              onValueChange={(v) => updateSettings({ speechRate: v })}
              disabled={!settings.ttsEnabled}
            />
          </View>
        </View>

        {/* Speech Pitch */}
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <View style={[styles.rowIcon, { backgroundColor: colors.muted }]}>
            <MaterialCommunityIcons name="music-note" size={20} color={colors.primary} />
          </View>
          <View style={styles.rowContent}>
            <Text style={[styles.rowTitle, { color: colors.foreground }]}>Voice Pitch</Text>
            <Text style={[styles.rowSubtitle, { color: colors.mutedForeground }]}>
              {pitchLabel} ({settings.speechPitch.toFixed(1)})
            </Text>
            <Slider
              style={styles.slider}
              minimumValue={0.5}
              maximumValue={2.0}
              value={settings.speechPitch}
              step={0.1}
              minimumTrackTintColor={colors.primary}
              maximumTrackTintColor={colors.border}
              thumbTintColor={colors.primary}
              onValueChange={(v) => updateSettings({ speechPitch: v })}
              disabled={!settings.ttsEnabled}
            />
          </View>
        </View>

        <SettingsRow
          icon={<Ionicons name="play-circle" size={20} color={colors.accent} />}
          title="Test TTS"
          subtitle="Preview with current voice settings"
          onPress={handleTestTts}
          right={
            <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
          }
        />
      </SettingsGroup>

      <SettingsGroup title="Message Filtering">
        <SettingsRow
          icon={<MaterialCommunityIcons name="shield-key" size={20} color={colors.warning} />}
          title="OTP Detection"
          subtitle="Highlight and announce OTP messages differently"
          right={
            <Switch
              value={settings.otpDetection}
              onValueChange={(v) => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                updateSettings({ otpDetection: v });
              }}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#fff"
            />
          }
        />
        <SettingsRow
          icon={<MaterialCommunityIcons name="numeric" size={20} color={colors.primary} />}
          title="Read OTP Digit-by-Digit"
          subtitle='E.g. "Your code is 8, 4, 7, 2, 9, 1"'
          right={
            <Switch
              value={settings.otpReadDigitByDigit}
              onValueChange={(v) => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                updateSettings({ otpReadDigitByDigit: v });
              }}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#fff"
            />
          }
        />
        <SettingsRow
          icon={<Ionicons name="person-remove" size={20} color={colors.mutedForeground} />}
          title="Ignore Unknown Senders"
          subtitle="Skip reading from number-only senders"
          right={
            <Switch
              value={settings.ignoreUnknownSenders}
              onValueChange={(v) => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                updateSettings({ ignoreUnknownSenders: v });
              }}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#fff"
            />
          }
        />
      </SettingsGroup>

      <SettingsGroup title="Privacy">
        <SettingsRow
          icon={<MaterialCommunityIcons name="database-off" size={20} color={colors.success} />}
          title="Local Processing Only"
          subtitle="All data stays on your device"
          right={
            <View style={[styles.badge, { backgroundColor: colors.success + "20" }]}>
              <Text style={[styles.badgeText, { color: colors.success }]}>ON</Text>
            </View>
          }
        />
        <SettingsRow
          icon={<Ionicons name="cloud-offline" size={20} color={colors.success} />}
          title="No External Servers"
          subtitle="Messages are never transmitted"
          right={
            <View style={[styles.badge, { backgroundColor: colors.success + "20" }]}>
              <Text style={[styles.badgeText, { color: colors.success }]}>ON</Text>
            </View>
          }
        />
      </SettingsGroup>

      <View style={styles.footer}>
        <View style={[styles.logoBadge, { backgroundColor: colors.primary }]}>
          <MaterialCommunityIcons name="shield-check" size={18} color="#fff" />
        </View>
        <Text style={[styles.footerTitle, { color: colors.foreground }]}>AlertPay</Text>
        <Text style={[styles.footerSub, { color: colors.mutedForeground }]}>
          Version 1.0.0 • Secure & Private
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  headerWrapper: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  heading: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -1,
  },
  subheading: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  group: {
    marginBottom: 20,
    paddingHorizontal: 16,
  },
  groupTitle: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 8,
    paddingLeft: 4,
  },
  groupBox: {
    overflow: "hidden",
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  rowContent: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  rowSubtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  rowRight: {
    flexShrink: 0,
  },
  slider: {
    marginTop: 6,
    height: 32,
    marginLeft: -4,
  },
  langGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
  },
  langChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  langChipText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  footer: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 6,
  },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  footerTitle: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
  },
  footerSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
});
