import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { addDays, diffDays, jAge, todayISO, type ISO } from "./jalali";
import { getStoredState, putStoredState } from "./db";
import type { Sex } from "./who";

export interface Baby {
  id: string;
  name: string;
  sex: Sex;
  birthDate: ISO;
  birthTime?: string;
  gestWeeks: number;
  birthWeight?: number; // گرم
  birthLength?: number;
  birthHead?: number;
  father?: string;
  mother?: string;
  feeding: "breast" | "formula" | "mixed";
}
export type LogType = "breast" | "bottle" | "pump" | "sleep" | "diaper" | "temp" | "med" | "tummy" | "bath" | "note";
export interface Log {
  id: string;
  babyId: string;
  type: LogType;
  at: number;
  end?: number;
  left?: number; // میلی‌ثانیه
  right?: number;
  ml?: number;
  milk?: "mother" | "formula";
  wet?: boolean;
  dirty?: boolean;
  color?: string;
  temp?: number;
  med?: string;
  note?: string;
}
export interface Growth { id: string; babyId: string; date: ISO; weight?: number; length?: number; head?: number }
export interface Memory { id: string; babyId: string; date: ISO; title: string; text?: string; /** عکسِ اول (سازگاری با داده‌های قدیمی) */ photo?: string; /** همهٔ عکس‌های این خاطره؛ عکسِ اول همان photo است */ photos?: string[] }
export interface Appointment { id: string; babyId: string; date: ISO; time?: string; title: string; place?: string; done?: boolean }
export interface Epds { id: string; date: ISO; score: number; selfHarm: boolean }
export interface Timer { kind: "breast" | "sleep" | "tummy" | "med"; babyId: string; startedAt: number; side?: "left" | "right"; segStart?: number; left?: number; right?: number; /** نام دارو برای تایمر دارو */ medName?: string }

/** یادآورِ ساختِ کاربر با ساعت و تکرار؛ doneDates تاریخِ انجامِ هر نوبت است */
export type ReminderRepeat = "none" | "daily" | "weekly" | "monthly";
export type ReminderKind = "med" | "drop" | "vaccine" | "appt" | "care";
export interface CustomReminder {
  id: string; babyId: string; title: string; kind: ReminderKind;
  /** تاریخِ شروع (ISO) */ date: ISO;
  /** ساعتِ یادآوری "HH:MM"؛ نبودش یعنی ساعتِ روزانهٔ تنظیمات */
  time?: string;
  repeat: ReminderRepeat;
  /** تاریخِ پایانِ تکرار (ISO) */
  endDate?: ISO;
  note?: string;
  doneDates: ISO[];
}

/** رکوردِ پروندهٔ پزشکی: فقط ثبتِ خودِ کاربر؛ تفسیرِ نتیجه با پزشک است */
export type MedicalKind = "lab" | "screening" | "blood" | "jaundice" | "allergy" | "prescription" | "hospital" | "note";
export type MedicalResult = "normal" | "abnormal" | "pending";
export interface MedicalRecord {
  id: string; babyId: string; kind: MedicalKind; date: ISO; title: string;
  value?: string; unit?: string; result?: MedicalResult; place?: string; detail?: string;
}

export interface State {
  v: 1;
  babies: Baby[];
  activeId: string | null;
  logs: Log[];
  growth: Growth[];
  memories: Memory[];
  appts: Appointment[];
  epds: Epds[];
  /** کلید: `${babyId}|${key}` → تاریخ انجام */
  checks: Record<string, ISO>;
  /** کلید: `${babyId}|${iso}|${task}` */
  daily: Record<string, true>;
  favs: string[];
  timers: Timer[];
  customReminders: CustomReminder[];
  medical: MedicalRecord[];
  settings: { theme: "light" | "dark" | "auto"; fontScale: number; arabicScale: number; /** تاریخ آخرین پشتیبانِ گرفته‌شده (ISO) */ lastBackup?: ISO; /** اعلان‌های محلی یادآوری روشن است؟ */ notifications?: boolean; /** ساعتِ یادآوریِ روزانه "HH:MM" */ reminderHour?: string };
}

