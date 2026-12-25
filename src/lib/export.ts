import { fmtDate, fmtTime, isoOf } from "./jalali";
import type { Baby, Log, LogType } from "./store";

const TYPE_LABEL: Record<LogType, string> = {
  breast: "شیر مادر", bottle: "شیشه", pump: "دوشیدن", sleep: "خواب", diaper: "پوشک",
  temp: "دما", med: "دارو و قطره", tummy: "دمر در بیداری", bath: "حمام و ماساژ", note: "یادداشت",
};

const esc = (v: string | number | boolean | undefined): string => {
  const s = v === undefined || v === false ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const mins = (ms?: number): string => (ms === undefined ? "" : String(Math.round(ms / 60000)));

/**
 * همهٔ ثبت‌های یک نوزاد به‌صورت CSV (با BOM تا اکسل فارسی را درست باز کند).
 * ستون‌ها خام و جدا هستند تا برای پزشک، جدول و تحلیل، بی‌ابهام باشند.
 */
export const logsToCSV = (logs: Log[], baby: Baby): string => {
  const head = ["تاریخ شمسی", "تاریخ", "ساعت", "نوع", "مدت (دقیقه)", "مقدار (سی‌سی)", "نوع شیر", "پستان چپ (دقیقه)", "پستان راست (دقیقه)", "خیس", "کثیف", "رنگ مدفوع", "دما", "دارو", "یادداشت"];
  const rows = logs
    .filter((l) => l.babyId === baby.id)
    .sort((a, b) => a.at - b.at)
    .map((l) => {
      const iso = isoOf(new Date(l.at));
      return [
        esc(fmtDate(iso, "numeric")), esc(iso), esc(fmtTime(l.at)), esc(TYPE_LABEL[l.type]),
        esc(l.end && (l.type === "sleep" || l.type === "tummy") ? mins(l.end - l.at) : ""),
        esc(l.ml), esc(l.milk === "formula" ? "شیرخشک" : l.milk === "mother" ? "شیر دوشیده" : ""),
        esc(mins(l.left)), esc(mins(l.right)),
        esc(l.wet ? "بله" : ""), esc(l.dirty ? "بله" : ""), esc(l.color), esc(l.temp), esc(l.med), esc(l.note),
      ].join(",");
    });
  return "\ufeff" + [head.map(esc).join(","), ...rows].join("\r\n") + "\r\n";
};

/** ساخت و بارگیری فایل CSV در مرورگر */
export const downloadCSV = (filename: string, csv: string): void => {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
