package ir.gahvareh.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;

/**
 * ویجت «صدقه و ثبت سریع»: درگاه صدقهٔ کمیته امداد و خیریهٔ محک (باز شدن در مرورگر سیستم)
 * + ورود سریع به ثبت روزانهٔ برنامه.
 */
public class CharityWidgetProvider extends AppWidgetProvider {

    private static PendingIntent openUrl(Context ctx, String url, int requestCode) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(
                ctx,
                requestCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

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
        for (int widgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(ctx.getPackageName(), R.layout.widget_charity);
            views.setOnClickPendingIntent(R.id.w_char_emdad, openUrl(ctx, "https://sama.emdad.ir/Sama", 101));
            views.setOnClickPendingIntent(R.id.w_char_mahak, openUrl(ctx, "https://mahak-charity.org/online-payment/", 102));
            views.setOnClickPendingIntent(R.id.w_char_quick, openApp(ctx, "gahvareh://tracker"));
            manager.updateAppWidget(widgetId, views);
        }
    }
}
