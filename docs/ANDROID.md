# نسخهٔ اندروید (APK مستقل)

گهواره علاوه بر PWA، به‌صورت اپ نیتیو اندروید هم ساخته می‌شود: همان بیلد وب تک‌فایلی
داخل WebView سیستمی اجرا می‌شود (Capacitor 9). داده‌ها (IndexedDB) در سندباکس خود اپ
می‌مانند و هیچ سروری در کار نیست — فایل APK بی‌نیاز از اینترنت و حساب کاربری کار می‌کند.

- نام پکیج (applicationId): `ir.gahvareh.app` — **ثابت نگهش دارید**؛ تغییرش یعنی اپ تازه و از دست رفتن دادهٔ نصب‌های قبلی.
- حداقل اندروید: ۸ (minSdk 26)؛ هدف: اندروید ۱۷ (targetSdk 37).

## تفاوت‌های نسخهٔ نیتیو با وب

| قابلیت | وب (PWA) | APK |
|---|---|---|
| اعلان یادآوری | فقط وقتی برنامه باز/نصب‌شده در پس‌زمینه است | زمان‌بندی‌شدهٔ سیستم؛ حتی با برنامهٔ بسته هم می‌رسد (۱۴ روز آینده، به‌روزرسانی خودکار با تغییر ثبت‌ها) |
| دانلود خروجی (CSV، ‎.ics، پشتیبان) | دانلود مستقیم فایل | نوشتن فایل + برگهٔ اشتراک‌گذاری سیستم (ذخیره در Drive و…) |
| چاپ گزارش پزشک | `window.print()` مرورگر | PrintManager سیستم (چاپگر یا «ذخیره PDF») — پلاگین `PrinterPlugin.java` |
| دکمهٔ برگشت اندروید | — | صفحهٔ قبل، و در خانه کمینه‌سازی برنامه |
| Service Worker و «نصب برنامه» | فعال | خاموش (در WebView معنا ندارند) — تشخیص در `src/lib/platform.ts` |

## ساخت لوکال

پیش‌نیازها: Node.js 24 (CLI کپاسیتر ۹)، JDK 21، و Android SDK (نصب با Android Studio یا خط فرمان).

```bash
npm ci
npm run android:sync          # بیلد وب + هم‌گام‌سازی assets در پروژهٔ اندروید
cd android && ./gradlew assembleDebug   # APK اشکال‌زدایی: app/build/outputs/apk/debug/app-debug.apk
# نصب روی گوشی وصل‌شده:
adb install app/build/outputs/apk/debug/app-debug.apk
```

باز کردن پروژه در Android Studio: `npm run android:open`

تست روی دستگاه واقعی برای این موارد حیاتی است: ماندن داده بعد از بستن/بازکردن اپ و بعد از نصب نسخهٔ تازه (آپدیت)، رسیدن اعلانِ زمان‌بندی‌شده، انتخاب عکس خاطره، و باز شدن برگهٔ اشتراک خروجی‌ها.

## ساخت خودکار (GitHub Actions)

ورک‌فلو `.github/workflows/android.yml` با اجرای دستی (Actions ← Android APK ← Run) یا با هر تگ `v…`:

- همیشه `app-debug.apk` (امضاشده با کلید اشکال‌زدایی، قابل نصب برای تست) را به‌صورت artifact می‌سازد.
- اگر سکرت‌های کلید امضا ست باشند، نسخهٔ انتشار امضاشده (APK و AAB گوگل‌پلی) هم ساخته می‌شود؛ روی تگ، هر سه فایل در GitHub Release منتشر می‌شوند.

## کلید امضا (مهم‌ترین دارایی پروژه)

بدون کلید امضا، کاربران نصب‌شده آپدیت نمی‌گیرند. یک‌بار بسازید و جایی امن (مدیر گذرواژه + یک نسخهٔ رمزنگاری‌شدهٔ آفلاین) نگهش دارید:

```bash
keytool -genkeypair -v -keystore release.keystore -alias gahvareh \
  -keyalg RSA -keysize 2048 -validity 10000
```

سپس در GitHub ← Settings ← Secrets ← Actions این چهار سکرت را بگذارید:

- `ANDROID_KEYSTORE_BASE64` — خروجی `base64 -w0 release.keystore`
- `ANDROID_STORE_PASSWORD`، `ANDROID_KEY_ALIAS` (مثلاً gahvareh)، `ANDROID_KEY_PASSWORD`

لوکال هم می‌توانید `android/keystore.properties` بسازید (در `.gitignore` است و هرگز کامیت نمی‌شود):

```properties
storeFile=app/release.keystore
storePassword=…
keyAlias=gahvareh
keyPassword=…
```

## انتشار در گوگل‌پلی (اختیاری)

- فایل لازم: **AAB** (از بیلد انتشار امضاشده).
- هزینهٔ حساب توسعه‌دهنده: یک‌بار ۲۵ دلار (Google Play Console).
- اطلاعات حریم خصوصی: چون داده‌ای از دستگاه خارج نمی‌شود، در بخش Data Safety گزینهٔ «عدم جمع‌آوری داده» درست است؛ یک صفحهٔ Privacy Policy ساده هم در سایت پروژه بگذارید.
- گوگل هر سال حداقل `targetSdk` را بالا می‌برد؛ `android/variables.gradle` را سالانه با قالب تازهٔ Capacitor به‌روز کنید.

## آیکون و اسپلش

منبع: `assets/icon.png` (ساخته‌شده از `public/icons/icon.svg` با رندر ۱۰۲۴) و `assets/splash.png` (۲۷۳۲×۲۷۳۲، پس‌زمینهٔ سرمه‌ای). بعد از هر تغییر آیکون:

```bash
npm run android:assets
```
