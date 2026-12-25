import { VISITS } from "@/data/schedule";
import { addDays, diffDays, fa, fmtDate, isoOf, type ISO } from "./jalali";
import type { PageId } from "./nav";
import { ageInfo, type Appointment, type Baby, type Epds } from "./store";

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
}

const URGENCY_ORDER: Record<ReminderUrgency, number> = { overdue: 0, due: 1, soon: 2 };

/**
 * یادآوری‌های امروز، فردا و عقب‌افتادهٔ یک نوزاد؛ از همان داده‌هایی ساخته می‌شود
 * که صفحات واکسن و خانه نشان می‌دهند تا هیچ‌جا دو روایت از «موعد» نباشد.
 */
export const dueReminders = ({ baby, today, now, checks, daily, appts, epds }: ReminderInput): Reminder[] => {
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

  // قطره‌های روزانه: از ساعت ۹ صبحِ همان روز، اگر هنوز تیک نخورده‌اند
  if (isoOf(now) === today && now.getHours() >= 9) {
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
