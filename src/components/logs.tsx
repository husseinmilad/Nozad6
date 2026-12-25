import { useEffect, useState, type ReactNode } from "react";
import { Bath, Droplets, Footprints, Milk, Moon, Pill, StickyNote, Thermometer, type LucideIcon, HandHeart, Square, ArrowLeftRight, Pause, Play } from "lucide-react";
import { useApp, type Log, type LogType, type Timer } from "@/lib/store";
import { addDays, atTime, fa, faNum, fmtClock, fmtDur, hhmm, isoOf, todayISO } from "@/lib/jalali";
import { cn } from "@/utils/cn";
import { Btn, Callout, Choice, DateField, Field, NumInput, Sheet, TimeField } from "./ui";

export const LOG_META: Record<LogType, { t: string; I: LucideIcon; c: string }> = {
  breast: { t: "شیر مادر", I: HandHeart, c: "text-anar bg-anar-soft" },
  bottle: { t: "شیشه", I: Milk, c: "text-saffron bg-saffron-soft" },
  sleep: { t: "خواب", I: Moon, c: "text-lapis bg-lapis-soft" },
  diaper: { t: "پوشک", I: Droplets, c: "text-teal bg-teal-soft" },
  temp: { t: "دما", I: Thermometer, c: "text-anar bg-anar-soft" },
  med: { t: "دارو و قطره", I: Pill, c: "text-leaf bg-leaf-soft" },
  tummy: { t: "دمر در بیداری", I: Footprints, c: "text-leaf bg-leaf-soft" },
  pump: { t: "دوشیدن", I: Milk, c: "text-anar bg-anar-soft" },
  bath: { t: "حمام و ماساژ", I: Bath, c: "text-teal bg-teal-soft" },
  note: { t: "یادداشت", I: StickyNote, c: "text-muted bg-sunken" },
};
const COLORS = ["قیری (مکونیوم)", "سبز تیره", "زرد", "سبز", "قهوه‌ای", "سفید یا گچی", "خونی یا قرمز", "سیاه"];
const DANGER_COLORS = ["سفید یا گچی", "خونی یا قرمز", "سیاه"];

export const describe = (l: Log): string => {
  const parts: string[] = [];
  if (l.type === "breast") {
    if (l.left) parts.push(`چپ ${fmtDur(l.left)}`);
    if (l.right) parts.push(`راست ${fmtDur(l.right)}`);
  }
  if (l.ml) parts.push(fa(`${l.ml} سی‌سی`));
  if (l.type === "bottle") parts.push(l.milk === "formula" ? "شیرخشک" : "شیر دوشیده");
  if (l.type === "med" && l.med) parts.push(l.med);
  if ((l.type === "sleep" || l.type === "tummy" || l.type === "med") && l.end) parts.push(l.type === "med" ? `مدت مصرف ${fmtDur(l.end - l.at)}` : fmtDur(l.end - l.at));
  if (l.type === "diaper") parts.push([l.wet && "خیس", l.dirty && "کثیف"].filter(Boolean).join(" و ") || "خشک");
  if (l.color) parts.push(l.color);
  if (l.temp) parts.push(`${faNum(l.temp)} درجه`);
  if (l.med) parts.push(l.med);
  if (l.note) parts.push(l.note);
  return parts.join("، ");
};

