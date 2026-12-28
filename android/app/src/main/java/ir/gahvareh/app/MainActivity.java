package ir.gahvareh.app;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // پلاگین چاپ سفارشی (PrintManager) — تعریف در PrinterPlugin.java
        registerPlugin(PrinterPlugin.class);
        // هم‌گام‌سازی اسنپ‌شات ویجت‌های صفحهٔ اصلی — تعریف در WidgetsPlugin.java
        registerPlugin(WidgetsPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
