import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import { Animated, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface StatusCardProps {
  isActive: boolean;
  isSpeaking: boolean;
  unreadCount: number;
  onToggle: () => void;
}

export function StatusCard({
  isActive,
  isSpeaking,
  unreadCount,
  onToggle,
}: StatusCardProps) {
  const colors = useColors();
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isActive) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.08,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1200,
            useNativeDriver: true,
          }),
        ]),
      ).start();
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: false,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 1500,
            useNativeDriver: false,
          }),
        ]),
      ).start();
    } else {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
      glowAnim.stopAnimation();
      glowAnim.setValue(0);
    }
  }, [isActive]);

  const borderColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.primary + "40", colors.primary + "CC"],
  });

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: colors.card,
          borderRadius: colors.radius,
          borderColor: isActive ? borderColor : colors.border,
          borderWidth: 1.5,
        },
      ]}
    >
      <View style={styles.top}>
        <View style={styles.statusIndicatorRow}>
          {isActive ? (
            <Animated.View
              style={[
                styles.activeDot,
                {
                  backgroundColor: colors.success,
                  transform: [{ scale: pulseAnim }],
                },
              ]}
            />
          ) : (
            <View style={[styles.activeDot, { backgroundColor: colors.mutedForeground }]} />
          )}
          <Text style={[styles.statusLabel, { color: isActive ? colors.success : colors.mutedForeground }]}>
            {isActive ? "Monitoring Active" : "Monitoring Paused"}
          </Text>
        </View>

        {isSpeaking && (
          <View style={[styles.speakingBadge, { backgroundColor: colors.primary + "20" }]}>
            <MaterialCommunityIcons name="volume-high" size={14} color={colors.primary} />
            <Text style={[styles.speakingText, { color: colors.primary }]}>Speaking</Text>
          </View>
        )}
      </View>

      <View style={styles.body}>
        <View style={styles.iconCircle}>
          <MaterialCommunityIcons
            name={isActive ? "shield-check" : "shield-off"}
            size={40}
            color={isActive ? colors.primary : colors.mutedForeground}
          />
        </View>

        <View style={styles.stats}>
          <Text style={[styles.statNumber, { color: colors.foreground }]}>
            {unreadCount}
          </Text>
          <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
            Unread
          </Text>
        </View>
      </View>

      <TouchableOpacity
        onPress={onToggle}
        activeOpacity={0.85}
        style={[
          styles.toggleBtn,
          {
            backgroundColor: isActive ? colors.destructive + "15" : colors.primary,
            borderRadius: colors.radius - 2,
          },
        ]}
      >
        <Ionicons
          name={isActive ? "pause-circle" : "play-circle"}
          size={20}
          color={isActive ? colors.destructive : colors.primaryForeground}
        />
        <Text
          style={[
            styles.toggleText,
            { color: isActive ? colors.destructive : colors.primaryForeground },
          ]}
        >
          {isActive ? "Pause Monitoring" : "Resume Monitoring"}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    marginBottom: 16,
    shadowColor: "#2563EB",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  statusIndicatorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  activeDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  statusLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.3,
  },
  speakingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  speakingText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  body: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    gap: 16,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#2563EB12",
    alignItems: "center",
    justifyContent: "center",
  },
  stats: {
    flex: 1,
  },
  statNumber: {
    fontSize: 40,
    fontFamily: "Inter_700Bold",
    lineHeight: 44,
  },
  statLabel: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  toggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
  },
  toggleText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