/* ───────── پنجرهٔ ثبت و ویرایش ───────── */
export function LogSheet({ type: initial, edit, onClose }: { type?: LogType; edit?: Log; onClose: () => void }) {
  const { addLog, set, toast, age, baby } = useApp();
  const [type, setType] = useState<LogType>(edit?.type ?? initial ?? (baby.feeding === "formula" ? "bottle" : "breast"));
  const base = edit?.at ?? Date.now();
  const [date, setDate] = useState(isoOf(new Date(base)));
  const [time, setTime] = useState(hhmm(base));
  const [endTime, setEndTime] = useState(hhmm(edit?.end ?? Date.now()));
  const min = (ms?: number) => (ms ? Math.round(ms / 60000) : undefined);
  const [left, setLeft] = useState(min(edit?.left));
  const [right, setRight] = useState(min(edit?.right));
  const [ml, setMl] = useState(edit?.ml);
  const [milk, setMilk] = useState<"mother" | "formula">(edit?.milk ?? (baby.feeding === "breast" ? "mother" : "formula"));
  const [wet, setWet] = useState(edit?.wet ?? true);
  const [dirty, setDirty] = useState(edit?.dirty ?? false);
  const [color, setColor] = useState(edit?.color ?? "زرد");
  const [temp, setTemp] = useState(edit?.temp);
  const [med, setMed] = useState(edit?.med ?? "قطرهٔ آ+د");
  const [note, setNote] = useState(edit?.note ?? "");
  const [err, setErr] = useState("");

  const save = () => {
    const at = atTime(date, time);
    if (at > Date.now() + 60000) return setErr("زمان انتخاب‌شده در آینده است. ساعت یا تاریخ را اصلاح کنید.");
    const l: Omit<Log, "id" | "babyId"> = { type, at, note: note.trim() || undefined };
    if (type === "breast") {
      if (!left && !right) return setErr("مدت شیر خوردن از دست‌کم یک پستان را وارد کنید.");
      l.left = left ? left * 60000 : undefined;
      l.right = right ? right * 60000 : undefined;
    }
    if (type === "bottle" || type === "pump") {
      if (!ml) return setErr("مقدار شیر را به سی‌سی وارد کنید.");
      l.ml = ml;
      if (type === "bottle") l.milk = milk;
    }
    if (type === "sleep" || type === "tummy") {
      let end = atTime(date, endTime);
      if (end <= at) end = atTime(addDays(date, 1), endTime);
      if (end > Date.now() + 60000) return setErr("پایان، بعد از زمان حال است. ساعت شروع یا پایان را اصلاح کنید.");
      l.end = end;
    }
    if (type === "diaper") { l.wet = wet; l.dirty = dirty; if (dirty) l.color = color; }
    if (type === "temp") {
      if (!temp || temp < 33 || temp > 43) return setErr("دما را بین ۳۳ تا ۴۳ درجه وارد کنید.");
      l.temp = temp;
    }
    if (type === "med") {
      if (!med.trim()) return setErr("نام دارو یا قطره را بنویسید.");
      l.med = med.trim();
    }
    if (type === "note" && !l.note) return setErr("متن یادداشت را بنویسید.");
    if (edit) {
      set((s) => ({ ...s, logs: s.logs.map((x) => (x.id === edit.id ? { ...l, id: x.id, babyId: x.babyId } : x)) }));
      toast("ویرایش شد");
    } else addLog(l);
    onClose();
  };

  const under3 = age.months < 3;
  return (
    <Sheet title={edit ? "ویرایش ثبت" : "ثبت تازه"} onClose={onClose}>
      {!edit && (
        <div className="mb-5 grid grid-cols-5 gap-1.5">
          {(Object.keys(LOG_META) as LogType[]).map((k) => {
            const { t, I, c } = LOG_META[k];
            return (
              <button key={k} type="button" aria-pressed={type === k} onClick={() => { setType(k); setErr(""); }}
                className={cn("flex min-h-[74px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-0.5 text-center text-[0.74rem] font-medium leading-tight", type === k ? "border-teal bg-teal-soft" : "border-transparent hover:bg-sunken")}>
                <span className={cn("grid h-8 w-8 place-items-center rounded-full", c)}><I size={17} /></span>{t}
              </button>
            );
          })}
        </div>
      )}
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="تاریخ"><DateField value={date} onChange={setDate} max={todayISO()} min={baby.birthDate} /></Field>
          <Field label={type === "sleep" || type === "tummy" ? "شروع" : "ساعت"}><TimeField value={time} onChange={setTime} /></Field>
        </div>
        {type === "breast" && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="پستان راست"><NumInput value={right} onChange={setRight} unit="دقیقه" /></Field>
            <Field label="پستان چپ"><NumInput value={left} onChange={setLeft} unit="دقیقه" /></Field>
          </div>
        )}
        {(type === "bottle" || type === "pump") && <Field label="مقدار"><NumInput value={ml} onChange={setMl} unit="سی‌سی" /></Field>}
        {type === "bottle" && <Choice label="نوع شیر" value={milk} onChange={setMilk} items={[{ id: "mother", t: "شیر دوشیده" }, { id: "formula", t: "شیرخشک" }]} />}
        {(type === "sleep" || type === "tummy") && <Field label="پایان" hint="اگر پایان از شروع کوچک‌تر باشد، روز بعد حساب می‌شود."><TimeField value={endTime} onChange={setEndTime} /></Field>}
        {type === "diaper" && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Btn variant={wet ? "soft" : "line"} aria-pressed={wet} onClick={() => setWet(!wet)}>خیس</Btn>
              <Btn variant={dirty ? "soft" : "line"} aria-pressed={dirty} onClick={() => setDirty(!dirty)}>کثیف</Btn>
            </div>
            {dirty && <Field label="رنگ مدفوع"><select className="field" value={color} onChange={(e) => setColor(e.target.value)}>{COLORS.map((c) => <option key={c}>{c}</option>)}</select></Field>}
            {dirty && DANGER_COLORS.includes(color) && !(color === "سیاه" && age.days < 5) && <Callout tone="warn" title="همین امروز پزشک">این رنگ طبیعی نیست. پوشک را نگه دارید و نوزاد را معاینه کنید.</Callout>}
          </>
        )}
        {type === "temp" && (
          <>
            <Field label="دما"><NumInput value={temp} onChange={setTemp} unit="درجه" placeholder="36.8" /></Field>
            {temp !== undefined && temp >= 38 && temp < 44 && <Callout tone="warn" title={under3 ? "اورژانس: تب زیر سه‌ماهگی" : "تب دارد"}>{under3 ? "همین حالا به اورژانس بروید و بدون نظر پزشک تب‌بر ندهید." : "شیر بیشتر، لباس سبک. اگر بی‌حال است، شیر نمی‌خورد یا دما ۳۹ یا بالاتر است همان روز معاینه شود."}</Callout>}
            {temp !== undefined && temp > 30 && temp < 36 && <Callout tone="warn" title="دمای پایین">پوست با پوست گرمش کنید و ۳۰ دقیقه بعد دوباره بسنجید. اگر بالا نرفت فوراً مراجعه کنید.</Callout>}
          </>
        )}
        {type === "med" && (
          <Field label="نام و مقدار" hint="مثلاً: استامینوفن ۰٫۶ سی‌سی">
            <input className="field" value={med} list="meds" onChange={(e) => setMed(e.target.value)} />
            <datalist id="meds"><option>قطرهٔ آ+د</option><option>قطرهٔ مولتی‌ویتامین</option><option>استامینوفن</option><option>قطرهٔ آهن</option></datalist>
          </Field>
        )}
        <Field label={type === "note" ? "متن" : "یادداشت (اختیاری)"}><textarea rows={type === "note" ? 4 : 2} className="field" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        {err && <p role="alert" className="font-medium text-anar">{err}</p>}
        <Btn className="w-full" onClick={save}>{edit ? "ذخیرهٔ تغییر" : `ثبت ${LOG_META[type].t}`}</Btn>
      </div>
    </Sheet>
  );
}

