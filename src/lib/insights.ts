import { addDays, faNum, type ISO } from "./jalali";
import { sumDay, type Baby, type Log } from "./store";

export type InsightTone = "info" | "warn";
export interface Insight {
  id: string;
  kind: "feeds" | "sleep" | "wet" | "gap";
  tone: InsightTone;
  title: string;
  body: string;
}

interface WindowStats { days: number; active: number; feeds: number; sleepH: number; wet: number }

const windowStats = (logs: Log[], babyId: string, end: ISO, days: number): WindowStats => {
  const w: WindowStats = { days, active: 0, feeds: 0, sleepH: 0, wet: 0 };
  for (let i = 0; i < days; i++) {
    const d = addDays(end, -i);
    const s = sumDay(logs, babyId, d);
    if (s.feeds + s.wet + s.dirty + s.sleepMs + s.pumpMl > 0) w.active++;
    w.feeds += s.feeds;
    w.sleepH += s.sleepMs / 3600000;
    w.wet += s.wet;
  }
  return w;
};

const pctText = (now: number, before: number): number => (before > 0 ? ((now - before) / before) * 100 : 0);

/**
 * تحلیلِ توصیفیِ روند تغذیه و خواب: میانگینِ ۷ روزِ اخیر در برابر ۷ روزِ پیش از آن.
 * فقط تغییر را توصیف می‌کند و برای نتیجه‌گیری پزشکی صریحاً به پزشک ارجاع می‌دهد.
 */
export const insightsFor = (logs: Log[], baby: Baby, on: ISO): Insight[] => {
  const out: Insight[] = [];
  if (!baby.id) return out;
  const recent = windowStats(logs, baby.id, on, 7);
  const prevEnd = addDays(on, -7);
  const prev = windowStats(logs, baby.id, prevEnd, 7);

  const compare = (id: Insight["kind"], title: string, unit: string, nowV: number, prevV: number, downHint: string): void => {
    if (prev.active < 3 || recent.active < 3 || prevV <= 0) return;
    const pct = pctText(nowV, prevV);
    if (Math.abs(pct) < 25) return;
    out.push({
      id, kind: id, tone: pct < 0 ? "warn" : "info", title,
      body: `میانگینِ ۷ روزِ اخیر ${faNum(nowV, 1)} ${unit} بوده، در برابر ${faNum(prevV, 1)} ${unit} در ۷ روزِ پیش از آن (${faNum(Math.abs(pct), 0)}٪ ${pct < 0 ? "کمتر" : "بیشتر"}). ${pct < 0 ? downHint : "این فقط توصیفِ ثبت‌های خودتان است."}`,
    });
  };

  compare("feeds", "روندِ نوبت‌های شیر", "نوبت در روز", recent.feeds / 7, prev.feeds / 7, "اگر این کاهش ادامه داشت یا نوزاد بی‌حال است، با پزشک در میان بگذارید.");
  compare("sleep", "روندِ خواب", "ساعت خواب در روز", recent.sleepH / 7, prev.sleepH / 7, "کم‌خوابیِ مداوم را با پزشک یا مراقب سلامت در میان بگذارید.");
  compare("wet", "روندِ پوشکِ خیس", "پوشک خیس در روز", recent.wet / 7, prev.wet / 7, "پوشکِ خیسِ کم از نشانه‌های کم‌آبی است؛ امروز با پزشک یا ۴۰۳۰ مشورت کنید.");

  // شکافِ ثبتی: اگر ۲ روز یا بیشتر هیچ ثبتی نیست، یادآوریِ ملایم (نه سرزنش)
  let gap = 0;
  for (let i = 0; i < 14; i++) {
    const s = sumDay(logs, baby.id, addDays(on, -i));
    if (s.feeds + s.wet + s.dirty + s.sleepMs + s.pumpMl > 0) break;
    gap++;
  }
  if (gap >= 2 && recent.active + prev.active > 0) {
    out.push({ id: "gap", kind: "gap", tone: "info", title: "چند روزی است چیزی ثبت نشده", body: `${faNum(gap, 0)} روز است ثبتِ تازه‌ای نیست؛ اگر روزها شلوغ بوده، حتی چند ثبتِ ناقص هم برای دیدنِ الگو کافی است.` });
  }
  return out;
};
