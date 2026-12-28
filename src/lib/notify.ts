import { diffDays, isoOf } from "./jalali";
import type { Reminder } from "./reminders";
import { isNative } from "./platform";
import { nativeNotifyPermission, requestNativeNotifyPermission, showNativeTestNotification } from "./native-notify";

/**
 * اعلان محلی مرورگر. توجه: گهواره سرور ندارد، پس اعلان فقط وقتی ساخته می‌شود
 * که برنامه یک‌بار باز شده باشد و در پس‌زمینه/پیش‌زمینه در حال اجرا باشد؛
 * برای وقتی اپ بسته است، خروجی تقویم (.ics) و بنر داخل خانه پوشش می‌دهند.
 */
const KEY = "gahvareh.notified.v1";

export const notificationsSupported = (): boolean => typeof window !== "undefined" && "Notification" in window;

export const notificationPermission = (): NotificationPermission | "unsupported" =>
  notificationsSupported() ? Notification.permission : "unsupported";

export const requestNotificationPermission = async (): Promise<NotificationPermission | "unsupported"> => {
  if (!notificationsSupported()) return "unsupported";
  try { return await Notification.requestPermission(); } catch { return Notification.permission; }
};

const loadSent = (): Record<string, string> => {
  try { const r = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, string>; return typeof r === "object" && r !== null ? r : {}; }
  catch { return {}; }
};

/** نمایش یک اعلان؛ اگر Service Worker آماده باشد از آن، وگرنه مستقیم از صفحه */
export const showNotification = async (title: string, body: string, url: string, tag: string): Promise<boolean> => {
  if (notificationPermission() !== "granted") return false;
  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) { await reg.showNotification(title, { body, tag, data: { url }, icon: "icons/icon-192.png" }); return true; }
    }
    const n = new Notification(title, { body, tag, icon: "icons/icon-192.png" });
    n.onclick = () => { window.focus(); window.location.hash = url.slice(url.indexOf("#")); n.close(); };
    return true;
  } catch { return false; }
};

const reminderUrl = (r: Reminder): string => `${location.origin}${location.pathname}#/${r.page}`;

/**
 * اعلانِ یادآوری‌های رسیده را نشان می‌دهد و جلوی تکرار را می‌گیرد:
 * هر یادآوری روزی یک‌بار، و موردهای غیرفوری (EPDS و مانند آن) حداکثر هفته‌ای یک‌بار.
 * برمی‌گرداند چند اعلان تازه نشان داده شد.
 */
export const notifyDueReminders = async (list: Reminder[]): Promise<number> => {
  if (notificationPermission() !== "granted" || !list.length) return 0;
  const today = isoOf(new Date());
  const sent = loadSent();
  // پاک‌سازی رکوردهای کهنه تا نقشه بی‌نهایت بزرگ نشود
  for (const [k, v] of Object.entries(sent)) if (diffDays(v, today) > 30) delete sent[k];
  let shown = 0;
  for (const r of list) {
    const last = sent[r.id];
    if (last === today) continue;
    if (r.urgency !== "overdue" && last && diffDays(last, today) < 7) continue;
    if (await showNotification(`گهواره: ${r.title}`, r.body, reminderUrl(r), r.id)) {
      sent[r.id] = today;
      shown++;
    }
  }
  try { localStorage.setItem(KEY, JSON.stringify(sent)); } catch { /* حافظهٔ مرورگر بسته است */ }
  return shown;
};

/** برای دکمهٔ «آزمایش اعلان» در تنظیمات */
export const showTestNotification = (): Promise<boolean> =>
  showNotification("گهواره", "اعلان‌های یادآوری روشن‌اند. واکسن، نوبت پزشک و قطره‌ها را همین‌جا یادآوری می‌کنیم.", `${location.origin}${location.pathname}#/home`, "test");

/* ───────── رابط یکدست وب/نیتیو برای صفحهٔ تنظیمات ───────── */

/** وضعیت مجوز فعلی؛ در نیتیو از پلاگین، در وب از Notification API */
export const currentNotifyPermission = async (): Promise<string> =>
  isNative ? nativeNotifyPermission() : notificationPermission();

/** درخواست مجوز؛ در نیتیو پنجرهٔ سیستم اندروید می‌آید */
export const askNotifyPermission = async (): Promise<string> =>
  isNative ? requestNativeNotifyPermission() : requestNotificationPermission();

/** تست اعلان در هر دو پلتفرم */
export const showAnyTestNotification = async (): Promise<boolean> =>
  isNative ? showNativeTestNotification() : showTestNotification();