export const EMPTY: State = {
  v: 1, babies: [], activeId: null, logs: [], growth: [], memories: [], appts: [], epds: [],
  checks: {}, daily: {}, favs: [], timers: [], customReminders: [], medical: [],
  settings: { theme: "auto", fontScale: 1, arabicScale: 1 },
};
/** کلید محل ذخیرهٔ قدیمی (localStorage)؛ فقط برای مهاجرت به IndexedDB خوانده می‌شود */
const LEGACY_KEY = "gahvareh.v1";

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

/**
 * هر دادهٔ ورودی (از IndexedDB، localStorage قدیمی یا فایل پشتیبان) را به State سالم تبدیل می‌کند؛
 * رکوردهای خراب حذف و فیلدهای نامعتبر با پیش‌فرض جایگزین می‌شوند تا یک فایلِ نیمه‌خراب برنامه را نخواباند.
 */
export const sanitizeState = (raw: unknown): State => {
  const o = isObj(raw) ? raw : {};
  const list = <T,>(v: unknown, ok: (x: Record<string, unknown>) => boolean): T[] =>
    Array.isArray(v) ? (v.filter((x) => isObj(x) && ok(x)) as T[]) : [];
  const babies: Baby[] = list<Baby>(o.babies, (b) => typeof b.id === "string" && typeof b.name === "string" && typeof b.birthDate === "string").map((b) => ({
    ...b,
    sex: b.sex === "boy" ? "boy" : "girl",
    gestWeeks: typeof b.gestWeeks === "number" && Number.isFinite(b.gestWeeks) ? b.gestWeeks : 39,
    feeding: b.feeding === "formula" || b.feeding === "mixed" ? b.feeding : "breast",
  }));
  const logs = list<Log>(o.logs, (l) => typeof l.id === "string" && typeof l.babyId === "string" && typeof l.type === "string" && typeof l.at === "number");
  const growth = list<Growth>(o.growth, (g) => typeof g.id === "string" && typeof g.babyId === "string" && typeof g.date === "string");
  const memories = list<Memory>(o.memories, (m) => typeof m.id === "string" && typeof m.babyId === "string" && typeof m.date === "string" && typeof m.title === "string");
  const appts = list<Appointment>(o.appts, (a) => typeof a.id === "string" && typeof a.babyId === "string" && typeof a.date === "string" && typeof a.title === "string");
  const epds = list<Epds>(o.epds, (e) => typeof e.id === "string" && typeof e.date === "string" && typeof e.score === "number").map((e) => ({ ...e, selfHarm: e.selfHarm === true }));
  const timers = list<Timer>(o.timers, (t) => typeof t.babyId === "string" && typeof t.startedAt === "number" && (t.kind === "breast" || t.kind === "sleep" || t.kind === "tummy" || t.kind === "med"));
  const REPEATS: ReminderRepeat[] = ["none", "daily", "weekly", "monthly"];
  const RKINDS: ReminderKind[] = ["med", "drop", "vaccine", "appt", "care"];
  const customReminders: CustomReminder[] = list<CustomReminder>(o.customReminders, (r) => typeof r.id === "string" && typeof r.babyId === "string" && typeof r.title === "string" && typeof r.date === "string").map((r) => ({
    ...r,
    kind: RKINDS.includes(r.kind) ? r.kind : "care",
    repeat: REPEATS.includes(r.repeat) ? r.repeat : "none",
    time: typeof r.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(r.time) ? r.time : undefined,
    doneDates: isStrArr(r.doneDates) ? r.doneDates : [],
  }));
  const MKINDS: MedicalKind[] = ["lab", "screening", "blood", "jaundice", "allergy", "prescription", "hospital", "note"];
  const medical: MedicalRecord[] = list<MedicalRecord>(o.medical, (m) => typeof m.id === "string" && typeof m.babyId === "string" && typeof m.date === "string" && typeof m.title === "string").map((m) => ({
    ...m,
    kind: MKINDS.includes(m.kind) ? m.kind : "note",
    result: m.result === "normal" || m.result === "abnormal" || m.result === "pending" ? m.result : undefined,
  }));
  for (const mm of memories) {
    const extra = isStrArr((mm as Memory).photos) ? (mm as Memory).photos! : [];
    const all = [...extra, ...(extra.includes(mm.photo ?? "") || !mm.photo ? [] : [mm.photo!])];
    if (all.length) { mm.photos = all; mm.photo = all[0]; }
  }
  const checks: Record<string, ISO> = {};
  if (isObj(o.checks)) for (const [k, v] of Object.entries(o.checks)) if (typeof v === "string") checks[k] = v;
  const daily: Record<string, true> = {};
  if (isObj(o.daily)) for (const k of Object.keys(o.daily)) daily[k] = true;
  const s = isObj(o.settings) ? o.settings : {};
  const settings: State["settings"] = {
    theme: s.theme === "light" || s.theme === "dark" ? s.theme : "auto",
    fontScale: typeof s.fontScale === "number" && s.fontScale >= 0.5 && s.fontScale <= 2 ? s.fontScale : 1,
    arabicScale: typeof s.arabicScale === "number" && s.arabicScale >= 0.5 && s.arabicScale <= 2.5 ? s.arabicScale : 1,
    ...(typeof s.lastBackup === "string" ? { lastBackup: s.lastBackup } : {}),
    ...(s.notifications === true ? { notifications: true } : {}),
    ...(typeof s.reminderHour === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s.reminderHour) ? { reminderHour: s.reminderHour } : {}),
  };
  return {
    v: 1, babies, logs, growth, memories, appts, epds, timers, checks, daily, settings, customReminders, medical,
    activeId: typeof o.activeId === "string" && babies.some((b) => b.id === o.activeId) ? o.activeId : (babies[0]?.id ?? null),
    favs: isStrArr(o.favs) ? o.favs : [],
  };
};

