import { toJalaali, toGregorian, jalaaliMonthLength } from "jalaali-js";

/** تاریخ‌ها به‌صورت YYYY-MM-DD (محلی) ذخیره و همیشه شمسی نمایش داده می‌شوند. */
export type ISO = string;
export interface JDate { jy: number; jm: number; jd: number }

export const J_MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
/** شروع هفته از شنبه */
export const J_WEEKDAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
export const J_WEEKDAYS_SHORT = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

const FA = "۰۱۲۳۴۵۶۷۸۹";
export const fa = (v: string | number): string => String(v).replace(/[0-9]/g, (d) => FA[+d]);
export const toEn = (v: string): string =>
  v
    .replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[٫,،]/g, ".");
export const faNum = (n: number, digits = 1): string =>
  fa(Number(n.toFixed(digits)).toLocaleString("en-US", { maximumFractionDigits: digits })).replace(/,/g, "٬").replace(/\./g, "٫");

const p2 = (n: number) => String(n).padStart(2, "0");
export const isoOf = (d: Date): ISO => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const dateOf = (iso: ISO): Date => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
};
export const todayISO = (): ISO => isoOf(new Date());

export const toJ = (iso: ISO): JDate => {
  const [y, m, d] = iso.split("-").map(Number);
  return toJalaali(y, m, d);
};
export const fromJ = (jy: number, jm: number, jd: number): ISO => {
  const g = toGregorian(jy, jm, jd);
  return `${g.gy}-${p2(g.gm)}-${p2(g.gd)}`;
};
export const jMonthLen = (jy: number, jm: number) => jalaaliMonthLength(jy, jm);

export const weekdayIndex = (iso: ISO): number => (dateOf(iso).getDay() + 1) % 7;

export const addDays = (iso: ISO, n: number): ISO => {
  const d = dateOf(iso);
  d.setDate(d.getDate() + n);
  return isoOf(d);
};
export const addJMonths = (iso: ISO, n: number): ISO => {
  const { jy, jm, jd } = toJ(iso);
  const total = jy * 12 + (jm - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return fromJ(ny, nm, Math.min(jd, jMonthLen(ny, nm)));
};
export const diffDays = (a: ISO, b: ISO): number => Math.round((dateOf(b).getTime() - dateOf(a).getTime()) / 86400000);

export type DateStyle = "full" | "long" | "short" | "numeric" | "dayMonth";
export const fmtDate = (iso: ISO, style: DateStyle = "long"): string => {
  const { jy, jm, jd } = toJ(iso);
  const m = J_MONTHS[jm - 1];
  switch (style) {
    case "full": return fa(`${J_WEEKDAYS[weekdayIndex(iso)]} ${jd} ${m} ${jy}`);
    case "long": return fa(`${jd} ${m} ${jy}`);
    case "short": return fa(`${J_WEEKDAYS[weekdayIndex(iso)]} ${jd} ${m}`);
    case "dayMonth": return fa(`${jd} ${m}`);
    case "numeric": return fa(`${jy}/${p2(jm)}/${p2(jd)}`);
  }
};

export const hhmm = (ms: number): string => {
  const d = new Date(ms);
  return `${p2(d.getHours())}:${p2(d.getMinutes())}`;
};
export const fmtTime = (ms: number): string => fa(hhmm(ms));
export const atTime = (iso: ISO, time: string): number => {
  const [h, m] = time.split(":").map(Number);
  const d = dateOf(iso);
  d.setHours(h, m, 0, 0);
  return d.getTime();
};

export const fmtDur = (ms: number): string => {
  const min = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return fa(`${m} دقیقه`);
  if (m === 0) return fa(`${h} ساعت`);
  return fa(`${h} ساعت و ${m} دقیقه`);
};
export const fmtClock = (ms: number): string => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  return fa(`${h ? h + ":" : ""}${p2(Math.floor((s % 3600) / 60))}:${p2(s % 60)}`);
};
export const ago = (ms: number, now: number): string => {
  const d = now - ms;
  if (d < 60000) return "همین حالا";
  if (d < 86400000) return `${fmtDur(d)} پیش`;
  return fa(`${Math.floor(d / 86400000)} روز پیش`);
};

/** سن تقویمی بر پایهٔ ماه‌های شمسی */
export const jAge = (birth: ISO, on: ISO): { months: number; days: number; totalDays: number } => {
  const totalDays = diffDays(birth, on);
  if (totalDays < 0) return { months: 0, days: 0, totalDays };
  let months = 0;
  while (diffDays(addJMonths(birth, months + 1), on) >= 0) months++;
  return { months, days: diffDays(addJMonths(birth, months), on), totalDays };
};
export const fmtAge = (birth: ISO, on: ISO): string => {
  const { months, days, totalDays } = jAge(birth, on);
  if (totalDays < 0) return "هنوز به دنیا نیامده";
  if (totalDays === 0) return "روز تولد";
  if (months === 0) return fa(`${days} روزه`);
  if (days === 0) return fa(`${months} ماهه`);
  return fa(`${months} ماه و ${days} روز`);
};
export const relDays = (n: number): string => {
  if (n === 0) return "امروز";
  if (n === 1) return "فردا";
  if (n === -1) return "دیروز";
  return n > 0 ? fa(`${n} روز دیگر`) : fa(`${-n} روز گذشته`);
};
