package ir.gahvareh.app;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintJob;
import android.print.PrintManager;
import android.webkit.WebView;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * پل چاپ WebView به PrintManager سیستم اندروید.
 * WebView.createPrintDocumentAdapter محتوای صفحه را با همان CSS چاپ موجود
 * (کلاس‌های no-print و ‎@media print‎) به چاپگر یا «ذخیره PDF» می‌فرستد.
 * در JS از مسیر ‎src/lib/printer.ts‎ صدا زده می‌شود.
 */
@CapacitorPlugin(name = "Printer")
public class PrinterPlugin extends Plugin {

    @PluginMethod
    public void print(PluginCall call) {
        String jobName = call.getString("jobName", "گهواره");
        WebView webView = getBridge().getWebView();
        PrintManager printManager = (PrintManager) getContext().getSystemService(Context.PRINT_SERVICE);
        PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter(jobName);
        PrintAttributes attributes = new PrintAttributes.Builder().build();
        PrintJob printJob = printManager.print(jobName, adapter, attributes);
        if (printJob != null) {
            call.resolve();
        } else {
            call.reject("چاپ شروع نشد");
        }
    }
}
