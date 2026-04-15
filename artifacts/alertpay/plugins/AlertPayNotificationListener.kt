package PACKAGE_NAME

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/**
 * AlertPayNotificationListener
 *
 * Declaring this service makes AlertPay appear in:
 *   Settings → Notification Access
 *
 * The user must grant access there for AlertPay to read notifications
 * from other apps (useful for intercepting payment/bank alerts even
 * when they arrive as notifications rather than raw SMS).
 */
class AlertPayNotificationListener : NotificationListenerService() {

    override fun onListenerConnected() {
        super.onListenerConnected()
        // Listener is now active — AlertPay has Notification Access
    }

    override fun onListenerDisconnected() {
        super.onListenerDisconnected()
        // Try to reconnect
        requestRebind(componentName)
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        super.onNotificationPosted(sbn)
        if (sbn == null) return

        // Ignore our own notifications to avoid feedback loops
        if (sbn.packageName == packageName) return

        val extras = sbn.notification?.extras ?: return
        val title = extras.getString("android.title") ?: return
        val text = extras.getCharSequence("android.text")?.toString() ?: return

        // Look for financial / OTP notifications from other apps
        val isFinancial = isFinancialNotification(sbn.packageName, title, text)
        if (!isFinancial) return

        // Forward to foreground service for TTS playback
        val intent = android.content.Intent(this, AlertPayForegroundService::class.java).apply {
            action = AlertPayForegroundService.ACTION_NEW_SMS
            putExtra("sender", title)
            putExtra("body", text)
        }
        try {
            startForegroundService(intent)
        } catch (_: Exception) {}
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification?) {
        super.onNotificationRemoved(sbn)
    }

    private fun isFinancialNotification(pkg: String, title: String, text: String): Boolean {
        val financialKeywords = listOf(
            "otp", "one-time", "verification", "debit", "credit", "payment",
            "transaction", "bank", "upi", "₹", "rs.", "inr", "balance",
            "pin", "password reset", "code",
        )
        val combined = "$title $text".lowercase()
        return financialKeywords.any { combined.contains(it) }
    }
}
