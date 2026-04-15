import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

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
  ignoreUnknownSenders: boolean;
  monitoringActive: boolean;
  otpDetection: boolean;
}

interface AppContextType {
  settings: AppSettings;
  messages: SmsMessage[];
  permissionsGranted: boolean;
  isMonitoringActive: boolean;
  updateSettings: (patch: Partial<AppSettings>) => void;
  addMessage: (msg: Omit<SmsMessage, "id" | "timestamp" | "isRead">) => void;
  markAllRead: () => void;
  clearMessages: () => void;
  setPermissionsGranted: (val: boolean) => void;
  toggleMonitoring: () => void;
  speakMessage: (msg: SmsMessage) => void;
  isSpeaking: boolean;
  unreadCount: number;
}

const defaultSettings: AppSettings = {
  ttsEnabled: true,
  speechRate: 1.0,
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
  const otpPatterns = [
    /\b\d{4,8}\b/,
    /otp/i,
    /one.?time/i,
    /verification/i,
    /code is/i,
    /pin:/i,
  ];
  return otpPatterns.some((p) => p.test(body));
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [messages, setMessages] = useState<SmsMessage[]>([]);
  const [permissionsGranted, setPermissionsGrantedState] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const speakQueueRef = useRef<SmsMessage[]>([]);
  const speakingRef = useRef(false);

  useEffect(() => {
    loadPersistedData();
  }, []);

  async function loadPersistedData() {
    try {
      const [settingsStr, messagesStr, permStr] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.settings),
        AsyncStorage.getItem(STORAGE_KEYS.messages),
        AsyncStorage.getItem(STORAGE_KEYS.permissions),
      ]);
      if (settingsStr) {
        setSettings({ ...defaultSettings, ...JSON.parse(settingsStr) });
      }
      if (messagesStr) {
        const parsed = JSON.parse(messagesStr) as SmsMessage[];
        setMessages(
          parsed.map((m) => ({ ...m, timestamp: new Date(m.timestamp) })),
        );
      }
      if (permStr) {
        setPermissionsGrantedState(JSON.parse(permStr));
      }
    } catch (e) {
    }
  }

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
  }, []);

  const toggleMonitoring = useCallback(() => {
    updateSettings({ monitoringActive: !settings.monitoringActive });
  }, [settings.monitoringActive, updateSettings]);

  const addMessage = useCallback(
    (msg: Omit<SmsMessage, "id" | "timestamp" | "isRead">) => {
      const newMsg: SmsMessage = {
        ...msg,
        id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
        timestamp: new Date(),
        isOtp: detectOtp(msg.body),
        isRead: false,
      };
      setMessages((prev) => {
        const next = [newMsg, ...prev].slice(0, 50);
        AsyncStorage.setItem(
          STORAGE_KEYS.messages,
          JSON.stringify(next.map((m) => ({ ...m, timestamp: m.timestamp.toISOString() }))),
        );
        return next;
      });
      return newMsg;
    },
    [],
  );

  const markAllRead = useCallback(() => {
    setMessages((prev) => {
      const next = prev.map((m) => ({ ...m, isRead: true }));
      AsyncStorage.setItem(
        STORAGE_KEYS.messages,
        JSON.stringify(next.map((m) => ({ ...m, timestamp: m.timestamp.toISOString() }))),
      );
      return next;
    });
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
    AsyncStorage.removeItem(STORAGE_KEYS.messages);
  }, []);

  const processSpeak = useCallback(async () => {
    if (speakingRef.current || speakQueueRef.current.length === 0) return;
    speakingRef.current = true;
    setIsSpeaking(true);

    const msg = speakQueueRef.current.shift()!;
    const text = msg.isOtp
      ? `Alert Pay. OTP from ${msg.sender}. ${msg.body}`
      : `New message from ${msg.sender}. ${msg.body}`;

    try {
      const Speech = await import("expo-speech");
      await new Promise<void>((resolve) => {
        Speech.speak(text, {
          language: "en-US",
          rate: settings.speechRate,
          onDone: () => resolve(),
          onError: () => resolve(),
        });
      });
    } catch (e) {
    }

    speakingRef.current = false;
    setIsSpeaking(false);
    processSpeak();
  }, [settings.speechRate]);

  const speakMessage = useCallback(
    (msg: SmsMessage) => {
      if (!settings.ttsEnabled) return;
      speakQueueRef.current.push(msg);
      processSpeak();
    },
    [settings.ttsEnabled, processSpeak],
  );

  const unreadCount = messages.filter((m) => !m.isRead).length;

  return (
    <AppContext.Provider
      value={{
        settings,
        messages,
        permissionsGranted,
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
