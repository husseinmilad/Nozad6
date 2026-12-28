package ir.gahvareh.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;

import org.json.JSONObject;

/**
 * ویجت «امروز نوزاد»: وضعیت امروز (آخرین شیر، نوبت‌ها، خواب، پوشک) + یادآوری پیش رو + ثبت سریع.
 * داده از SharedPreferences با نام gahvareh_widget خوانده می‌شود؛ پر کردنش با پلاگین Widgets
 * از سمت JS انجام می‌شود (src/lib/widgets.ts). لمس دکمه‌ها دیپ‌لینک gahvareh:// می‌فرستد
 * که Capacitor آن را به رویداد appUrlOpen تبدیل می‌کند.
 */
public class StatusWidgetProvider extends AppWidgetProvider {

    private static PendingIntent openApp(Context ctx, String deepLink) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(deepLink));
        intent.setComponent(new ComponentName(ctx, MainActivity.class));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(
                ctx,
                deepLink.hashCode(),
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager manager, int[] appWidgetIds) {
        JSONObject snap = null;
        try {
            String raw = ctx.getSharedPreferences("gahvareh_widget", Context.MODE_PRIVATE)
                    .getString("snapshot", "{}");
            snap = new JSONObject(raw);
        } catch (Exception ignored) {
            snap = null;
        }

        for (int widgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(ctx.getPackageName(), R.layout.widget_status);
            String babyName = snap != null ? snap.optString("babyName", "") : "";
            if (babyName.isEmpty()) {
                views.setTextViewText(R.id.w_status_title, "گهواره");
                views.setTextViewText(R.id.w_status_age, "برای دیدن وضعیت امروز نوزاد، برنامه را باز کنید");
                views.setTextViewText(R.id.w_status_feed, "");
                views.setTextViewText(R.id.w_status_stats, "");
                views.setTextViewText(R.id.w_status_sleep, "");
                views.setTextViewText(R.id.w_status_next, "صدقه امروز را فراموش نکنید");
            } else {
                views.setTextViewText(R.id.w_status_title, babyName);
                views.setTextViewText(R.id.w_status_age, snap.optString("ageText", ""));
                views.setTextViewText(R.id.w_status_feed, snap.optString("lastFeedLine", ""));
                views.setTextViewText(R.id.w_status_stats, snap.optString("feedsLine", ""));
                views.setTextViewText(R.id.w_status_sleep, snap.optString("sleepWetLine", ""));
                views.setTextViewText(R.id.w_status_next, snap.optString("nextText", ""));
                views.setTextViewText(R.id.w_status_time, snap.optString("updatedAt", ""));
            }

            String nextDeep = snap != null ? snap.optString("nextDeep", "gahvareh://reminders") : "gahvareh://reminders";
            if (nextDeep == null || nextDeep.isEmpty()) nextDeep = "gahvareh://reminders";

            views.setOnClickPendingIntent(R.id.w_status_root, openApp(ctx, "gahvareh://home"));
            views.setOnClickPendingIntent(R.id.w_status_next, openApp(ctx, nextDeep));
            views.setOnClickPendingIntent(R.id.w_btn_feed, openApp(ctx, "gahvareh://log/breast"));
            views.setOnClickPendingIntent(R.id.w_btn_diaper, openApp(ctx, "gahvareh://log/diaper"));
            views.setOnClickPendingIntent(R.id.w_btn_sleep, openApp(ctx, "gahvareh://log/sleep"));

            manager.updateAppWidget(widgetId, views);
        }
    }
}
