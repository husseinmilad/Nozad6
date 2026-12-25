import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { addDays, diffDays, jAge, todayISO, type ISO } from "./jalali";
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
export interface Memory { id: string; babyId: string; date: ISO; title: string; text?: string; photo?: string }
export interface Appointment { id: string; babyId: string; date: ISO; time?: string; title: string; place?: string; done?: boolean }
export interface Epds { id: string; date: ISO; score: number; selfHarm: boolean }
export interface Timer { kind: "breast" | "sleep" | "tummy"; babyId: string; startedAt: number; side?: "left" | "right"; segStart?: number; left?: number; right?: number }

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
  settings: { theme: "light" | "dark" | "auto"; fontScale: number; arabicScale: number; /** تاریخ آخرین پشتیبانِ گرفته‌شده (ISO) */ lastBackup?: ISO };
}

export const EMPTY: State = {
  v: 1, babies: [], activeId: null, logs: [], growth: [], memories: [], appts: [], epds: [],
  checks: {}, daily: {}, favs: [], timers: [],
  settings: { theme: "auto", fontScale: 1, arabicScale: 1 },
};
const KEY = "gahvareh.v1";

const load = (): State => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const s = JSON.parse(raw) as Partial<State>;
    return { ...EMPTY, ...s, settings: { ...EMPTY.settings, ...s.settings } };
  } catch {
    return EMPTY;
  }
};

/** فایل پشتیبان را می‌خواند؛ اگر پشتیبان گهواره نباشد خطا می‌دهد */
export const readBackup = async (f: File): Promise<State> => {
  const d = JSON.parse(await f.text()) as State;
  if (!Array.isArray(d.babies) || !Array.isArray(d.logs)) throw new Error("shape");
  return { ...EMPTY, ...d, settings: { ...EMPTY.settings, ...d.settings } };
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
  const [state, setState] = useState<State>(load);
  const [saveError, setSaveError] = useState(false);
  const [today, setToday] = useState(todayISO());
  const [hour, setHour] = useState(new Date().getHours());
  const [note, setNote] = useState<{ msg: string; undo?: () => void } | null>(null);
  const noteTimer = useRef<number | undefined>(undefined);

  const seen = useRef<string | null>(null);

  useEffect(() => {
    try {
      const raw = JSON.stringify(state);
      localStorage.setItem(KEY, raw);
      seen.current = raw;
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  }, [state]);

  // برنامهٔ نصب‌شده و زبانهٔ مرورگر یک حافظه دارند؛ تغییر دیگری را بگیر تا دادهٔ کهنه روی آن ننویسد
  useEffect(() => {
    const sync = () => {
      if (document.visibilityState === "hidden") return;
      try {
        const raw = localStorage.getItem(KEY);
        if (raw && raw !== seen.current) { seen.current = raw; setState(load()); }
      } catch { /* حافظه بسته است */ }
    };
    window.addEventListener("storage", sync);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("storage", sync);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pageshow", sync);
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
    state, set, baby, age, today, dark, saveError, toast,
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
          <div className="anim-sheet pointer-events-auto flex items-center gap-4 rounded-2xl bg-ink px-5 py-3 text-bg shadow-xl">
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
