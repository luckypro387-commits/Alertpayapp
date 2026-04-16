import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Platform } from "react-native";

import {
  registerNotificationCategories,
  showForegroundNotification,
  showSmsNotification,
  startBackgroundService,
  stopBackgroundService,
  updateForegroundNotification,
} from "@/services/foregroundService";

export interface SmsMessage {
  id: string;
  sender: string;
  body: string;
  timestamp: Date;
  isOtp: boolean;
  isRead: boolean;
}

export interface AppSettings {
  ttsEnabled: boolean;
  speechRate: number;
  speechPitch: number;
  speechLanguage: string;
  otpReadDigitByDigit: boolean;
  ignoreUnknownSenders: boolean;
  monitoringActive: boolean;
  otpDetection: boolean;
}

interface AppContextType {
  settings: AppSettings;
  messages: SmsMessage[];
  permissionsGranted: boolean;
  isLoading: boolean;
  isMonitoringActive: boolean;
  updateSettings: (patch: Partial<AppSettings>) => void;
  addMessage: (
    msg: Omit<SmsMessage, "id" | "timestamp" | "isRead">,
  ) => SmsMessage;
  markAllRead: () => void;
  clearMessages: () => void;
  setPermissionsGranted: (val: boolean) => Promise<void>;
  toggleMonitoring: () => void;
  speakMessage: (msg: SmsMessage) => void;
  isSpeaking: boolean;
  unreadCount: number;
}

const defaultSettings: AppSettings = {
  ttsEnabled: true,
  speechRate: 1.0,
  speechPitch: 1.0,
  speechLanguage: "en-IN",
  otpReadDigitByDigit: true,
  ignoreUnknownSenders: false,
  monitoringActive: true,
  otpDetection: true,
};

const AppContext = createContext<AppContextType | null>(null);

const STORAGE_KEYS = {
  settings: "alertpay_settings",
  messages: "alertpay_messages",
  permissions: "alertpay_permissions",
};

function detectOtp(body: string): boolean {
  return /\b\d{4,8}\b/.test(body) ||
    /otp|one.?time|verification|code is|pin:|passcode/i.test(body);
}

function extractOtpCode(body: string): string | null {
  const m = body.match(/\b(\d{4,8})\b/);
  return m ? m[1] : null;
}

function digitByDigit(code: string): string {
  return code.split("").join(", ");
}

function formatForSpeech(text: string): string {
  return text
    .replace(/₹\s*/g, "rupees ")
    .replace(/Rs\.?\s*/gi, "rupees ")
    .replace(/INR\s*/gi, "rupees ")
    .replace(/\$/g, "dollars ")
    .replace(/&/g, " and ")
    .replace(/%/g, " percent ")
    .replace(/\bUPI\b/g, "U P I")
    .replace(/\bATM\b/g, "A T M")
    .replace(/\bOTP\b/gi, "O T P")
    .replace(/\bPIN\b/gi, "P I N");
}