/** نقطهٔ شروع برنامه: اول IndexedDB، بعدِ آن دادهٔ قدیمیِ localStorage؛ null یعنی «داده‌ای نیست» */
export const resolveInitialState = (idbRaw: unknown | null, legacyRaw: string | null): State | null => {
  if (idbRaw != null) return sanitizeState(idbRaw);
  if (legacyRaw) {
    try { return sanitizeState(JSON.parse(legacyRaw) as unknown); } catch { return null; }
  }
  return null;
};

/** فایل پشتیبان را می‌خواند و کامل بررسی می‌کند؛ اگر پشتیبان گهواره نباشد خطا می‌دهد */
export const readBackup = async (f: File): Promise<State> => {
  const d = JSON.parse(await f.text()) as unknown;
  if (!isObj(d) || !Array.isArray(d.babies) || !Array.isArray(d.logs)) throw new Error("shape");
  return sanitizeState(d);
};

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export interface AgeInfo {
  days: number; months: number; monthDays: number; monthsExact: number;
  /** هفتهٔ جاری از ۱ تا ۲۶ */
  week: number;
  over: boolean;
  premature: boolean;
  /** سن اصلاح‌شده (روز) */
  correctedDays: number;
}
export const ageInfo = (b: Baby, on: ISO): AgeInfo => {
  const a = jAge(b.birthDate, on);
  const early = b.gestWeeks < 37 ? (40 - b.gestWeeks) * 7 : 0;
  const days = Math.max(0, a.totalDays);
  return {
    days, months: a.months, monthDays: a.days, monthsExact: days / 30.4375,
    week: Math.min(26, Math.floor(days / 7) + 1),
    over: a.months >= 6, premature: early > 0, correctedDays: days - early,
  };
};

interface Ctx {
  /** دادهٔ ذخیره‌شده خوانده شده است و نمایش برنامه آماده است */
  ready: boolean;
  state: State;
  set: (fn: (s: State) => State) => void;
  baby: Baby;
  age: AgeInfo;
  today: ISO;
  dark: boolean;
  saveError: boolean;
  addLog: (l: Omit<Log, "id" | "babyId">) => void;
  toast: (msg: string, undo?: () => void) => void;
  isChecked: (key: string) => ISO | undefined;
  toggleCheck: (key: string, date?: ISO) => void;
  isDaily: (task: string, iso?: ISO) => boolean;
  toggleDaily: (task: string, iso?: ISO) => void;
}
const C = createContext<Ctx | null>(null);
export const useApp = (): Ctx => {
  const c = useContext(C);
  if (!c) throw new Error("useApp outside provider");
  return c;
};

