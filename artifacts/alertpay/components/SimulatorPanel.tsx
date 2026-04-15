import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";

const SAMPLE_MESSAGES = [
  {
    sender: "HDFC Bank",
    body: "Your OTP for transaction is 847291. Valid for 10 mins. Do not share with anyone.",
  },
  {
    sender: "Amazon",
    body: "Your order #OD3847 has been shipped and will arrive tomorrow by 8 PM.",
  },
  {
    sender: "PayTM",
    body: "Rs 500.00 debited from wallet. UPI Ref: 123456789. Available balance: Rs 2,450.",
  },
  {
    sender: "+91 98765 43210",
    body: "Hey! Are you free this evening? Let me know.",
  },
  {
    sender: "Google",
    body: "Your verification code is 391847. Use this to sign in to your Google Account.",
  },
  {
    sender: "ICICI Bank",
    body: "Dear Customer, a debit of INR 1,200 on your card ending 4567 on 15-Apr. Not you? Call 1800-200-3344.",
  },
];

interface SimulatorPanelProps {
  onSend: (sender: string, body: string) => void;
}

export function SimulatorPanel({ onSend }: SimulatorPanelProps) {
  const colors = useColors();
  const [expanded, setExpanded] = useState(false);
  const [customSender, setCustomSender] = useState("");
  const [customBody, setCustomBody] = useState("");

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.card,
          borderRadius: colors.radius,
          borderColor: colors.border,
          borderWidth: 1,
        },
      ]}
    >
      <TouchableOpacity
        onPress={() => setExpanded((v) => !v)}
        activeOpacity={0.8}
        style={styles.header}
      >
        <View style={styles.headerLeft}>
          <View style={[styles.iconBox, { backgroundColor: colors.accent + "20" }]}>
            <MaterialCommunityIcons name="message-flash" size={18} color={colors.accent} />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.foreground }]}>SMS Simulator</Text>
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              Test incoming messages
            </Text>
          </View>
        </View>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={20}
          color={colors.mutedForeground}
        />
      </TouchableOpacity>

      {expanded && (
        <View style={styles.body}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            Quick messages
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.quickList}
          >
            {SAMPLE_MESSAGES.map((msg, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => onSend(msg.sender, msg.body)}
                activeOpacity={0.8}
                style={[
                  styles.quickBtn,
                  { backgroundColor: colors.secondary, borderRadius: colors.radius - 4 },
                ]}
              >
                <Text style={[styles.quickBtnTitle, { color: colors.foreground }]}>
                  {msg.sender}
                </Text>
                <Text
                  style={[styles.quickBtnBody, { color: colors.mutedForeground }]}
                  numberOfLines={2}
                >
                  {msg.body}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            Custom message
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                color: colors.foreground,
                backgroundColor: colors.muted,
                borderColor: colors.input,
                borderRadius: colors.radius - 4,
                fontFamily: "Inter_400Regular",
              },
            ]}
            placeholder="Sender (e.g. HDFC Bank)"
            placeholderTextColor={colors.mutedForeground}
            value={customSender}
            onChangeText={setCustomSender}
          />
          <TextInput
            style={[
              styles.input,
              styles.textArea,
              {
                color: colors.foreground,
                backgroundColor: colors.muted,
                borderColor: colors.input,
                borderRadius: colors.radius - 4,
                fontFamily: "Inter_400Regular",
              },
            ]}
            placeholder="Message body..."
            placeholderTextColor={colors.mutedForeground}
            value={customBody}
            onChangeText={setCustomBody}
            multiline
            numberOfLines={3}
          />
          <TouchableOpacity
            onPress={() => {
              if (customSender.trim() && customBody.trim()) {
                onSend(customSender.trim(), customBody.trim());
                setCustomSender("");
                setCustomBody("");
              }
            }}
            activeOpacity={0.85}
            style={[
              styles.sendBtn,
              {
                backgroundColor: customSender && customBody ? colors.primary : colors.muted,
                borderRadius: colors.radius - 4,
              },
            ]}
          >
            <Ionicons
              name="send"
              size={16}
              color={customSender && customBody ? colors.primaryForeground : colors.mutedForeground}
            />
            <Text
              style={[
                styles.sendBtnText,
                {
                  color:
                    customSender && customBody
                      ? colors.primaryForeground
                      : colors.mutedForeground,
                },
              ]}
            >
              Send Message
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  subtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  body: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  quickList: {
    marginBottom: 16,
  },
  quickBtn: {
    padding: 12,
    marginRight: 8,
    width: 180,
  },
  quickBtnTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 4,
  },
  quickBtnBody: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 17,
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 10,
  },
  textArea: {
    height: 70,
    textAlignVertical: "top",
  },
  sendBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
  },
  sendBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
});