/* ───────── تایمرها ───────── */
export const useTimers = () => {
  const { state, set, baby, toast, addLog } = useApp();
  const mine = state.timers.filter((t) => t.babyId === baby.id);
  const update = (kind: Timer["kind"], fn: (t: Timer) => Timer | null) =>
    set((s) => ({ ...s, timers: s.timers.flatMap((t) => { if (t.kind !== kind || t.babyId !== baby.id) return [t]; const n = fn(t); return n ? [n] : []; }) }));
  const flush = (t: Timer, now: number): Timer => {
    if (!t.segStart || !t.side) return t;
    return { ...t, [t.side]: (t[t.side] ?? 0) + now - t.segStart, segStart: now };
  };
  return {
    timers: mine,
    find: (k: Timer["kind"]) => mine.find((t) => t.kind === k),
    start: (kind: Timer["kind"], arg?: "left" | "right" | { medName?: string }) => {
      if (mine.some((t) => t.kind === kind)) return;
      const now = Date.now();
      const side = arg === "left" || arg === "right" ? arg : undefined;
      const medName = arg && typeof arg === "object" ? arg.medName : undefined;
      set((s) => ({ ...s, timers: [...s.timers, { kind, babyId: baby.id, startedAt: now, side, segStart: side ? now : undefined, medName }] }));
    },
    switchSide: () => update("breast", (t) => ({ ...flush(t, Date.now()), side: t.side === "left" ? "right" : "left", segStart: Date.now() })),
    pause: () => update("breast", (t) => (t.segStart ? { ...flush(t, Date.now()), segStart: undefined } : { ...t, segStart: Date.now() })),
    cancel: (k: Timer["kind"]) => { update(k, () => null); toast("تایمر لغو شد"); },
    finish: (k: Timer["kind"]) => {
      const t0 = mine.find((t) => t.kind === k);
      if (!t0) return;
      const now = Date.now();
      const t = flush(t0, now);
      update(k, () => null);
      if (k === "breast") addLog({ type: "breast", at: t.startedAt, end: now, left: t.left, right: t.right });
      else if (k === "med") addLog({ type: "med", at: t.startedAt, end: now, med: t.medName?.trim() || "دارو" });
      else addLog({ type: k, at: t.startedAt, end: now });
    },
  };
};