const PLACEHOLDER: Baby = { id: "", name: "", sex: "girl", birthDate: todayISO(), gestWeeks: 39, feeding: "breast" };

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(EMPTY);
  const [ready, setReady] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [today, setToday] = useState(todayISO());
  const [hour, setHour] = useState(new Date().getHours());
  const [note, setNote] = useState<{ msg: string; undo?: () => void } | null>(null);
  const noteTimer = useRef<number | undefined>(undefined);
  const tabId = useRef(`${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`);
  const lastSaved = useRef<string | null>(null);
  const writeChain = useRef<Promise<void>>(Promise.resolve());
  const channel = useRef<BroadcastChannel | null>(null);

  // بارگذاری نخست: IndexedDB، وگرنه مهاجرت از localStorage قدیمی (حذف کلید قدیمی فقط پس از نوشتن موفق)
  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        let idbRaw: unknown | null = null;
        try { idbRaw = await getStoredState(); } catch { idbRaw = null; }
        let legacy: string | null = null;
        try { legacy = localStorage.getItem(LEGACY_KEY); } catch { legacy = null; }
        const initial = resolveInitialState(idbRaw, legacy);
        if (initial) {
          lastSaved.current = JSON.stringify(initial);
          setState(initial);
          // داده از جای قدیمی آمده بود: همین حالا در IndexedDB بنویس و نسخهٔ قدیمی را بردار
          if (idbRaw == null && legacy) {
            try {
              await putStoredState(initial);
              try { localStorage.removeItem(LEGACY_KEY); } catch { /* بی‌اهمیت */ }
            } catch { /* IndexedDB در دسترس نیست؛ با localStorage ادامه می‌دهیم */ }
          }
        }
      } catch {
        try { const l = resolveInitialState(null, localStorage.getItem(LEGACY_KEY)); if (l) setState(l); } catch { /* حافظهٔ مرورگر بسته است */ }
      } finally {
        if (alive) setReady(true);
      }
    })();
    return () => { alive = false; };
  }, []);

  // ذخیره‌سازی: اول IndexedDB (زنجیره‌ای تا ترتیب نوشتن‌ها به هم نریزد)، وگرنه localStorage به‌عنوان پشتیبان
  useEffect(() => {
    if (!ready) return;
    const snap = state;
    const raw = JSON.stringify(snap);
    if (raw === lastSaved.current) return;
    lastSaved.current = raw;
    writeChain.current = writeChain.current.then(async () => {
      try {
        await putStoredState(snap);
        setSaveError(false);
        try { channel.current?.postMessage({ from: tabId.current }); } catch { /* کانال بسته است */ }
      } catch {
        try { localStorage.setItem(LEGACY_KEY, raw); setSaveError(false); } catch { setSaveError(true); }
      }
    });
  }, [state, ready]);

  // برنامهٔ نصب‌شده و زبانهٔ مرورگر یک حافظه دارند؛ تغییر زبانهٔ دیگر را بگیر تا دادهٔ کهنه روی آن ننویسد
  useEffect(() => {
    try {
      const bc = new BroadcastChannel("gahvareh-state");
      channel.current = bc;
      bc.onmessage = (e: MessageEvent<{ from?: string }>) => {
        if (e.data?.from === tabId.current || document.visibilityState === "hidden") return;
        void getStoredState().then((raw) => {
          if (raw != null) {
            const s = JSON.stringify(raw);
            if (s !== lastSaved.current) { lastSaved.current = s; setState(sanitizeState(raw)); }
          }
        }).catch(() => undefined);
      };
    } catch { channel.current = null; }
    const sync = () => {
      if (document.visibilityState === "hidden") return;
      // حالت پشتیبانِ localStorage (وقتی IndexedDB نبوده): تغییر زبانهٔ دیگر از رویداد storage می‌آید
      try {
        const raw = localStorage.getItem(LEGACY_KEY);
        if (raw && raw !== lastSaved.current) {
          const s = resolveInitialState(null, raw);
          if (s) { lastSaved.current = raw; setState(s); }
        }
      } catch { /* حافظه بسته است */ }
    };
    window.addEventListener("storage", sync);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("storage", sync);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pageshow", sync);
      try { channel.current?.close(); } catch { /* قبلاً بسته */ }
      channel.current = null;
    };
  }, []);

  useEffect(() => {
    const t = window.setInterval(() => {
      setToday(todayISO());
      setHour(new Date().getHours());
    }, 30000);
    return () => window.clearInterval(t);
  }, []);

  const { theme, fontScale, arabicScale } = state.settings;
  const dark = theme === "dark" || (theme === "auto" && (hour >= 19 || hour < 6));
  useEffect(() => {
    const r = document.documentElement;
    r.classList.toggle("dark", dark);
    r.style.setProperty("--font-scale", String(fontScale));
    r.style.setProperty("--arabic-scale", String(arabicScale));
  }, [dark, fontScale, arabicScale]);

  const set = useCallback((fn: (s: State) => State) => setState(fn), []);
  const toast = useCallback((msg: string, undo?: () => void) => {
    window.clearTimeout(noteTimer.current);
    setNote({ msg, undo });
    noteTimer.current = window.setTimeout(() => setNote(null), 5000);
  }, []);

  const baby = state.babies.find((b) => b.id === state.activeId) ?? state.babies[0] ?? PLACEHOLDER;
  const age = useMemo(() => ageInfo(baby, today), [baby, today]);

  const value: Ctx = {
    ready, state, set, baby, age, today, dark, saveError, toast,
    addLog: (l) => {
      const id = uid();
      setState((s) => ({ ...s, logs: [...s.logs, { ...l, id, babyId: baby.id }] }));
      toast("ثبت شد", () => setState((s) => ({ ...s, logs: s.logs.filter((x) => x.id !== id) })));
    },
    isChecked: (key) => state.checks[`${baby.id}|${key}`],
    toggleCheck: (key, date) =>
      setState((s) => {
        const k = `${baby.id}|${key}`;
        const checks = { ...s.checks };
        if (checks[k] && !date) delete checks[k];
        else checks[k] = date ?? today;
        return { ...s, checks };
      }),
    isDaily: (task, iso = today) => !!state.daily[`${baby.id}|${iso}|${task}`],
    toggleDaily: (task, iso = today) =>
      setState((s) => {
        const k = `${baby.id}|${iso}|${task}`;
        const daily = { ...s.daily };
        if (daily[k]) delete daily[k];
        else daily[k] = true;
        return { ...s, daily };
      }),
  };

  return (
    <C.Provider value={value}>
      {children}
      <div aria-live="polite" className="no-print pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex justify-center px-4 lg:bottom-6">
        {note && (
          <div className="anim-pop pointer-events-auto flex items-center gap-4 rounded-2xl bg-ink px-5 py-3 text-bg shadow-xl">
            <span>{note.msg}</span>
            {note.undo && (
              <button className="font-bold underline underline-offset-4" onClick={() => { note.undo?.(); setNote(null); }}>
                برگرداندن
              </button>
            )}
          </div>
        )}
      </div>
    </C.Provider>
  );
}

