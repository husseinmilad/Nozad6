import { VISITS } from "@/data/schedule";
import { addDays, addJMonths, diffDays, fa, fmtDate, isoOf, type ISO } from "./jalali";
import type { PageId } from "./nav";
import { ageInfo, type Appointment, type Baby, type CustomReminder, type Epds } from "./store";

/** نوبت‌های یک یادآورِ کاربر در بازهٔ [from, to] با توجه به تکرار و تاریخ پایان */
export const occurrencesBetween = (r: CustomReminder, from: ISO, to: ISO): ISO[] => {
  const out: ISO[] = [];
  const ok = (d: ISO) => d >= from && d <= to && (!r.endDate || d <= r.endDate);
  if (r.repeat === "none") {
    if (ok(r.date)) out.push(r.date);
    return out;
  }
  if (r.repeat === "daily") {
    let d = r.date > from ? r.date : from;
    for (let i = 0; i < 370 && d <= to; i++) { if (ok(d)) out.push(d); d = addDays(d, 1); }
    return out;
  }
  if (r.repeat === "weekly") {
    let d = r.date;
    while (d < from) d = addDays(d, 7);
    for (let i = 0; i < 60 && d <= to; i++) { if (ok(d)) out.push(d); d = addDays(d, 7); }
    return out;
  }
  // monthly: همان روزِ شمسیِ هر ماه
  for (let k = 0; k < 36; k++) {
    const d = addJMonths(r.date, k);
    if (d > to) break;
    if (ok(d)) out.push(d);
  }
  return out;
};

const minsOf = (hhmm: string): number => { const [h, m] = hhmm.split(":").map(Number); return (h || 0) * 60 + (m || 0); };

export type ReminderUrgency = "overdue" | "due" | "soon";
export interface Reminder {
  id: string;
  urgency: ReminderUrgency;
  title: string;
  body: string;
  date: ISO;
  page: PageId;
}

export interface ReminderInput {
  baby: Baby;
  today: ISO;
  now: Date;
  /** کلید `${babyId}|visit:${id}` → تاریخ انجام */
  checks: Record<string, ISO>;
  /** کلید `${babyId}|${iso}|${task}` */
  daily: Record<string, true>;
  appts: Appointment[];
  epds: Epds[];
  /** یادآورهای ساختِ کاربر (دارو، قطره، واکسن، نوبت، مراقبت) با ساعت و تکرار */
  custom?: CustomReminder[];
  /** ساعتِ روزانهٔ یادآوری "HH:MM"؛ پیش‌فرض ۰۹:۰۰ */
  reminderHour?: string;
}

const URGENCY_ORDER: Record<ReminderUrgency, number> = { overdue: 0, due: 1, soon: 2 };

/**
 * یادآوری‌های امروز، فردا و عقب‌افتادهٔ یک نوزاد؛ از همان داده‌هایی ساخته می‌شود
 * که صفحات واکسن و خانه نشان می‌دهند تا هیچ‌جا دو روایت از «موعد» نباشد.
 */
