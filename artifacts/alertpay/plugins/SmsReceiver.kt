package PACKAGE_NAME

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Telephony
import androidx.core.app.NotificationCompat

class SmsReceiver : BroadcastReceiver() {

    companion object {
        const val SMS_CHANNEL_ID = "alertpay_sms"
        const val SMS_CHANNEL_NAME = "SMS Messages"
    }

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return

        val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent)
        if (messages.isNullOrEmpty()) return

        val sender = messages[0].originatingAddress ?: "Unknown"
        val body = messages.joinToString("") { it.messageBody }

        // Ensure foreground service is running
        val fgIntent = Intent(context, AlertPayForegroundService::class.java).apply {
            action = AlertPayForegroundService.ACTION_NEW_SMS
            putExtra("sender", sender)
            putExtra("body", body)
            putExtra("unread", 1)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.startForegroundService(fgIntent)
        } else {
            context.startService(fgIntent)
        }

        // Show an individual high-priority notification for this SMS
        showSmsNotification(context, sender, body)
    }

    private fun showSmsNotification(context: Context, sender: String, body: String) {
        val notificationManager =
            context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                SMS_CHANNEL_ID,
                SMS_CHANNEL_NAME,
                NotificationManager.IMPORTANCE_HIGH,
            ).apply {
                description = "Incoming SMS alerts"
                enableVibration(true)
            }
            notificationManager.createNotificationChannel(channel)
        }

        val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
        val pendingIntent = PendingIntent.getActivity(
            context,
            0,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

        // Replay action
        val replayIntent = Intent(context, AlertPayForegroundService::class.java).apply {
            action = AlertPayForegroundService.ACTION_NEW_SMS
            putExtra("sender", sender)
            putExtra("body", body)
            putExtra("replay", true)
        }
        val replayPending = PendingIntent.getService(
            context,
            System.currentTimeMillis().toInt(),
            replayIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

        val isOtp = body.contains(Regex("\\b\\d{4,8}\\b")) ||
            body.contains(Regex("otp|one.?time|verification|code is|pin:", RegexOption.IGNORE_CASE))

        val notification = NotificationCompat.Builder(context, SMS_CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_dialog_email)
            .setContentTitle(if (isOtp) "OTP from $sender" else sender)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)
            .addAction(android.R.drawable.ic_media_play, "Replay", replayPending)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .build()

        notificationManager.notify(System.currentTimeMillis().toInt(), notification)
    }
}