/** ثبت‌های یک روز؛ خوابی که از نیمه‌شب گذشته در هر دو روز دیده می‌شود. */
export const dayBounds = (iso: ISO): [number, number] => {
  const [y, m, d] = iso.split("-").map(Number);
  return [new Date(y, m - 1, d).getTime(), new Date(y, m - 1, d + 1).getTime()];
};
export const overlap = (l: Log, a: number, b: number): number =>
  l.end ? Math.max(0, Math.min(l.end, b) - Math.max(l.at, a)) : 0;

export interface DaySum { feeds: number; breastMs: number; ml: number; pumpMl: number; sleepMs: number; wet: number; dirty: number; tummyMs: number }
export const sumDay = (logs: Log[], babyId: string, iso: ISO): DaySum => {
  const [a, b] = dayBounds(iso);
  const s: DaySum = { feeds: 0, breastMs: 0, ml: 0, pumpMl: 0, sleepMs: 0, wet: 0, dirty: 0, tummyMs: 0 };
  for (const l of logs) {
    if (l.babyId !== babyId) continue;
    if (l.type === "sleep") { s.sleepMs += overlap(l, a, b); continue; }
    if (l.at < a || l.at >= b) continue;
    if (l.type === "breast") { s.feeds++; s.breastMs += (l.left ?? 0) + (l.right ?? 0); }
    if (l.type === "bottle") { s.feeds++; s.ml += l.ml ?? 0; }
    if (l.type === "pump") s.pumpMl += l.ml ?? 0;
    if (l.type === "diaper") { if (l.wet) s.wet++; if (l.dirty) s.dirty++; }
    if (l.type === "tummy" && l.end) s.tummyMs += l.end - l.at;
  }
  return s;
};
export const lastDays = (today: ISO, n: number): ISO[] => Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));
export const daysUntil = (today: ISO, d: ISO) => diffDays(today, d);
