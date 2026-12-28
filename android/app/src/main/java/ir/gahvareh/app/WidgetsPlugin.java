package ir.gahvareh.app;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * پل JS به ویجت‌های صفحهٔ اصلی: اسنپ‌شات وضعیت امروز (JSON آمادهٔ نمایش از src/lib/widgets.ts)
 * را در SharedPreferences می‌نویسد و به‌روزرسانی هر دو ویجت را پخش می‌کند.
 */
@CapacitorPlugin(name = "Widgets")
public class WidgetsPlugin extends Plugin {

    @PluginMethod
    public void sync(PluginCall call) {
        String data = call.getString("data", "{}");
        Context ctx = getContext();
        ctx.getSharedPreferences("gahvareh_widget", Context.MODE_PRIVATE)
                .edit()
                .putString("snapshot", data)
                .apply();

        AppWidgetManager manager = AppWidgetManager.getInstance(ctx);
        Class<?>[] providers = { StatusWidgetProvider.class, CharityWidgetProvider.class };
        for (Class<?> provider : providers) {
            int[] ids = manager.getAppWidgetIds(new ComponentName(ctx, provider));
            if (ids.length == 0) continue;
            Intent intent = new Intent(ctx, provider);
            intent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
            ctx.sendBroadcast(intent);
        }
        call.resolve();
    }
}
