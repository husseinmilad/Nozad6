import { ARTICLES } from "@/data/care";
import { GROUPS, FIRST_AID } from "@/data/danger";
import { DUAS } from "@/data/duas";
import { AMAL, MYTHS } from "@/data/amal";
import { TRAD } from "@/data/tradmed";
import { MOM } from "@/data/mother";
import { WEEKS } from "@/data/weeks";
import { fa, toEn } from "./jalali";
import type { PageId } from "./nav";

/** یکسان‌سازی حروف عربی/فارسی، حذف اعراب و نیم‌فاصله */
export const norm = (s: string): string =>
  toEn(s)
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ۀ/g, "ه")
    .replace(/[\u200c\s]+/g, "")
    .toLowerCase();

export interface Hit { t: string; s: string; k: string; page: PageId; param?: string }
const INDEX: (Hit & { n: string })[] = [
  ...ARTICLES.map((a) => ({ t: a.title, s: a.short, k: "دانشنامه", page: "care" as PageId, param: a.id, n: norm(a.title + a.short + JSON.stringify(a.body)) })),
  ...GROUPS.flatMap((g) => g.items.map((i) => ({ t: i.t, s: i.act, k: "علائم خطر", page: "danger" as PageId, n: norm(i.t + i.act) }))),
  ...FIRST_AID.map((f) => ({ t: f.title, s: f.urgent, k: "کمک اولیه", page: "danger" as PageId, param: "aid", n: norm(f.title + f.steps.join("")) })),
  ...DUAS.map((d) => ({ t: d.title, s: d.source, k: "دعا و قرآن", page: "duas" as PageId, param: d.id, n: norm(d.title + d.when + d.source + d.lines.map((l) => l.ar + l.fa).join("")) })),
  ...AMAL.map((a) => ({ t: a.title, s: a.text, k: "آداب", page: "amal" as PageId, n: norm(a.title + a.text) })),
  ...MYTHS.map((a) => ({ t: a.t, s: a.d, k: "بی‌سند", page: "amal" as PageId, n: norm(a.t + a.d) })),
  ...TRAD.map((a) => ({ t: a.title, s: a.now, k: "طب ایرانی", page: "trad" as PageId, param: a.id, n: norm(a.title + a.old + a.now + (a.how ?? "")) })),
  ...MOM.map((a) => ({ t: a.title, s: a.list[0], k: "سلامت مادر", page: "mother" as PageId, n: norm(a.title + a.list.join("")) })),
  ...WEEKS.map((w, i) => ({ t: fa(`هفتهٔ ${i + 1}: ${w.title}`), s: w.care, k: "۲۶ هفته", page: "guide" as PageId, param: String(i + 1), n: norm(w.title + w.baby + w.care + w.play) })),
];
export const search = (q: string): Hit[] => {
  const n = norm(q);
  if (n.length < 2) return [];
  return INDEX.filter((x) => x.n.includes(n)).sort((a, b) => Number(norm(b.t).includes(n)) - Number(norm(a.t).includes(n))).slice(0, 24);
};