export const dueReminders = ({ baby, today, now, checks, daily, appts, epds, custom = [], reminderHour = "09:00" }: ReminderInput): Reminder[] => {
  const out: Reminder[] = [];
  if (!baby.id) return out;
  const age = ageInfo(baby, today);
  const tomorrow = addDays(today, 1);
  const checked = (key: string) => !!checks[`${baby.id}|${key}`];

  for (const v of VISITS) {
    if (checked(`visit:${v.id}`)) continue;
    const d = v.at(baby.birthDate);
    const until = v.until?.(baby.birthDate) ?? d;
    if (today > until) {
      out.push({ id: `visit:${v.id}:overdue`, urgency: "overdue", title: v.title, body: `مهلتش ${fmtDate(until, "long")} گذشته است؛ همین هفته به مرکز بهداشت یا مطب مراجعه کنید.`, date: d, page: "vaccines" });
    } else if (today >= d && today <= until) {
      out.push({ id: `visit:${v.id}:due`, urgency: "due", title: v.title, body: `وقتش رسیده است (${fmtDate(d, "long")}). کارت واکسن را همراه ببرید.`, date: d, page: "vaccines" });
    } else if (d === tomorrow) {
      out.push({ id: `visit:${v.id}:tomorrow`, urgency: "soon", title: v.title, body: `فردا ${fmtDate(d, "long")} موعد دارد.`, date: d, page: "vaccines" });
    }
  }

  for (const a of appts) {
    if (a.babyId !== baby.id || a.done) continue;
    const when = `${fmtDate(a.date, "long")}${a.time ? `، ساعت ${fa(a.time.replace(":", " و "))}` : ""}${a.place ? `، ${a.place}` : ""}`;
    if (a.date === today) out.push({ id: `appt:${a.id}:today`, urgency: "due", title: a.title, body: `امروز: ${when}`, date: a.date, page: "vaccines" });
    else if (a.date === tomorrow) out.push({ id: `appt:${a.id}:tomorrow`, urgency: "soon", title: a.title, body: `فردا: ${when}`, date: a.date, page: "vaccines" });
  }

  const nowMins = now.getHours() * 60 + now.getMinutes();
  const hourReached = isoOf(now) === today && nowMins >= minsOf(reminderHour);

  // یادآورهای ساختِ کاربر: نوبتِ امروز/فردا (و عقب‌افتادهٔ یک‌باره‌ها) با ساعتِ خودشان
  for (const r of custom) {
    if (r.babyId !== baby.id) continue;
    const done = (d: ISO) => r.doneDates.includes(d);
    const at = r.time ?? reminderHour;
    const timeText = r.time ? `، ساعت ${fa(r.time.replace(":", " و "))}` : "";
    const tail = r.note ? ` — ${r.note}` : "";
    if (occurrencesBetween(r, today, today).length && !done(today)) {
      out.push({
        id: `custom:${r.id}:${today}`, urgency: nowMins >= minsOf(at) ? "due" : "soon",
        title: r.title, body: `${fmtDate(today, "long")}${timeText}${tail}`, date: today, page: "reminders",
      });
    } else if (occurrencesBetween(r, tomorrow, tomorrow).length && !done(tomorrow)) {
      out.push({ id: `custom:${r.id}:${tomorrow}`, urgency: "soon", title: r.title, body: `فردا ${fmtDate(tomorrow, "long")}${timeText}${tail}`, date: tomorrow, page: "reminders" });
    }
    if (r.repeat === "none" && r.date < today && r.date >= addDays(today, -30) && !done(r.date)) {
      out.push({ id: `custom:${r.id}:overdue`, urgency: "overdue", title: r.title, body: `موعدش ${fmtDate(r.date, "long")} بود و هنوز انجام‌شده نخورده است.${tail}`, date: r.date, page: "reminders" });
    }
  }

  // قطره‌های روزانه: از ساعتِ تنظیم‌شده در همان روز، اگر هنوز تیک نخورده‌اند
  if (hourReached) {
    if (age.days >= 3 && !daily[`${baby.id}|${today}|t-vit`]) {
      out.push({ id: `vit:${today}`, urgency: "due", title: "قطرهٔ آ+د یا مولتی‌ویتامین", body: "قطرهٔ امروز هنوز تیک نخورده است (۲۵ قطره، طبق برنامهٔ کشوری).", date: today, page: "home" });
    }
    if (age.months >= 6 && !daily[`${baby.id}|${today}|t-iron`]) {
      out.push({ id: `iron:${today}`, urgency: "due", title: "قطرهٔ آهن", body: "قطرهٔ آهن امروز هنوز تیک نخورده است؛ بین دو وعدهٔ شیر بدهید.", date: today, page: "home" });
    }
  }

  // پرسش‌نامهٔ مادر: هر دو هفته یک‌بار؛ و اگر هیچ‌وقت پر نشده و از شش‌هفتگی گذشته، یک یادآوری
  const lastEpds = epds.map((e) => e.date).sort().pop();
  if (lastEpds && diffDays(lastEpds, today) >= 14) {
    out.push({ id: `epds:${lastEpds}`, urgency: "due", title: "حال دلتان چطور است؟", body: "دو هفته از آخرین پرسش‌نامهٔ ادینبورگ گذشته است؛ دوباره پر کنید.", date: today, page: "mother" });
  } else if (!lastEpds && age.days >= 42) {
    out.push({ id: "epds:first", urgency: "due", title: "حال دلتان چطور است؟", body: "هنوز پرسش‌نامهٔ ادینبورگ پر نشده است؛ غربالگری افسردگی پس از زایمان همین روزهاست.", date: today, page: "mother" });
  }

  return out.sort((a, b) => URGENCY_ORDER[a.urgency] - URGENCY_ORDER[b.urgency] || (a.date < b.date ? -1 : 1));
};
