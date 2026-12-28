import { useEffect, useRef, useState } from "react";
import { AlarmClock, BookOpen, Calculator, CalendarDays, ChartLine, ChevronDown, HandHeart, HeartPulse, House, Leaf, Library, Menu, MoonStar, Music, NotebookPen, Plus, Printer, Route as RouteI, ScrollText, Search, Settings as Cog, Siren, Stethoscope, Sun, Syringe, Tag, Upload, Blocks, type LucideIcon } from "lucide-react";
import { AppProvider, readBackup, useApp, type LogType } from "@/lib/store";
import { fmtAge, fmtDate } from "@/lib/jalali";
import { go, useRoute, type PageId } from "@/lib/nav";
import { search } from "@/lib/search";
import { dueReminders } from "@/lib/reminders";
import { notifyDueReminders } from "@/lib/notify";
import { isNative } from "@/lib/platform";
import { cancelNativeReminders, initNativeNotificationTap, syncNativeReminders } from "@/lib/native-notify";
import { buildWidgetSnapshot, pushWidgetSnapshot } from "@/lib/widgets";
import { Btn, Callout, Sheet } from "@/components/ui";
import { LogSheet, TimerBar } from "@/components/logs";
import { BabyForm } from "@/components/BabyForm";
import { InstallButton } from "@/components/Install";
import { Cradle } from "@/components/Sky";
import { cn } from "@/utils/cn";
import { Home } from "@/pages/Home";
import { Tracker } from "@/pages/Tracker";
import { Growth } from "@/pages/Growth";
import { Guide, Milestones, Vaccines } from "@/pages/Plan";
import { Care, Danger } from "@/pages/Care";
import { Amals, Duas, Names } from "@/pages/Faith";
import { Mother, Trad } from "@/pages/Wellness";
import { Sounds, Tools } from "@/pages/Tools";
import { Journal, Report, Settings, Sources } from "@/pages/Family";
import { Reminders } from "@/pages/Reminders";
import { Medical } from "@/pages/Medical";

const NAV: { g: string; items: { id: PageId; t: string; I: LucideIcon }[] }[] = [
  { g: "امروز", items: [{ id: "home", t: "خانه", I: House }, { id: "tracker", t: "ثبت روزانه", I: CalendarDays }, { id: "reminders", t: "یادآور هوشمند", I: AlarmClock }, { id: "growth", t: "نمودار رشد", I: ChartLine }, { id: "vaccines", t: "واکسن و پایش", I: Syringe }, { id: "medical", t: "پرونده پزشکی", I: Stethoscope }] },
  { g: "راهنما", items: [{ id: "danger", t: "علائم خطر", I: Siren }, { id: "guide", t: "۲۶ هفته", I: RouteI }, { id: "care", t: "دانشنامه", I: BookOpen }, { id: "milestones", t: "تکامل و بازی", I: Blocks }, { id: "mother", t: "سلامت مادر", I: HeartPulse }, { id: "trad", t: "طب ایرانی", I: Leaf }] },
  { g: "معنویت", items: [{ id: "duas", t: "دعا و قرآن", I: ScrollText }, { id: "amal", t: "آداب و اعمال", I: HandHeart }, { id: "names", t: "نام نیکو", I: Tag }] },
  { g: "ابزار", items: [{ id: "tools", t: "محاسبه‌گرها", I: Calculator }, { id: "sounds", t: "آرامش و لالایی", I: Music }, { id: "journal", t: "دفتر خاطرات", I: NotebookPen }, { id: "report", t: "گزارش پزشک", I: Printer }, { id: "sources", t: "منابع", I: Library }, { id: "settings", t: "تنظیمات", I: Cog }] },
];
const ALL = NAV.flatMap((g) => g.items);

