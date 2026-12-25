import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, FileSpreadsheet, Footprints, Minus, Pencil, Pill, Plus, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { dayBounds, lastDays, overlap, sumDay, useApp, type Log, type LogType } from "@/lib/store";
import { addDays, fa, faNum, fmtDate, fmtDur, fmtTime, J_WEEKDAYS_SHORT, toJ, weekdayIndex } from "@/lib/jalali";
import { describe, LOG_META, LogSheet, useTimers } from "@/components/logs";
import { downloadCSV, logsToCSV } from "@/lib/export";
import { insightsFor } from "@/lib/insights";
import { Btn, Callout, DateField, Empty, Field, PageHead, Sheet, Tabs } from "@/components/ui";
import { cn } from "@/utils/cn";

type MetricId = "feeds" | "breast" | "ml" | "pump" | "sleep" | "wet" | "dirty";
export function Tracker({ openLog }: { openLog: (t?: LogType) => void }) {
  const { state, set, baby, age, today, toast } = useApp();
  const { find, start } = useTimers();
  const [day, setDay] = useState(today);
  const [edit, setEdit] = useState<Log | null>(null);
  const [metric, setMetric] = useState<MetricId>("feeds");
  const [span, setSpan] = useState<7 | 14 | 30>(7);
  const [medTimer, setMedTimer] = useState(false);
  const [medName, setMedName] = useState("");
  const insights = insightsFor(state.logs, baby, today);

  const [a, b] = dayBounds(day);
  const logs = useMemo(
    () => state.logs.filter((l) => l.babyId === baby.id && ((l.at >= a && l.at < b) || (l.type === "sleep" && overlap(l, a, b) > 0))).sort((x, y) => y.at - x.at),
    [state.logs, baby.id, a, b],
  );
  const s = sumDay(state.logs, baby.id, day);
  const days = lastDays(today, span).filter((d) => d >= baby.birthDate);
  const val = (iso: string): number => {
    const x = sumDay(state.logs, baby.id, iso);
    return { feeds: x.feeds, breast: Math.round(x.breastMs / 60000), ml: x.ml, pump: x.pumpMl, sleep: x.sleepMs / 3600000, wet: x.wet, dirty: x.dirty }[metric];
  };
  const vals = days.map(val);
  const max = Math.max(1, ...vals);
  const pct = (t: number) => ((t - a) / 86400000) * 100;
  const remove = (l: Log) => {
    set((st) => ({ ...st, logs: st.logs.filter((x) => x.id !== l.id) }));
    toast("حذف شد", () => set((st) => ({ ...st, logs: [...st.logs, l] })));
  };
  const lowWet = day === addDays(today, -1) && age.days > 6 && logs.length > 3 && s.wet < 5;

  return (
    <div>
      <PageHead title="ثبت روزانه" lead="شیر، خواب، پوشک، دما و دارو؛ برای دیدن الگوها و پاسخ دقیق به پزشک.">
        {!find("tummy") && <Btn variant="line" onClick={() => start("tummy")}><Footprints size={18} />تایمر دمر</Btn>}
        {!find("med") && <Btn variant="line" onClick={() => { setMedName(""); setMedTimer(true); }}><Pill size={18} />تایمر دارو</Btn>}
        <Btn variant="line" disabled={!state.logs.some((l) => l.babyId === baby.id)} onClick={async () => { await downloadCSV(`gahvareh-logs-${baby.id}.csv`, logsToCSV(state.logs, baby)); toast("خروجی CSV ساخته شد"); }}><FileSpreadsheet size={18} />CSV</Btn>
        <Btn onClick={() => openLog()}><Plus size={18} />ثبت تازه</Btn>
      </PageHead>

      <div className="mb-5 flex items-center gap-2">
        <Btn variant="line" size="icon" aria-label="روز قبل" disabled={day <= baby.birthDate} onClick={() => setDay(addDays(day, -1))}><ChevronRight size={20} /></Btn>
        <div className="w-56"><DateField label="انتخاب روز" value={day} onChange={setDay} max={today} min={baby.birthDate} /></div>
        <Btn variant="line" size="icon" aria-label="روز بعد" disabled={day >= today} onClick={() => setDay(addDays(day, 1))}><ChevronLeft size={20} /></Btn>
        {day !== today && <Btn variant="ghost" size="sm" onClick={() => setDay(today)}>امروز</Btn>}
      </div>

      <dl className="mb-5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-5">
        {[["نوبت شیر", fa(s.feeds)], ["شیشه", fa(`${s.ml} سی‌سی`)], ["دوشیده", fa(`${s.pumpMl} سی‌سی`)], ["خواب", fmtDur(s.sleepMs)], ["پوشک خیس / کثیف", fa(`${s.wet} / ${s.dirty}`)]].map(([k, v]) => (
          <div key={k} className="bg-surface px-4 py-3"><dt className="text-sm text-muted">{k}</dt><dd className="text-lg font-black">{v}</dd></div>
        ))}
      </dl>

      {/* نوار ۲۴ ساعت */}
      <figure className="mb-6">
        <div className="relative h-16 overflow-hidden rounded-2xl bg-sunken" role="img" aria-label={`نوار بیست‌وچهارساعتهٔ ${fmtDate(day, "long")}`}>
          <i className="absolute inset-y-0 right-0 w-1/4 bg-lapis/10" /><i className="absolute inset-y-0 left-0 w-[17%] bg-lapis/10" />
          {logs.filter((l) => l.type === "sleep").map((l) => {
            const r = Math.max(0, pct(l.at));
            return <i key={l.id} className="absolute inset-y-0 bg-lapis/70 dark:bg-lapis/50" style={{ right: `${r}%`, width: `${Math.min(100, pct(l.end!)) - r}%` }} />;
          })}
          {logs.filter((l) => l.type === "breast" || l.type === "bottle").map((l) => <i key={l.id} className="absolute top-2 h-6 w-[5px] rounded-full bg-anar ring-2 ring-surface" style={{ right: `${pct(l.at)}%` }} />)}
          {logs.filter((l) => l.type === "diaper").map((l) => <i key={l.id} className="absolute bottom-2 h-3 w-3 translate-x-1/2 rounded-full bg-teal ring-2 ring-surface" style={{ right: `${pct(l.at)}%` }} />)}
        </div>
        <div className="mt-1 flex justify-between text-xs text-muted">{[0, 6, 12, 18, 24].map((h) => <span key={h}>{fa(h)}</span>)}</div>
        <figcaption className="mt-1 flex flex-wrap gap-4 text-sm text-muted">
          <span className="flex items-center gap-1.5"><i className="h-3 w-5 rounded bg-lapis/70" />خواب</span><span className="flex items-center gap-1.5"><i className="h-4 w-[5px] rounded bg-anar" />شیر</span><span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-full bg-teal" />پوشک</span>
        </figcaption>
      </figure>

      {lowWet && <div className="mb-5"><Callout tone="warn" title="پوشک خیس کم است">دیروز کمتر از ۵ پوشک خیس ثبت شده است. اگر واقعاً همین بوده، نوبت‌های شیر را بیشتر کنید و همین امروز با پزشک یا ۴۰۳۰ مشورت کنید.</Callout></div>}

      <section className="mb-8">
        <h2 className="mb-2 text-lg font-black">{fmtDate(day, "full")}</h2>
        {logs.length === 0 ? (
          <Empty title="برای این روز چیزی ثبت نشده است">از دکمهٔ «ثبت تازه» شروع کنید. هر چه را یادتان هست وارد کنید، کامل بودن مهم نیست.</Empty>
        ) : (
          <ul className="panel divide-y divide-line px-4">
            {logs.map((l) => {
              const { I, c, t } = LOG_META[l.type];
              return (
                <li key={l.id} className="flex items-center gap-3 py-2.5">
                  <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", c)}><I size={19} /></span>
                  <div className="min-w-0 flex-1"><b>{t}</b><span className="block break-words text-[0.92rem] text-muted">{describe(l)}</span></div>
                  <time className="shrink-0 font-medium">{fmtTime(l.at)}</time>
                  <button type="button" aria-label={`ویرایش ${t}`} onClick={() => setEdit(l)} className="grid h-10 w-9 place-items-center rounded-lg text-muted hover:bg-sunken"><Pencil size={17} /></button>
                  <button type="button" aria-label={`حذف ${t}`} onClick={() => remove(l)} className="grid h-10 w-9 place-items-center rounded-lg text-muted hover:bg-anar-soft hover:text-anar"><Trash2 size={17} /></button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="panel mb-6 p-5" aria-label="تحلیل روند تغذیه و خواب">
        <h2 className="text-lg font-black">تحلیل روند تغذیه و خواب</h2>
        <p className="mb-3 text-sm text-muted">مقایسهٔ میانگینِ ۷ روزِ اخیر با ۷ روزِ پیش از آن؛ فقط توصیفِ ثبت‌های خودتان است و تشخیص پزشکی نیست.</p>
        {insights.length === 0 ? (
          <p className="text-muted">هنوز برای مقایسهٔ دو هفته دادهٔ کافی نیست (در هر هفته دست‌کم ۳ روز ثبت لازم است). چند روز پیاپی ثبت کنید تا الگو دیده شود.</p>
        ) : (
          <ul className="space-y-3">
            {insights.map((ins) => (
              <li key={ins.id} className={cn("flex items-start gap-3 rounded-2xl px-4 py-3", ins.tone === "warn" ? "bg-anar-soft" : "bg-sunken")}>
                <span className={cn("mt-0.5 shrink-0", ins.tone === "warn" ? "text-anar" : "text-teal")}>
                  {ins.kind === "gap" ? <Minus size={19} /> : ins.body.includes("بیشتر") ? <TrendingUp size={19} /> : <TrendingDown size={19} />}
                </span>
                <span><b>{ins.title}</b><span className="block text-[0.95rem]">{ins.body}</span></span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-black">روند روزها</h2>
          <Tabs label="بازه" value={String(span) as "7" | "14" | "30"} onChange={(v) => setSpan(Number(v) as 7 | 14 | 30)} items={[{ id: "7", t: "۷ روز" }, { id: "14", t: "۱۴ روز" }, { id: "30", t: "۳۰ روز" }]} />
        </div>
        <Tabs<MetricId> label="شاخص" value={metric} onChange={setMetric} items={[{ id: "feeds", t: "نوبت شیر" }, { id: "breast", t: "دقیقه شیر مادر" }, { id: "ml", t: "سی‌سی شیشه" }, { id: "pump", t: "سی‌سی دوشیده" }, { id: "sleep", t: "ساعت خواب" }, { id: "wet", t: "پوشک خیس" }, { id: "dirty", t: "پوشک کثیف" }]} />
        <ol className="mt-5 flex h-48 items-stretch gap-1.5 sm:gap-3">
          {days.map((d, i) => (
            <li key={d} className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center" aria-label={`${fmtDate(d, "short")}: ${faNum(vals[i])}`}>
              <span className="text-xs font-bold">{vals[i] ? faNum(vals[i]) : ""}</span>
              <span className="flex w-full flex-1 items-end"><i className={cn("block w-full rounded-t-lg", d === today ? "bg-saffron-fill" : "bg-teal")} style={{ height: `${Math.max(vals[i] ? 3 : 0, (vals[i] / max) * 100)}%` }} /></span>
              <span className="border-t border-line pt-1 text-xs text-muted">{J_WEEKDAYS_SHORT[weekdayIndex(d)]}<br />{fa(toJ(d).jd)}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-sm text-muted">بازهٔ معمول: ۸ تا ۱۲ نوبت شیر در ماه اول، ۶ پوشک خیس یا بیشتر از روز پنجم، ۱۴ تا ۱۷ ساعت خواب تا سه‌ماهگی.</p>
      </section>
      {edit && <LogSheet edit={edit} onClose={() => setEdit(null)} />}
      {medTimer && (
        <Sheet title="تایمر دارو" onClose={() => setMedTimer(false)}>
          <div className="space-y-4">
            <p className="text-muted">تایمر که شروع شود، با «پایان و ثبت» مدتِ مصرفِ دارو خودکار در گزارشِ روزانه ثبت می‌شود.</p>
            <Field label="نام دارو و مقدار (اختیاری)"><input className="field" value={medName} onChange={(e) => setMedName(e.target.value)} placeholder="مثلاً استامینوفن ۰٫۶ سی‌سی" autoFocus /></Field>
            <Btn className="w-full" onClick={() => { start("med", { medName: medName.trim() || undefined }); setMedTimer(false); toast("تایمر دارو شروع شد"); }}><Pill size={18} />شروع تایمر</Btn>
          </div>
        </Sheet>
      )}
    </div>
  );
}
