import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useCallback } from "react";
import {
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MessageCard } from "@/components/MessageCard";
import { SimulatorPanel } from "@/components/SimulatorPanel";
import { StatusCard } from "@/components/StatusCard";
import { useApp, type SmsMessage } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    messages,
    isMonitoringActive,
    isSpeaking,
    unreadCount,
    toggleMonitoring,
    speakMessage,
    addMessage,
    markAllRead,
    clearMessages,
  } = useApp();

  const handleReplay = useCallback((msg: SmsMessage) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    speakMessage(msg);
  }, [speakMessage]);

  const handleDismiss = useCallback((id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const handleSimulate = useCallback((sender: string, body: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const msg = addMessage({ sender, body });
    if (msg) {
      speakMessage(msg as SmsMessage);
    }
  }, [addMessage, speakMessage]);

  const handleMarkAllRead = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    markAllRead();
  }, [markAllRead]);

  const handleClear = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    clearMessages();
  }, [clearMessages]);

  const topInset = Platform.OS === "web" ? 67 + 16 : insets.top + 16;
  const bottomInset = Platform.OS === "web" ? 34 + 84 : insets.bottom + 84;

  const ListHeader = (
    <View>
      <View style={[styles.header, { paddingTop: topInset }]}>
        <View>
          <Text style={[styles.heading, { color: colors.foreground }]}>AlertPay</Text>
          <Text style={[styles.subheading, { color: colors.mutedForeground }]}>
            SMS Monitor
          </Text>
        </View>
        <View style={styles.headerActions}>
          {unreadCount > 0 && (
            <TouchableOpacity
              onPress={handleMarkAllRead}
              style={[styles.headerBtn, { backgroundColor: colors.primary + "15" }]}
              activeOpacity={0.7}
            >
              <Ionicons name="checkmark-done" size={18} color={colors.primary} />
            </TouchableOpacity>
          )}
          {messages.length > 0 && (
            <TouchableOpacity
              onPress={handleClear}
              style={[styles.headerBtn, { backgroundColor: colors.muted }]}
              activeOpacity={0.7}
            >
              <Ionicons name="trash-outline" size={18} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.content}>
        <StatusCard
          isActive={isMonitoringActive}
          isSpeaking={isSpeaking}
          unreadCount={unreadCount}
          onToggle={toggleMonitoring}
        />

        <SimulatorPanel onSend={handleSimulate} />

        {messages.length > 0 && (
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
            Recent Messages
          </Text>
        )}
      </View>
    </View>
  );

  const ListEmpty = (
    <View style={[styles.emptyState, { marginTop: 16 }]}>
      <Ionicons name="chatbubble-outline" size={48} color={colors.mutedForeground} />
      <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No messages yet</Text>
      <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
        Incoming SMS messages will appear here as they are detected.
      </Text>
    </View>
  );

  return (
    <FlatList
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: bottomInset }}
      data={messages}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={ListHeader}
      ListEmptyComponent={ListEmpty}
      renderItem={({ item }) => (
        <View style={styles.messageWrapper}>
          <MessageCard
            message={item}
            onReplay={handleReplay}
            onDismiss={handleDismiss}
          />
        </View>
      )}
      refreshControl={
        <RefreshControl
          refreshing={false}
          onRefresh={() => {}}
          tintColor={colors.primary}
        />
      }
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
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
  headerActions: {
    flexDirection: "row",
    gap: 8,
    paddingBottom: 4,
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  messageWrapper: {
    paddingHorizontal: 16,
  },
  emptyState: {
    alignItems: "center",
    paddingHorizontal: 40,
    paddingTop: 20,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    marginTop: 4,
  },
  emptyDesc: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 21,
  },
});
