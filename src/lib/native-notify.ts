import { VISITS } from "@/data/schedule";
import { addDays, atTime, diffDays, fa, fmtDate, type ISO } from "./jalali";
import { occurrencesBetween } from "./reminders";
import { ageInfo, type Appointment, type Baby, type CustomReminder, type Epds } from "./store";
import { isNative } from "./platform";

/**
 * اعلانِ زمان‌بندی‌شدهٔ نیتیو (فقط APK): برخلاف نسخهٔ وب که فقط هنگام باز بودن
 * برنامه اعلان می‌داد، این‌جا موعدهای ۱۴ روز آینده با AlarmManager سیستم رزرو
 * می‌شوند و حتی با برنامهٔ بسته هم یادآوری می‌رسند. ساعت‌ها از همان داده‌هایی
 * ساخته می‌شوند که بنر خانه و صفحهٔ یادآور نشان می‌دهند (dueReminders).
 */

export interface ScheduleInput {
  baby: Baby;
  today: ISO;
  checks: Record<string, ISO>;
  daily: Record<string, true>;
  appts: Appointment[];
  epds: Epds[];
  custom: CustomReminder[];
  reminderHour?: string;
}

export interface ScheduleEntry {
  id: number;
  title: string;
  body: string;
  at: Date;
  url: string;
}

export const SCHEDULE_HORIZON_DAYS = 14;
const MAX_ENTRIES = 60;

/** شناسهٔ عددی پایدار برای هر یادآوری تا بتوان آن را بعداً لغو/جایگزین کرد */
const hashId = (s: string): number => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return (h % 2_000_000_000) + 1;
};

/**
 * فهرست اعلان‌های ۱۴ روز آینده را می‌سازد (خالص و قابل تست؛ بدون هیچ فراخوانی نیتیو).
 * زمان‌های گذشته کنار گذاشته می‌شوند؛ موردهای عقب‌افتاده در نخستین نوصتِ ساعت روزانه می‌آیند.
 */
export const buildSchedule = (input: ScheduleInput, now: Date): ScheduleEntry[] => {
  const { baby, today, checks, daily, appts, epds, custom, reminderHour } = input;
  const out: ScheduleEntry[] = [];
  if (!baby.id) return out;
  const hour = reminderHour && /^([01]\d|2[0-3]):[0-5]\d$/.test(reminderHour) ? reminderHour : "09:00";
  const horizonEnd = addDays(today, SCHEDULE_HORIZON_DAYS);
  const soonest = now.getTime() + 60_000;
  const atISO = (d: ISO, hhmm: string): Date => new Date(atTime(d, hhmm));
  const nextHourDate = (): ISO => {
    const t = atISO(today, hour);
    return t.getTime() > soonest ? today : addDays(today, 1);
  };
  const push = (key: string, title: string, body: string, d: ISO, hhmm: string, url: string): void => {
    const at = atISO(d, hhmm);
    if (at.getTime() <= soonest) return;
    out.push({ id: hashId(key), title, body, at, url });
  };

  // واکسن و مراقبت: موعدهای پیش رو در بازه؛ عقب‌افتاده در نخستین ساعت روزانه
  for (const v of VISITS) {
    if (checks[`${baby.id}|visit:${v.id}`]) continue;
    const d = v.at(baby.birthDate);
    const until = v.until?.(baby.birthDate) ?? d;
    if (today > until) {
      push(`visit:${v.id}:overdue`, v.title, `مهلتش ${fmtDate(until, "long")} گذشته است؛ همین هفته به مرکز بهداشت یا مطب مراجعه کنید.`, nextHourDate(), hour, "#/vaccines");
    } else if (d <= horizonEnd) {
      push(`visit:${v.id}`, v.title, `موعد: ${fmtDate(d, "long")} — کارت واکسن را همراه ببرید.`, d > today ? d : nextHourDate(), hour, "#/vaccines");
    }
  }

  // نوبت‌های پزشک
  for (const a of appts) {
    if (a.babyId !== baby.id || a.done || a.date < today || a.date > horizonEnd) continue;
    const when = `${a.date === today ? "امروز" : fmtDate(a.date, "long")}${a.time ? `، ساعت ${fa(a.time.replace(":", " و "))}` : ""}${a.place ? `، ${a.place}` : ""}`;
    push(`appt:${a.id}`, a.title, when, a.date, a.time ?? hour, "#/vaccines");
  }

  // یادآورهای ساختِ کاربر با ساعت و تکرار خودشان
  for (const r of custom) {
    if (r.babyId !== baby.id) continue;
    const timeText = r.time ? `، ساعت ${fa(r.time.replace(":", " و "))}` : "";
    const tail = r.note ? ` — ${r.note}` : "";
    for (const d of occurrencesBetween(r, today, horizonEnd)) {
      if (r.doneDates.includes(d)) continue;
      push(`custom:${r.id}:${d}`, r.title, `${fmtDate(d, "long")}${timeText}${tail}`, d, r.time ?? hour, "#/reminders");
    }
    if (r.repeat === "none" && r.date < today && r.date >= addDays(today, -30) && !r.doneDates.includes(r.date)) {
      push(`custom:${r.id}:overdue`, r.title, `موعدش ${fmtDate(r.date, "long")} بود و هنوز انجام‌شده نخورده است.${tail}`, nextHourDate(), r.time ?? hour, "#/reminders");
    }
  }

  // قطره‌های روزانه فقط برای ۷ روز آینده رزرو می‌شوند تا فهرست اعلان‌ها سبک بماند
  for (let i = 0; i < 7; i++) {
    const d = addDays(today, i);
    const age = ageInfo(baby, d);
    if (age.days >= 3 && !daily[`${baby.id}|${d}|t-vit`]) {
      push(`vit:${d}`, "قطرهٔ آ+د یا مولتی‌ویتامین", "قطرهٔ امروز را بدهید (۲۵ قطره، طبق برنامهٔ کشوری).", d, hour, "#/home");
    }
    if (age.months >= 6 && !daily[`${baby.id}|${d}|t-iron`]) {
      push(`iron:${d}`, "قطرهٔ آهن", "قطرهٔ آهن را بین دو وعدهٔ شیر بدهید.", d, hour, "#/home");
    }
  }

  // پرسش‌نامهٔ ادینبورگ مادر
  const lastEpds = epds.map((e) => e.date).sort().pop();
  const epdsDue = lastEpds ? addDays(lastEpds, 14) : addDays(baby.birthDate, 42);
  if ((lastEpds || ageInfo(baby, today).days >= 42) && epdsDue <= horizonEnd && diffDays(epdsDue, today) >= -7) {
    push("epds", "حال دلتان چطور است؟", "وقتِ پر کردنِ دوبارهٔ پرسش‌نامهٔ ادینبورگ است (دو دقیقه).", epdsDue > today ? epdsDue : nextHourDate(), hour, "#/mother");
  }

  return out.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, MAX_ENTRIES);
}

