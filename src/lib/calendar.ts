import type { ISO } from "./jalali";

export interface CalEvent {
  /** شناسهٔ یکتا و پایدار؛ تکراری وارد نشدن رویدادها هنگام خروجی دوباره */
  uid: string;
  title: string;
  date: ISO;
  /** ساعت "HH:MM" به وقت محلی؛ در نبودش ۱۰:۰۰ */
  time?: string;
  description?: string;
  location?: string;
}

/** خروجی .ics ساده (زمان شناور محلی) برای افزودن واکسن‌ها و نوبت‌ها به هر تقویمی: گوگل، اپل، ویندوز */
const esc = (s: string): string =>
  s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** خطوط .ics نباید بیش از ۷۵ بایت باشند؛ ادامهٔ خط با یک فاصله می‌آید (برش روی مرز نویسه) */
const fold = (line: string): string => {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 74) return line;
  const parts: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (bytes + n > 74) { parts.push(cur); cur = ""; bytes = 0; }
    cur += ch;
    bytes += n;
  }
  if (cur) parts.push(cur);
  return parts.join("\r\n ");
};

const stamp = (d: Date): string => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}T${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`;
};

const local = (date: ISO, time?: string): string => {
  const t = time && /^\d{2}:\d{2}/.test(time) ? time.slice(0, 5) : "10:00";
  return `${date.replace(/-/g, "")}T${t.replace(":", "")}00`;
};

/** متن کامل فایل تقویمی از روی رویدادها */
export const buildICS = (events: CalEvent[], now: Date = new Date()): string => {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Gahvareh//FA//1.0",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:گهواره",
    ...events.flatMap((e) => [
      "BEGIN:VEVENT",
      `UID:${e.uid}@gahvareh`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART:${local(e.date, e.time)}`,
      `DTEND:${local(e.date, e.time)}`,
      `SUMMARY:${esc(e.title)}`,
      ...(e.description ? [`DESCRIPTION:${esc(e.description)}`] : []),
      ...(e.location ? [`LOCATION:${esc(e.location)}`] : []),
      "BEGIN:VALARM",
      "TRIGGER:-P1D",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(e.title)}`,
      "END:VALARM",
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
};

/** ساخت و بارگیری فایل .ics در مرورگر */
export const downloadICS = (filename: string, events: CalEvent[]): void => {
  const blob = new Blob([buildICS(events)], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
