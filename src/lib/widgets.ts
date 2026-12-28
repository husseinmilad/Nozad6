import { registerPlugin } from "@capacitor/core";
import { isNative } from "./platform";
import { dueReminders } from "./reminders";
import { faNum, fmtAge, fmtDate, fmtTime, type ISO } from "./jalali";
import { sumDay, type Baby, type State } from "./store";

/**
 * ویجت‌های صفحهٔ اصلی اندروید (AppWidgetProviderهای نیتیو در پوشهٔ android).
 * دادهٔ ویجت از IndexedDB خوانده نمی‌شود؛ این ماژول یک «اسنپ‌شات نمایشی» از وضعیت امروز
 * می‌سازد و با پلاگین Widgets به SharedPreferences نیتیو می‌فرستد تا ویجت آن را بخواند.
 * متن‌ها کامل و فارسی در همین‌جا ساخته می‌شوند تا کد جاوا فقط نمایش دهد.
 */
interface WidgetsPlugin {
  sync(options: { data: string }): Promise<void>;
}

const Widgets = registerPlugin<WidgetsPlugin>("Widgets", {
  web: { sync: async () => undefined },
});

export interface WidgetSnapshot {
  babyName: string;
  ageText: string;
  lastFeedLine: string;
  feedsLine: string;
  sleepWetLine: string;
  nextText: string;
  nextDeep: string;
  updatedAt: string;
}

const agoText = (at: number, now: number): string => {
  const mins = Math.max(1, Math.floor((now - at) / 60000));
  if (mins < 60) return `${faNum(mins)} دقیقه پیش`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${faNum(hours)} ساعت پیش`;
  return `${faNum(Math.floor(hours / 24))} روز پیش`;
};

/** اسنپ‌شات آمادهٔ نمایش برای ویجت «امروز نوزاد» */
export const buildWidgetSnapshot = (state: State, baby: Baby, today: ISO, now = Date.now()): WidgetSnapshot => {
  const s = sumDay(state.logs, baby.id, today);
  const lastFeed = state.logs
    .filter((l) => l.babyId === baby.id && (l.type === "breast" || l.type === "bottle"))
    .sort((a, b) => (b.end ?? b.at) - (a.end ?? a.at))[0];
  const next = dueReminders({
    baby, today, now: new Date(now),
    checks: state.checks, daily: state.daily, appts: state.appts, epds: state.epds,
    custom: state.customReminders, reminderHour: state.settings.reminderHour,
  })[0];
  return {
    babyName: baby.name,
    ageText: fmtAge(baby.birthDate, today),
    lastFeedLine: lastFeed ? `آخرین شیر: ${agoText(lastFeed.end ?? lastFeed.at, now)}` : "هنوز شیری ثبت نشده است",
    feedsLine: `امروز ${faNum(s.feeds)} نوبت شیر`,
    sleepWetLine: `خواب امروز ${faNum(s.sleepMs / 3600000, 1)} ساعت • پوشک خیس ${faNum(s.wet)}`,
    nextText: next
      ? next.date === today ? `یادآوری امروز: ${next.title}` : `${next.title} — ${fmtDate(next.date, "short")}`
      : "یادآوری‌ای پیش رو نیست",
    nextDeep: `gahvareh://${next?.page ?? "reminders"}`,
    updatedAt: fmtTime(now),
  };
};

/** اسنپ‌شات تازه را به نیتیو می‌فرستد (در وب بی‌اثر است) */
export const pushWidgetSnapshot = async (snap: WidgetSnapshot): Promise<void> => {
  if (!isNative) return;
  try { await Widgets.sync({ data: JSON.stringify(snap) }); } catch { /* ویجت نبودنش حیاتی نیست */ }
};