/* ───────── هم‌گام‌سازی با سیستم (فقط نیتیو) ───────── */

const IDS_KEY = "gahvareh.scheduled.v1";
const loadIds = (): number[] => {
  try {
    const v = JSON.parse(localStorage.getItem(IDS_KEY) ?? "[]") as unknown;
    return Array.isArray(v) ? v.filter((x): x is number => typeof x === "number") : [];
  } catch { return []; }
};
const saveIds = (ids: number[]): void => {
  try { localStorage.setItem(IDS_KEY, JSON.stringify(ids)); } catch { /* حافظهٔ مرورگر بسته است */ }
};

let syncToken = 0;

/** فهرست اعلان‌های رزروشده را با وضعیت تازه یکی می‌کند: لغو قبلی‌ها + رزرو تازه. */
export const syncNativeReminders = async (input: ScheduleInput): Promise<number> => {
  if (!isNative) return 0;
  const my = ++syncToken;
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  const perm = await LocalNotifications.checkPermissions();
  if (perm.display !== "granted") return 0;
  const entries = buildSchedule(input, new Date());
  const prev = loadIds();
  if (prev.length) {
    try { await LocalNotifications.cancel({ notifications: prev.map((id) => ({ id })) }); } catch { /* لغو قبلی‌ها حیاتی نیست */ }
  }
  if (my !== syncToken) return 0;
  if (entries.length) {
    // allowWhileIdle=false: بدون مجوز هشدار دقیق، سیستم در چند دقیقهٔ موعد تحویل می‌دهد — برای یادآوری کافی است
    await LocalNotifications.schedule({
      notifications: entries.map((e) => ({
        id: e.id, title: e.title, body: e.body,
        schedule: { at: e.at, allowWhileIdle: false },
        extra: { url: e.url },
      })),
    });
  }
  saveIds(entries.map((e) => e.id));
  return entries.length;
};

/** همهٔ اعلان‌های رزروشده را لغو می‌کند (مثلاً وقتی کاربر از تنظیمات خاموش می‌کند). */
export const cancelNativeReminders = async (): Promise<void> => {
  if (!isNative) return;
  syncToken++;
  const prev = loadIds();
  saveIds([]);
  if (!prev.length) return;
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  try { await LocalNotifications.cancel({ notifications: prev.map((id) => ({ id })) }); } catch { /* بی‌صدا */ }
};

export type NotifyPerm = "granted" | "denied" | "default";

/** وضعیت مجوز اعلان نیتیو (اندروید ۱۳ به بالا مجوز زمان اجرا می‌خواهد). */
export const nativeNotifyPermission = async (): Promise<NotifyPerm> => {
  if (!isNative) return "default";
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  const p = await LocalNotifications.checkPermissions();
  return p.display === "granted" ? "granted" : p.display === "denied" ? "denied" : "default";
};

export const requestNativeNotifyPermission = async (): Promise<NotifyPerm> => {
  if (!isNative) return "default";
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  const p = await LocalNotifications.requestPermissions();
  return p.display === "granted" ? "granted" : p.display === "denied" ? "denied" : "default";
};

/** لمس اعلان نیتیو → پرش به صفحهٔ مربوط (همان مسیریابی هشِ وب) */
export const initNativeNotificationTap = async (): Promise<() => void> => {
  if (!isNative) return () => undefined;
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  const handle = await LocalNotifications.addListener("localNotificationActionPerformed", (e) => {
    const url = (e.notification.extra as { url?: string } | undefined)?.url;
    if (url) window.location.hash = url;
  });
  return () => { void handle.remove(); };
};

/** برای دکمهٔ «آزمایش اعلان» در نسخهٔ نیتیو */
export const showNativeTestNotification = async (): Promise<boolean> => {
  if (!isNative) return false;
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  if ((await LocalNotifications.checkPermissions()).display !== "granted") return false;
  await LocalNotifications.schedule({
    notifications: [{
      id: hashId("test-notification"),
      title: "گهواره",
      body: "اعلان‌های یادآوری روشن‌اند. واکسن، نوبت پزشک و قطره‌ها را همین‌جا یادآوری می‌کنیم.",
      schedule: { at: new Date(Date.now() + 2000) },
      extra: { url: "#/home" },
    }],
  });
  return true;
};