function serializeMessages(msgs: SmsMessage[]) {
  return msgs.map((m) => ({ ...m, timestamp: m.timestamp.toISOString() }));
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [messages, setMessages] = useState<SmsMessage[]>([]);
  const [permissionsGranted, setPermissionsGrantedState] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const speakQueueRef = useRef<SmsMessage[]>([]);
  const speakingRef = useRef(false);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Load persisted data
  useEffect(() => {
    (async () => {
      try {
        const [settingsStr, messagesStr, permStr] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.settings),
          AsyncStorage.getItem(STORAGE_KEYS.messages),
          AsyncStorage.getItem(STORAGE_KEYS.permissions),
        ]);
        if (settingsStr) setSettings({ ...defaultSettings, ...JSON.parse(settingsStr) });
        if (messagesStr) {
          const parsed = JSON.parse(messagesStr) as Array<SmsMessage & { timestamp: string }>;
          setMessages(parsed.map((m) => ({ ...m, timestamp: new Date(m.timestamp) })));
        }
        if (permStr) setPermissionsGrantedState(JSON.parse(permStr));
      } catch {}
      setIsLoading(false);
    })();
  }, []);

  // Start/stop foreground service when monitoring toggle changes
  useEffect(() => {
    if (Platform.OS === "web") return;
    if (permissionsGranted) {
      if (settings.monitoringActive) {
        registerNotificationCategories();
        startBackgroundService();
        showForegroundNotification(messages.filter((m) => !m.isRead).length);
      } else {
        stopBackgroundService();
      }
    }
  }, [settings.monitoringActive, permissionsGranted]);

  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(next));
      return next;
    });
  }, []);

  const setPermissionsGranted = useCallback(async (val: boolean) => {
    setPermissionsGrantedState(val);
    await AsyncStorage.setItem(STORAGE_KEYS.permissions, JSON.stringify(val));
    if (val && Platform.OS !== "web") {
      await registerNotificationCategories();
      await startBackgroundService();
      await showForegroundNotification(0);
    }
  }, []);

  const toggleMonitoring = useCallback(() => {
    updateSettings({ monitoringActive: !settingsRef.current.monitoringActive });
  }, [updateSettings]);

  const addMessage = useCallback(
    (msg: Omit<SmsMessage, "id" | "timestamp" | "isRead">): SmsMessage => {
      const newMsg: SmsMessage = {
        ...msg,
        id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
        timestamp: new Date(),
        isOtp: detectOtp(msg.body),
        isRead: false,
      };
      setMessages((prev) => {
        const next = [newMsg, ...prev].slice(0, 50);
        const unread = next.filter((m) => !m.isRead).length;
        AsyncStorage.setItem(STORAGE_KEYS.messages, JSON.stringify(serializeMessages(next)));
        // Update the persistent foreground notification with unread count
        if (Platform.OS !== "web" && settingsRef.current.monitoringActive) {
          const body = newMsg.isOtp
            ? `OTP from ${newMsg.sender} · ${unread} unread`
            : `Message from ${newMsg.sender} · ${unread} unread`;
          updateForegroundNotification(body, unread);
        }
        return next;
      });
      // Show a per-message notification
      if (Platform.OS !== "web" && settingsRef.current.monitoringActive) {
        showSmsNotification(newMsg.sender, newMsg.body, newMsg.id);
      }
      return newMsg;
    },
    [],
  );

  const markAllRead = useCallback(() => {
    setMessages((prev) => {
      const next = prev.map((m) => ({ ...m, isRead: true }));
      AsyncStorage.setItem(STORAGE_KEYS.messages, JSON.stringify(serializeMessages(next)));
      if (Platform.OS !== "web") {
        showForegroundNotification(0);
      }
      return next;
    });
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
    AsyncStorage.removeItem(STORAGE_KEYS.messages);
    if (Platform.OS !== "web") {
      showForegroundNotification(0);
    }
  }, []);

  const processSpeak = useCallback(async () => {
    if (speakingRef.current || speakQueueRef.current.length === 0) return;
    speakingRef.current = true;
    setIsSpeaking(true);
    const msg = speakQueueRef.current.shift()!;
    const s = settingsRef.current;

    let text: string;
    if (msg.isOtp && s.otpDetection) {
      const otpCode = extractOtpCode(msg.body);
      if (otpCode && s.otpReadDigitByDigit) {
        text = `OTP from ${msg.sender}. Your code is, ${digitByDigit(otpCode)}.`;
      } else {
        text = `OTP from ${msg.sender}. ${formatForSpeech(msg.body)}`;
      }
    } else {
      text = `Message from ${msg.sender}. ${formatForSpeech(msg.body)}`;
    }

    try {
      const Speech = await import("expo-speech");
      await new Promise<void>((resolve) => {
        Speech.speak(text, {
          language: s.speechLanguage,
          rate: s.speechRate,
          pitch: s.speechPitch,
          onDone: resolve,
          onError: () => resolve(),
        });
      });
    } catch {}
    speakingRef.current = false;
    setIsSpeaking(false);
    processSpeak();
  }, []);

  const speakMessage = useCallback(
    (msg: SmsMessage) => {
      if (!settingsRef.current.ttsEnabled) return;
      speakQueueRef.current.push(msg);
      processSpeak();
    },
    [processSpeak],
  );

  const unreadCount = messages.filter((m) => !m.isRead).length;

  return (
    <AppContext.Provider
      value={{
        settings,
        messages,
        permissionsGranted,
        isLoading,
        isMonitoringActive: settings.monitoringActive,
        updateSettings,
        addMessage,
        markAllRead,
        clearMessages,
        setPermissionsGranted,
        toggleMonitoring,
        speakMessage,
        isSpeaking,
        unreadCount,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