export const useNow = (ms: number, on = true) => {
  const [n, setN] = useState(Date.now());
  useEffect(() => {
    if (!on) return;
    setN(Date.now());
    const i = window.setInterval(() => setN(Date.now()), ms);
    return () => window.clearInterval(i);
  }, [ms, on]);
  return n;
};

export function TimerBar() {
  const { timers, switchSide, pause, finish, cancel } = useTimers();
  const now = useNow(1000, timers.length > 0);
  if (!timers.length) return null;
  const side = (t: Timer, s: "left" | "right") => (t[s] ?? 0) + (t.side === s && t.segStart ? now - t.segStart : 0);
  const row = (t: Timer): ReactNode => {
    if (t.kind === "breast") {
      return (
        <>
          <HandHeart size={20} className="text-saffron-fill" aria-hidden />
          <b className="tabular-nums">{fmtClock(side(t, "left") + side(t, "right"))}</b>
          <span className="text-sm opacity-85">{t.segStart ? `پستان ${t.side === "left" ? "چپ" : "راست"}` : "مکث"}، راست {fmtClock(side(t, "right"))}، چپ {fmtClock(side(t, "left"))}</span>
          <span className="ms-auto flex gap-1">
            <button type="button" onClick={switchSide} className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-white/15 px-3 text-sm font-medium hover:bg-white/25"><ArrowLeftRight size={16} />سمت دیگر</button>
            <button type="button" onClick={pause} aria-label={t.segStart ? "مکث" : "ادامه"} className="grid h-10 w-10 place-items-center rounded-lg bg-white/15 hover:bg-white/25">{t.segStart ? <Pause size={17} /> : <Play size={17} />}</button>
          </span>
        </>
      );
    }
    return (
      <>
        {t.kind === "sleep" ? <Moon size={20} className="text-saffron-fill" aria-hidden /> : t.kind === "med" ? <Pill size={20} className="text-saffron-fill" aria-hidden /> : <Footprints size={20} className="text-saffron-fill" aria-hidden />}
        <b className="tabular-nums">{fmtClock(now - t.startedAt)}</b>
        <span className="me-auto text-sm opacity-85">{t.kind === "sleep" ? "در خواب" : t.kind === "med" ? `دارو${t.medName ? `: ${t.medName}` : ""}` : "دمر در بیداری"}، از ساعت {fa(hhmm(t.startedAt))}</span>
      </>
    );
  };
  return (
    <div className="no-print sticky top-[60px] z-20 space-y-px bg-[#0e1f3d] text-white shadow-lg">
      {timers.map((t) => (
        <div key={t.kind} className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2">
          {row(t)}
          <span className="flex gap-1">
            <button type="button" onClick={() => finish(t.kind)} className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#f0b445] px-3.5 text-sm font-bold text-[#14243d]"><Square size={14} fill="currentColor" />پایان و ثبت</button>
            <button type="button" onClick={() => cancel(t.kind)} className="min-h-[40px] rounded-lg px-2.5 text-sm hover:bg-white/15">لغو</button>
          </span>
        </div>
      ))}
    </div>
  );
}