const Logo = ({ size = 40 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="-60 -8 120 104" aria-hidden><rect x="-60" y="-14" width="120" height="116" rx="30" fill="#0e1f3d" /><Cradle /></svg>
);

function NavList({ page, onPick }: { page: PageId; onPick?: () => void }) {
  return (
    <>
      {NAV.map((g) => (
        <div key={g.g} className="mb-4">
          <p className="mb-1 px-3 text-sm font-bold text-saffron">{g.g}</p>
          {g.items.map(({ id, t, I }) => (
            <a key={id} href={`#/${id}`} onClick={onPick} aria-current={page === id ? "page" : undefined}
              className={cn("flex min-h-[42px] items-center gap-3 rounded-xl px-3 font-medium", page === id ? "bg-teal text-on-solid" : "hover:bg-sunken", id === "danger" && page !== id && "text-anar")}><I size={19} />{t}</a>
          ))}
        </div>
      ))}
    </>
  );
}

function SearchSheet({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const inp = useRef<HTMLInputElement>(null);
  useEffect(() => inp.current?.focus(), []);
  const hits = search(q);
  return (
    <Sheet title="جست‌وجو در همهٔ برنامه" onClose={onClose} wide>
      <input ref={inp} type="search" className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="تب، زردی، عقیقه، شقاق، غلت زدن…" aria-label="عبارت جست‌وجو" />
      <ul className="mt-3 min-h-[40vh] divide-y divide-line" aria-live="polite">
        {q.length > 1 && hits.length === 0 && <li className="py-6 text-center text-muted">چیزی پیدا نشد. واژهٔ کوتاه‌تر یا هم‌معنی آن را بنویسید.</li>}
        {hits.map((h, i) => <li key={i}><button type="button" onClick={() => { go(h.page, h.param); onClose(); }} className="w-full py-2.5 text-right"><span className="flex items-baseline justify-between gap-3"><b>{h.t}</b><span className="shrink-0 text-sm font-bold text-saffron">{h.k}</span></span><span className="line-clamp-1 text-[0.92rem] text-muted">{h.s}</span></button></li>)}
      </ul>
    </Sheet>
  );
}

function Welcome() {
  const { set, toast } = useApp();
  const file = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState(false);
  const restore = async (f: File) => {
    try { const d = await readBackup(f); set(() => d); toast("داده‌ها بازگردانده شد"); go("home"); } catch { setErr(true); }
  };
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <div className="relative flex flex-col items-center justify-center overflow-hidden px-6 py-10 text-center text-white" style={{ background: "linear-gradient(180deg,#0a1730,#122c57 62%,#1d4a72)" }}>
        <svg viewBox="-160 -30 320 190" className="w-full max-w-[460px]" aria-hidden>
          {Array.from({ length: 34 }, (_, i) => <circle key={i} cx={((Math.sin(i * 12.9898) * 43758.5453) % 1) * 158} cy={62 + ((Math.sin(i * 78.233) * 12543.123) % 1) * 88} r={0.5 + (i % 4) * 0.35} fill="#fff" opacity={0.3 + (i % 3) * 0.2} />)}
          <g transform="translate(0 -6) scale(1.65)"><g className="anim-sway"><Cradle /></g></g>
        </svg>
        <h1 className="text-5xl font-black sm:text-6xl">گهواره</h1>
        <p className="mt-3 max-w-md text-lg text-white/90">همراه بیست‌وشش هفتهٔ نخست: ثبت روزانه، واکسن، رشد و علائم خطر، در کنار دعاهای مستند و طب ایرانیِ سنجیده با پژوهش.</p>
      </div>
      <div className="flex items-center justify-center px-5 py-10"><div className="w-full max-w-lg"><h2 className="text-2xl font-black">از نوزادتان بگویید</h2><p className="mb-6 text-muted">تاریخ‌ها و راهنماها با همین اطلاعات تنظیم می‌شود. همه‌چیز فقط در همین دستگاه می‌ماند.</p><BabyForm onDone={() => go("home")} />
        <div className="mt-6 flex flex-wrap gap-3 border-t border-line pt-5"><InstallButton variant="line" /><Btn variant="ghost" onClick={() => file.current?.click()}><Upload size={18} />بازگرداندن پشتیبان</Btn></div>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void restore(f); e.target.value = ""; }} />
        {err && <p role="alert" className="mt-3 font-medium text-anar">این فایل، پشتیبان گهواره نیست یا آسیب دیده است.</p>}
      </div></div>
    </div>
  );
}

