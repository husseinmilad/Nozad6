import type { CapacitorConfig } from "@capacitor/cli";

/**
 * پیکربندی اپ نیتیو (Android). همان بیلد وبِ تک‌فایلی داخل WebView اجرا می‌شود؛
 * داده‌ها (IndexedDB) در سندباکس خود اپ می‌مانند و هیچ سروری در کار نیست.
 * تشخیص پلتفرم در کد: `src/lib/platform.ts`
 */
const config: CapacitorConfig = {
  appId: "ir.gahvareh.app",
  appName: "گهواره",
  webDir: "dist",
  android: {
    // رنگ نوار وضعیت با تم تیرهٔ هدر برنامه هماهنگ است
    backgroundColor: "#0e1f3d",
  },
  server: {
    androidScheme: "https",
  },
};

export default config;
