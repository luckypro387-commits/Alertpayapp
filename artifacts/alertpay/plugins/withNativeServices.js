const { withAndroidManifest, withDangerousMod } = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

// ── Manifest entries ────────────────────────────────────────────────────────
function withManifestEntries(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults;
    const app = manifest.manifest.application[0];

    if (!app.receiver) app.receiver = [];
    if (!app.service) app.service = [];

    // ── SMS BroadcastReceiver ──────────────────────────────────────────────
    if (!app.receiver.some((r) => r.$?.["android:name"]?.includes("SmsReceiver"))) {
      app.receiver.push({
        $: {
          "android:name": ".SmsReceiver",
          "android:exported": "true",
          "android:permission": "android.permission.BROADCAST_SMS",
        },
        "intent-filter": [
          {
            $: { "android:priority": "999" },
            action: [
              { $: { "android:name": "android.provider.Telephony.SMS_RECEIVED" } },
            ],
          },
        ],
      });
    }

    // ── Boot Receiver ─────────────────────────────────────────────────────
    if (!app.receiver.some((r) => r.$?.["android:name"]?.includes("BootReceiver"))) {
      app.receiver.push({
        $: {
          "android:name": ".BootReceiver",
          "android:exported": "true",
        },
        "intent-filter": [
          {
            action: [
              { $: { "android:name": "android.intent.action.BOOT_COMPLETED" } },
              { $: { "android:name": "android.intent.action.QUICKBOOT_POWERON" } },
            ],
          },
        ],
      });
    }

    // ── Real Foreground Service ───────────────────────────────────────────
    if (!app.service.some((s) => s.$?.["android:name"]?.includes("AlertPayForegroundService"))) {
      app.service.push({
        $: {
          "android:name": ".AlertPayForegroundService",
          "android:foregroundServiceType": "dataSync",
          "android:exported": "false",
          "android:stopWithTask": "false",
        },
      });
    }

    // ── NotificationListenerService ───────────────────────────────────────
    // This makes AlertPay appear in Settings → Notification Access
    if (!app.service.some((s) => s.$?.["android:name"]?.includes("AlertPayNotificationListener"))) {
      app.service.push({
        $: {
          "android:name": ".AlertPayNotificationListener",
          "android:label": "@string/app_name",
          "android:permission": "android.permission.BIND_NOTIFICATION_LISTENER_SERVICE",
          "android:exported": "true",
        },
        "intent-filter": [
          {
            action: [
              {
                $: {
                  "android:name":
                    "android.service.notification.NotificationListenerService",
                },
              },
            ],
          },
        ],
        "meta-data": [
          {
            $: {
              "android:name": "android.service.notification.default_filter_types",
              "android:value": "conversations|alerting",
            },
          },
        ],
      });
    }

    return config;
  });
}

// ── Copy Kotlin source files ────────────────────────────────────────────────
function withKotlinFiles(config) {
  return withDangerousMod(config, [
    "android",
    async (config) => {
      const packageName =
        config.android?.package ?? "com.luckypro.alertpay";
      const packagePath = packageName.replace(/\./g, "/");
      const kotlinDir = path.join(
        config.modRequest.platformProjectRoot,
        "app/src/main/java",
        packagePath,
      );
      fs.mkdirSync(kotlinDir, { recursive: true });

      const pluginsDir = path.join(config.modRequest.projectRoot, "plugins");
      const files = [
        "SmsReceiver.kt",
        "AlertPayForegroundService.kt",
        "AlertPayNotificationListener.kt",
        "BootReceiver.kt",
      ];

      for (const file of files) {
        const src = path.join(pluginsDir, file);
        const dst = path.join(kotlinDir, file);
        if (fs.existsSync(src)) {
          let content = fs.readFileSync(src, "utf8");
          content = content.replace(/PACKAGE_NAME/g, packageName);
          fs.writeFileSync(dst, content);
        }
      }

      return config;
    },
  ]);
}

module.exports = function withNativeServices(config) {
  config = withManifestEntries(config);
  config = withKotlinFiles(config);
  return config;
};