function Splash() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <Logo size={72} />
        <p className="mt-4 text-xl font-black">گهواره</p>
        <p className="mt-1 text-muted">در حال خواندن داده‌های شما…</p>
      </div>
    </div>
  );
}

function Shell() {
  const { ready, state, set, baby, today, dark, saveError } = useApp();
  const { page, param } = useRoute();
  const [log, setLog] = useState<{ type?: LogType } | null>(null);
  const [find, setFind] = useState(false);
  const [menu, setMenu] = useState(false);
  const [who, setWho] = useState(false);
  const openLog = (type?: LogType) => setLog({ type });
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [page, param, state.babies.length > 0]);
  useEffect(() => { document.title = `${ALL.find((x) => x.id === page)?.t ?? "خانه"} | گهواره`; }, [page]);

  // اعلان محلیِ وب: تا وقتی اپ باز است هر دقیقه و با برگشت به پیش‌زمینه، یادآوری‌های رسیده را نشان بده.
  // (سروری در کار نیست؛ برای وقتی اپ بسته است، خروجی تقویم و بنر خانه پوشش می‌دهند.)
  // در APK این کار را زمان‌بندی نیتیو (اثر بعدی) انجام می‌دهد.
  useEffect(() => {
    if (isNative || !ready || !state.settings.notifications || !state.babies.length) return;
    let alive = true;
    const run = () => {
      if (!alive || document.visibilityState !== "visible") return;
      const list = dueReminders({ baby, today, now: new Date(), checks: state.checks, daily: state.daily, appts: state.appts, epds: state.epds, custom: state.customReminders, reminderHour: state.settings.reminderHour });
      void notifyDueReminders(list);
    };
    run();
    const id = window.setInterval(run, 60000);
    document.addEventListener("visibilitychange", run);
    return () => { alive = false; window.clearInterval(id); document.removeEventListener("visibilitychange", run); };
  }, [ready, state.settings.notifications, state.settings.reminderHour, state.babies.length, baby, state.checks, state.daily, state.appts, state.epds, state.customReminders, today]);

  // اعلان زمان‌بندی‌شدهٔ نیتیو (APK): موعدهای ۱۴ روز آینده از پیش رزرو می‌شوند و با هر تغییر
  // در ثبت‌ها (تیک قطره، واکسن انجام‌شده، یادآور تازه و…) دوباره هم‌گام می‌شوند؛ با خاموش‌کردن
  // از تنظیمات، همه لغو می‌شوند. گیر فقط وقتی برنامه باز است اجرا می‌شود، ولی رزروها می‌مانند.
  useEffect(() => {
    if (!isNative || !ready || !state.babies.length) return;
    if (!state.settings.notifications) { void cancelNativeReminders(); return; }
    const id = window.setTimeout(() => {
      void syncNativeReminders({ baby, today, checks: state.checks, daily: state.daily, appts: state.appts, epds: state.epds, custom: state.customReminders, reminderHour: state.settings.reminderHour });
    }, 600);
    return () => window.clearTimeout(id);
  }, [ready, state.settings.notifications, state.settings.reminderHour, state.babies.length, baby, state.checks, state.daily, state.appts, state.epds, state.customReminders, today]);

  // APK: لمس اعلان → صفحهٔ مربوط؛ دکمهٔ برگشت اندروید → صفحهٔ قبل یا کمینه‌سازی برنامه
  useEffect(() => {
    if (!isNative) return;
    let cleanupTap: (() => void) | undefined;
    let cleanupBack: (() => void) | undefined;
    void initNativeNotificationTap().then((fn) => { cleanupTap = fn; });
    void import("@capacitor/app").then(async ({ App: CapApp }) => {
      const handle = await CapApp.addListener("backButton", () => {
        if (window.location.hash && window.location.hash !== "#/home") window.history.back();
        else void CapApp.minimizeApp();
      });
      cleanupBack = () => { void handle.remove(); };
    });
    return () => { cleanupTap?.(); cleanupBack?.(); };
  }, []);

  // ویجت‌های صفحهٔ اصلی اندروید: اسنپ‌شات وضعیت امروز نوزاد برای نمایش روی هوم‌اسکرین (فقط APK)
  useEffect(() => {
    if (!isNative || !ready || !state.babies.length) return;
    const id = window.setTimeout(() => {
      void pushWidgetSnapshot(buildWidgetSnapshot(state, baby, today));
    }, 700);
    return () => window.clearTimeout(id);
  }, [ready, state.babies.length, baby, state.logs, state.checks, state.daily, state.appts, state.epds, state.customReminders, today]);

  // دیپ‌لینک‌ها از ویجت/میانبرها (gahvareh://log/breast و…)؛ هم اجرای سرد و هم گرم
  useEffect(() => {
    if (!isNative) return;
    let alive = true;
    let handle: { remove: () => void } | undefined;
    const LOG_TYPES: LogType[] = ["breast", "bottle", "pump", "sleep", "diaper", "temp", "med", "tummy", "bath", "note"];
    const PAGES: Record<string, string> = { home: "home", tracker: "tracker", reminders: "reminders", vaccines: "vaccines", growth: "growth", mother: "mother", journal: "journal", medical: "medical", duas: "duas" };
    const apply = (raw?: string | null): void => {
      if (!raw) return;
      try {
        const u = new URL(raw);
        if (u.hostname === "log") {
          const type = u.pathname.split("/").filter(Boolean)[0];
          if (type && LOG_TYPES.includes(type as LogType)) {
            window.location.hash = "#/tracker";
            openLog(type as LogType);
          }
          return;
        }
        const page = PAGES[u.hostname] ?? PAGES[u.pathname.replace("/", "")];
        if (page) window.location.hash = `#/${page}`;
      } catch { /* نشانی نامعتبر را نادیده بگیر */ }
    };
    void import("@capacitor/app").then(async ({ App: CapApp }) => {
      if (!alive) return;
      handle = await CapApp.addListener("appUrlOpen", (e) => apply(e.url));
      const launch = await CapApp.getLaunchUrl().catch(() => null);
      if (alive) apply(launch?.url);
    });
    return () => { alive = false; handle?.remove(); };
  }, []);

  if (!ready) return <Splash />;
  if (!state.babies.length) return <Welcome />;

  const body = {
    home: <Home key={baby.id} openLog={openLog} />, tracker: <Tracker key={baby.id} openLog={openLog} />, reminders: <Reminders key={baby.id} />, growth: <Growth />, vaccines: <Vaccines param={param} key={`${baby.id}${param}`} />, medical: <Medical key={baby.id} />,
    guide: <Guide param={param} />, milestones: <Milestones key={baby.id} />, care: <Care param={param} />, danger: <Danger param={param} key={param} />,
    duas: <Duas param={param} />, amal: <Amals />, names: <Names />, trad: <Trad param={param} key={param} />, mother: <Mother />,
    tools: <Tools key={baby.id} />, sounds: <Sounds />, journal: <Journal />, report: <Report />, settings: <Settings />, sources: <Sources />,
  }[page] ?? <Home openLog={openLog} />;

  return (
    <div className="lg:grid lg:grid-cols-[248px_1fr]">
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }} className="sr-only focus:not-sr-only focus:fixed focus:right-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-ink focus:px-4 focus:py-2 focus:text-bg">رفتن به محتوا</a>
      <aside className="no-print scroll-thin sticky top-0 hidden h-dvh overflow-y-auto border-l border-line bg-surface px-3 py-4 lg:block">
        <a href="#/home" className="mb-5 flex items-center gap-3 px-2"><Logo /><span className="text-2xl font-black">گهواره</span></a>
        <nav aria-label="بخش‌ها"><NavList page={page} /></nav>
      </aside>
      <div className="min-w-0">
        <header className="no-print sticky top-0 z-30 border-b border-line bg-bg">
          <div className="mx-auto flex h-[60px] max-w-6xl items-center gap-1.5 px-4">
            <a href="#/home" aria-label="خانه" className="lg:hidden"><Logo size={36} /></a>
            <button type="button" onClick={() => setWho(true)} className="flex min-w-0 items-center gap-2 rounded-xl px-2 py-1 text-right hover:bg-sunken">
              <span className="min-w-0 leading-tight"><b className="block truncate">{baby.name}</b><span className="block truncate text-[0.8rem] text-muted">{fmtAge(baby.birthDate, today)}</span></span><ChevronDown size={16} className="shrink-0 text-muted" />
            </button>
            <span className="ms-auto hidden text-[0.95rem] text-muted md:block">{fmtDate(today, "full")}</span>
            <span className="ms-auto flex items-center gap-1 md:ms-3">
              <Btn variant="ghost" size="icon" aria-label="جست‌وجو" onClick={() => setFind(true)}><Search size={21} /></Btn>
              <Btn variant="ghost" size="icon" aria-label={dark ? "زمینهٔ روشن" : "زمینهٔ شب"} onClick={() => set((s) => ({ ...s, settings: { ...s.settings, theme: dark ? "light" : "dark" } }))}>{dark ? <Sun size={21} /> : <MoonStar size={21} />}</Btn>
              <Btn className="hidden lg:inline-flex" onClick={() => openLog()}><Plus size={18} />ثبت</Btn>
            </span>
          </div>
        </header>
        <TimerBar />
        <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-32 pt-6 outline-none lg:pb-16">
          {saveError && <div className="mb-5"><Callout tone="warn" title="ذخیره نشد">فضای مرورگر پر است یا ذخیره‌سازی بسته است. از تنظیمات پشتیبان بگیرید و چند عکس را حذف کنید.</Callout></div>}
          {body}
          <footer className="no-print mt-14 border-t border-line pt-4 text-sm text-muted">گهواره برای آگاهی و ثبت است و جای معاینهٔ پزشک را نمی‌گیرد. در خطر، ۱۱۵. <a href="#/sources" className="underline underline-offset-4">منابع</a></footer>
        </main>
      </div>

      <nav aria-label="پیمایش اصلی" className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        {([["home", "خانه", House], ["tracker", "ثبت‌ها", CalendarDays]] as const).map(([id, t, I]) => <a key={id} href={`#/${id}`} aria-current={page === id ? "page" : undefined} className={cn("flex min-h-[62px] flex-col items-center justify-center text-[0.78rem] font-medium", page === id ? "text-teal" : "text-muted")}><I size={22} />{t}</a>)}
        <button type="button" onClick={() => openLog()} aria-label="ثبت تازه" className="grid place-items-center"><span className="-mt-6 grid h-14 w-14 place-items-center rounded-full bg-teal text-on-solid shadow-lg ring-4 ring-bg"><Plus size={28} /></span></button>
        <a href="#/danger" aria-current={page === "danger" ? "page" : undefined} className="flex min-h-[62px] flex-col items-center justify-center text-[0.78rem] font-medium text-anar"><Siren size={22} />علائم خطر</a>
        <button type="button" onClick={() => setMenu(true)} className="flex min-h-[62px] flex-col items-center justify-center text-[0.78rem] font-medium text-muted"><Menu size={22} />همهٔ بخش‌ها</button>
      </nav>

      {log && <LogSheet type={log.type} onClose={() => setLog(null)} />}
      {find && <SearchSheet onClose={() => setFind(false)} />}
      {menu && <Sheet title="همهٔ بخش‌ها" onClose={() => setMenu(false)}><nav aria-label="همهٔ بخش‌ها" className="columns-2 gap-3 [&>div]:break-inside-avoid"><NavList page={page} onPick={() => setMenu(false)} /></nav></Sheet>}
      {who && (
        <Sheet title="پرونده‌ها" onClose={() => setWho(false)}>
          <div className="space-y-2">{state.babies.map((b) => <button key={b.id} type="button" onClick={() => { set((s) => ({ ...s, activeId: b.id })); setWho(false); }} className={cn("w-full rounded-2xl border-2 px-4 py-3 text-right", b.id === baby.id ? "border-teal bg-teal-soft" : "border-line")}><b className="block">{b.name}</b><span className="text-muted">{fmtAge(b.birthDate, today)}، متولد {fmtDate(b.birthDate)}</span></button>)}</div>
          <Btn variant="line" className="mt-4 w-full" onClick={() => { setWho(false); go("settings"); }}>ویرایش یا افزودن نوزاد</Btn>
        </Sheet>
      )}
    </div>
  );
}

export default function App() {
  return <AppProvider><Shell /></AppProvider>;
}
