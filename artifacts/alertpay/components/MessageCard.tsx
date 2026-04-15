import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { SmsMessage } from "@/context/AppContext";

interface MessageCardProps {
  message: SmsMessage;
  onReplay: (msg: SmsMessage) => void;
  onDismiss: (id: string) => void;
}

function formatTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

function getSenderInitial(sender: string): string {
  return sender.trim()[0]?.toUpperCase() ?? "?";
}

function isNumericSender(sender: string): boolean {
  return /^\+?[\d\s\-()]+$/.test(sender);
}

export function MessageCard({ message, onReplay, onDismiss }: MessageCardProps) {
  const colors = useColors();
  const numeric = isNumericSender(message.sender);
  const avatarColor = message.isOtp ? colors.warning : colors.primary;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.card,
          borderRadius: colors.radius,
          borderColor: message.isOtp ? colors.warning + "40" : colors.border,
          borderWidth: 1,
          opacity: message.isRead ? 0.75 : 1,
        },
      ]}
    >
      <View style={styles.row}>
        <View style={[styles.avatar, { backgroundColor: avatarColor + "20" }]}>
          {message.isOtp ? (
            <MaterialCommunityIcons name="shield-key" size={22} color={avatarColor} />
          ) : numeric ? (
            <Ionicons name="chatbubble" size={20} color={avatarColor} />
          ) : (
            <Text style={[styles.avatarText, { color: avatarColor }]}>
              {getSenderInitial(message.sender)}
            </Text>
          )}
        </View>

        <View style={styles.content}>
          <View style={styles.topRow}>
            <Text style={[styles.sender, { color: colors.foreground }]} numberOfLines={1}>
              {message.sender}
            </Text>
            <View style={styles.rightRow}>
              {message.isOtp && (
                <View style={[styles.otpBadge, { backgroundColor: colors.warning + "20" }]}>
                  <Text style={[styles.otpText, { color: colors.warning }]}>OTP</Text>
                </View>
              )}
              <Text style={[styles.time, { color: colors.mutedForeground }]}>
                {formatTime(message.timestamp)}
              </Text>
            </View>
          </View>

          <Text style={[styles.body, { color: colors.mutedForeground }]} numberOfLines={2}>
            {message.body}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          onPress={() => onReplay(message)}
          style={[styles.actionBtn, { backgroundColor: colors.primary + "12" }]}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="volume-high" size={16} color={colors.primary} />
          <Text style={[styles.actionText, { color: colors.primary }]}>Replay</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onDismiss(message.id)}
          style={[styles.actionBtn, { backgroundColor: colors.muted }]}
          activeOpacity={0.7}
        >
          <Ionicons name="close" size={16} color={colors.mutedForeground} />
          <Text style={[styles.actionText, { color: colors.mutedForeground }]}>Dismiss</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 14,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  row: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 10,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  avatarText: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  content: {
    flex: 1,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  sender: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
    marginRight: 8,
  },
  rightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
  },
  otpBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  otpText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  time: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  body: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 19,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  actionText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
});
