import { useRef, useState } from "react";
import { Bell, Download, FileSpreadsheet, ImagePlus, Pencil, Plus, Printer, Trash2, Upload, UserPlus } from "lucide-react";
import { EMPTY, lastDays, readBackup, sumDay, uid, useApp, type Baby, type Memory, type State } from "@/lib/store";
import { diffDays, fa, faNum, fmtAge, fmtDate, fmtTime, isoOf, relDays, todayISO } from "@/lib/jalali";
import { VISITS } from "@/data/schedule";
import { STAGES } from "@/data/milestones";
import { SOURCES } from "@/data/sources";
import { METRICS, type Metric } from "@/lib/who";
import { GrowthChart } from "./Growth";
import { BabyForm } from "@/components/BabyForm";
import { InstallButton } from "@/components/Install";
import { useInstallMode } from "@/lib/pwa";
import { notificationPermission, requestNotificationPermission, showTestNotification } from "@/lib/notify";
import { downloadCSV, logsToCSV } from "@/lib/export";
import { Btn, Callout, Choice, DateField, Empty, Field, PageHead, Sheet, Tabs } from "@/components/ui";

/* ───────── دفتر خاطرات ───────── */
const FIRSTS = ["اولین لبخند", "اولین خندهٔ صدادار", "افتادن بند ناف", "اولین حمام", "اولین شب خواب طولانی", "اولین غلت", "اولین زیارت", "اولین سفر", "اولین دندان"];
const shrink = (f: File): Promise<string> =>
  new Promise((ok, no) => {
    const img = new Image();
    const url = URL.createObjectURL(f);
    img.onload = () => {
      const k = Math.min(1, 640 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error("image")); };
    img.src = url;
  });

export function Journal() {
  const { state, set, baby, toast } = useApp();
  const [form, setForm] = useState<Partial<Memory> | null>(null);
  const list = state.memories.filter((m) => m.babyId === baby.id).sort((a, b) => (a.date < b.date ? 1 : -1));
  const left = FIRSTS.filter((f) => !list.some((m) => m.title === f));
  return (
    <div>
      <PageHead title="دفتر خاطرات" lead={`اولین‌ها و روزهای ${baby.name}، با تاریخ شمسی و سن دقیق.`}><Btn onClick={() => setForm({})}><Plus size={18} />خاطرهٔ تازه</Btn></PageHead>
      {left.length > 0 && <div className="mb-6 flex flex-wrap gap-2">{left.map((f) => <Btn key={f} size="sm" variant="line" onClick={() => setForm({ title: f })}><Plus size={15} />{f}</Btn>)}</div>}
      {list.length === 0 ? <Empty title="اولین خاطره را بنویسید">یکی از «اولین‌ها» را لمس کنید یا چیزی آزاد بنویسید.</Empty> : (
        <ol className="columns-1 gap-5 sm:columns-2 lg:columns-3">
          {list.map((m) => (
            <li key={m.id} className="panel mb-5 break-inside-avoid overflow-hidden">
              {m.photo && <img src={m.photo} alt={m.title} className="w-full" />}
              <div className="p-4">
                <h2 className="text-lg font-black">{m.title}</h2>
                <p className="text-sm text-muted">{fmtDate(m.date)}، {fmtAge(baby.birthDate, m.date)}</p>
                {m.text && <p className="mt-2 whitespace-pre-line">{m.text}</p>}
                <div className="mt-2 flex gap-1"><Btn size="sm" variant="ghost" onClick={() => setForm(m)}><Pencil size={15} />ویرایش</Btn><Btn size="sm" variant="ghost" className="text-anar" onClick={() => { set((s) => ({ ...s, memories: s.memories.filter((x) => x.id !== m.id) })); toast("خاطره حذف شد", () => set((s) => ({ ...s, memories: [...s.memories, m] }))); }}><Trash2 size={15} />حذف</Btn></div>
              </div>
            </li>
          ))}
        </ol>
      )}
      {form && <MemoryForm init={form} onClose={() => setForm(null)} />}
    </div>
  );
}
function MemoryForm({ init, onClose }: { init: Partial<Memory>; onClose: () => void }) {
  const { set, baby, toast } = useApp();
  const [title, setTitle] = useState(init.title ?? "");
  const [text, setText] = useState(init.text ?? "");
  const [date, setDate] = useState(init.date ?? todayISO());
  const [photo, setPhoto] = useState(init.photo);
  const [err, setErr] = useState("");
  return (
    <Sheet title={init.id ? "ویرایش خاطره" : "خاطرهٔ تازه"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return setErr("برای خاطره عنوان بنویسید.");
        const m: Memory = { id: init.id ?? uid(), babyId: baby.id, title: title.trim(), text: text.trim() || undefined, date, photo };
        set((s) => ({ ...s, memories: [...s.memories.filter((x) => x.id !== m.id), m] }));
        toast("خاطره ذخیره شد");
        onClose();
      }}>
        <Field label="عنوان"><input className="field" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="تاریخ"><DateField value={date} onChange={setDate} min={baby.birthDate} max={todayISO()} /></Field>
        <Field label="متن"><textarea rows={4} className="field" value={text} onChange={(e) => setText(e.target.value)} /></Field>
        {photo && <div><img src={photo} alt="پیش‌نمایش عکس" className="max-h-52 rounded-2xl" /><Btn size="sm" variant="ghost" className="mt-1 text-anar" onClick={() => setPhoto(undefined)}>برداشتن عکس</Btn></div>}
        <label className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl border-[1.5px] border-dashed border-muted px-5 font-bold focus-within:outline focus-within:outline-2 focus-within:outline-teal"><ImagePlus size={18} />{photo ? "عوض کردن عکس" : "افزودن عکس"}<input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setPhoto(await shrink(f)); setErr(""); } catch { setErr("این عکس باز نشد. یک فایل JPG یا PNG انتخاب کنید."); } }} /></label>
        {err && <p role="alert" className="font-medium text-anar">{err}</p>}
        <Btn type="submit" className="w-full">ذخیرهٔ خاطره</Btn>
      </form>
    </Sheet>
  );
}

/* ───────── گزارش پزشک ───────── */
export function Report() {
  const { state, baby, age, today, isChecked } = useApp();
  const [span, setSpan] = useState<"7" | "14" | "30">("7");
  const days = lastDays(today, Number(span)).filter((d) => d >= baby.birthDate);
  const sums = days.map((d) => sumDay(state.logs, baby.id, d));
  const active = sums.filter((s) => s.feeds + s.wet + s.dirty + s.sleepMs > 0);
  const avg = (f: (s: (typeof sums)[0]) => number) => (active.length ? active.reduce((a, s) => a + f(s), 0) / active.length : 0);
  const from = days[0] ?? today;
  const recent = state.logs.filter((l) => l.babyId === baby.id && (l.type === "temp" || l.type === "med" || l.type === "note") && isoOf(new Date(l.at)) >= from).sort((a, b) => b.at - a.at).slice(0, 25);
  const growth = state.growth.filter((g) => g.babyId === baby.id).sort((a, b) => (a.date < b.date ? -1 : 1));
  const m = Math.max(0, age.correctedDays) / 30.4375;
  const st = STAGES.filter((s) => s.from <= m).pop() ?? STAGES[0];
  const Row = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between gap-4 border-b border-line py-1.5"><dt className="text-muted">{k}</dt><dd className="font-bold">{v}</dd></div>;
  return (
    <div>
      <div className="no-print"><PageHead title="گزارش پزشک" lead="خلاصهٔ یک‌صفحه‌ای برای ویزیت؛ چاپ کنید یا به‌صورت PDF ذخیره کنید."><Btn onClick={() => window.print()}><Printer size={18} />چاپ یا PDF</Btn></PageHead>
        <Tabs label="بازه" value={span} onChange={setSpan} items={[{ id: "7", t: "۷ روز" }, { id: "14", t: "۱۴ روز" }, { id: "30", t: "۳۰ روز" }]} /></div>
      <article className="panel mt-4 space-y-6 p-5 sm:p-8">
        <header className="border-b-2 border-ink pb-3"><h2 className="text-2xl font-black">{baby.name}</h2><p>{baby.sex === "girl" ? "دختر" : "پسر"}، {fmtAge(baby.birthDate, today)}، متولد {fmtDate(baby.birthDate)}، {fa(baby.gestWeeks)} هفته</p><p className="text-sm text-muted">تهیه‌شده در {fmtDate(today, "full")}</p></header>
        <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
          <section><h3 className="mb-1 font-black">میانگین روزانه، {fmtDate(from, "dayMonth")} تا {fmtDate(today, "dayMonth")}</h3>
            {active.length ? <dl><Row k="نوبت شیر" v={faNum(avg((s) => s.feeds))} /><Row k="شیر با شیشه" v={`${faNum(avg((s) => s.ml), 0)} سی‌سی`} /><Row k="شیر دوشیده" v={`${faNum(avg((s) => s.pumpMl), 0)} سی‌سی`} /><Row k="خواب" v={`${faNum(avg((s) => s.sleepMs) / 3600000)} ساعت`} /><Row k="پوشک خیس" v={faNum(avg((s) => s.wet))} /><Row k="پوشک کثیف" v={faNum(avg((s) => s.dirty))} /><Row k="روزهای ثبت‌شده" v={fa(`${active.length} از ${days.length}`)} /></dl> : <p className="text-muted">در این بازه ثبتی نیست.</p>}</section>
          <section><h3 className="mb-1 font-black">واکسن و مراقبت</h3><dl>{VISITS.filter((v) => v.kind !== "mother" && v.at(baby.birthDate) <= today).map((v) => { const c = isChecked(`visit:${v.id}`); return <Row key={v.id} k={v.title} v={c ? fmtDate(c, "numeric") : "ثبت نشده"} />; })}</dl></section>
        </div>
        <section><h3 className="mb-1 font-black">رشد</h3>
          {growth.length ? <><div className="grid gap-4 md:grid-cols-3">{(Object.keys(METRICS) as Metric[]).map((k) => { const last = [...growth].reverse().find((g) => g[k]); return <div key={k}><b>{METRICS[k].title}: </b>{last ? `${faNum(last[k]!, 2)} ${METRICS[k].unit} (${fmtDate(last.date, "numeric")})` : "ثبت نشده"}</div>; })}</div><div className="mt-3"><GrowthChart metric="weight" baby={baby} rows={growth} height={300} interactive={false} /></div></> : <p className="text-muted">اندازه‌ای ثبت نشده است.</p>}</section>
        <section><h3 className="mb-1 font-black">تکامل، {st.title}</h3><p><b>دیده نشده: </b>{st.items.filter((i) => !isChecked(`ms:${i.id}`)).map((i) => i.t).join("؛ ") || "همهٔ موارد دیده شده است."}</p></section>
        <section><h3 className="mb-1 font-black">دما، دارو و یادداشت‌ها</h3>{recent.length ? <ul className="divide-y divide-line">{recent.map((l) => <li key={l.id} className="flex gap-4 py-1.5"><span className="shrink-0 text-muted">{fmtDate(isoOf(new Date(l.at)), "numeric")}، {fmtTime(l.at)}</span><span>{[l.temp && `${faNum(l.temp)} درجه`, l.med, l.note].filter(Boolean).join("، ")}</span></li>)}</ul> : <p className="text-muted">موردی ثبت نشده است.</p>}</section>
      </article>
    </div>
  );
}

/* ───────── تنظیمات ───────── */
export function Settings() {
  const { state, set, baby, toast } = useApp();
  const [edit, setEdit] = useState<Baby | "new" | null>(null);
  const [wipe, setWipe] = useState<"all" | Baby | null>(null);
  const [err, setErr] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const S = state.settings;
  const installed = useInstallMode() === "installed";
  const [perm, setPerm] = useState(notificationPermission());
  const upd = (p: Partial<State["settings"]>) => set((s) => ({ ...s, settings: { ...s.settings, ...p } }));
  const save = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: "application/json" }));
    a.download = `gahvareh-${fmtDate(todayISO(), "numeric").replace(/\//g, "-")}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    upd({ lastBackup: todayISO() });
    toast("نسخهٔ پشتیبان ساخته شد");
  };
  const restore = async (f: File) => {
    try {
      const d = await readBackup(f);
      const before = state;
      set(() => d);
      setErr("");
      toast("داده‌ها بازگردانده شد", () => set(() => before));
    } catch { setErr("این فایل، پشتیبان گهواره نیست یا آسیب دیده است. فایل JSON ساخته‌شده در همین صفحه را انتخاب کنید."); }
  };
  return (
    <div className="max-w-2xl">
      <PageHead title="تنظیمات" />
      {!installed && <section className="mb-8"><h2 className="mb-1 text-lg font-black">نصب برنامه</h2><p className="mb-3 text-muted">گهواره مثل یک برنامهٔ مستقل روی گوشی می‌نشیند و بدون اینترنت هم کار می‌کند.</p><InstallButton /></section>}
      <section className="mb-8"><h2 className="mb-2 text-lg font-black">نوزادان</h2>
        <ul className="panel divide-y divide-line px-4">{state.babies.map((b) => (
          <li key={b.id} className="flex items-center gap-2 py-3"><button type="button" onClick={() => set((s) => ({ ...s, activeId: b.id }))} className="flex-1 text-right"><b>{b.name}</b>{b.id === baby.id && <span className="me-2 rounded-full bg-teal-soft px-2.5 text-sm font-bold text-teal ms-2">پروندهٔ باز</span>}<span className="block text-sm text-muted">{fmtAge(b.birthDate, todayISO())}، متولد {fmtDate(b.birthDate)}</span></button>
            <Btn size="icon" variant="ghost" aria-label={`ویرایش ${b.name}`} onClick={() => setEdit(b)}><Pencil size={18} /></Btn><Btn size="icon" variant="ghost" aria-label={`حذف ${b.name}`} className="text-anar" onClick={() => setWipe(b)}><Trash2 size={18} /></Btn></li>))}</ul>
        <Btn variant="line" className="mt-3" onClick={() => setEdit("new")}><UserPlus size={18} />افزودن نوزاد (دوقلو)</Btn></section>
      <section className="mb-8 space-y-4"><h2 className="text-lg font-black">نمایش</h2>
        <div><span className="mb-1 block text-sm font-medium">زمینه؛ «خودکار» از ساعت ۱۹ تا ۶ تیره می‌شود</span><Choice label="زمینه" value={S.theme} onChange={(theme) => upd({ theme })} items={[{ id: "auto", t: "خودکار" }, { id: "light", t: "روشن" }, { id: "dark", t: "شب" }]} /></div>
        <div><span className="mb-1 block text-sm font-medium">اندازهٔ نوشته (در همهٔ برنامه)</span><Choice label="اندازهٔ نوشته" value={String(S.fontScale)} onChange={(v) => upd({ fontScale: Number(v) })} items={[{ id: "0.92", t: "کوچک" }, { id: "1", t: "معمولی" }, { id: "1.12", t: "بزرگ" }, { id: "1.25", t: "بزرگ‌تر" }]} /></div>
        <div><span className="mb-1 block text-sm font-medium">اندازهٔ متن عربی (دعا و قرآن)</span><Choice label="اندازهٔ متن عربی" value={String(S.arabicScale)} onChange={(v) => upd({ arabicScale: Number(v) })} items={[{ id: "0.9", t: "کوچک" }, { id: "1", t: "معمولی" }, { id: "1.2", t: "بزرگ" }, { id: "1.4", t: "بزرگ‌تر" }, { id: "1.6", t: "خیلی بزرگ" }]} /></div></section>
      <section className="mb-8 space-y-4"><h2 className="text-lg font-black">یادآوری‌ها</h2>
        <p className="text-muted">وقتی روشن است، موعد واکسن و مراقبت، نوبت پزشک، قطره‌های روزانه و تکرار پرسش‌نامهٔ مادر را با اعلانِ گوشی یادآوری می‌کنیم. اعلان فقط وقتی ساخته می‌شود که برنامه باز (یا نصب‌شده در پس‌زمینه) باشد؛ برای وقتی بسته است، دکمهٔ «تقویم (.ics)» در صفحهٔ واکسن و بنر «یادآوری امروز» در خانه همان کار را می‌کنند.</p>
        {perm === "unsupported"
          ? <Callout tone="warn" title="این مرورگر اعلان را پشتیبانی نمی‌کند">در آیفون، اعلان فقط در برنامهٔ نصب‌شده می‌آید. در هر صورت بنر «یادآوری امروز» در خانه و خروجی تقویم همیشه کار می‌کنند.</Callout>
          : perm === "denied"
            ? <Callout tone="warn" title="اعلان مسدود شده است">از تنظیمات مرورگر یا گوشی، اجازهٔ اعلان برای گهواره را روشن کنید؛ بعد برگردید و «روشن» را بزنید.</Callout>
            : null}
        <div>
          <span className="mb-1 block text-sm font-medium">اعلان یادآوری‌ها {perm === "granted" ? "— اجازه داده شده است" : ""}</span>
          <Choice label="اعلان یادآوری‌ها" value={S.notifications ? "yes" : "no"} onChange={async (v) => {
            const on = v === "yes";
            upd({ notifications: on });
            if (on && perm !== "granted") setPerm(await requestNotificationPermission());
          }} items={[{ id: "yes", t: "روشن" }, { id: "no", t: "خاموش" }]} />
        </div>
        {perm === "granted" && S.notifications && <Btn variant="line" onClick={async () => { if (!(await showTestNotification())) toast("اعلان نشان داده نشد؛ تنظیمات گوشی را بررسی کنید"); }}><Bell size={18} />آزمایش اعلان</Btn>}
      </section>
      <section className="mb-8"><h2 className="mb-1 text-lg font-black">داده‌های شما</h2><p className="mb-3 text-muted">همه‌چیز فقط در همین دستگاه نگه داشته می‌شود و جایی فرستاده نمی‌شود. با حذف برنامه یا پاک شدن دادهٔ مرورگر از بین می‌رود؛ هر هفته پشتیبان بگیرید.</p>
        {!S.lastBackup
          ? <div className="mb-3"><Callout tone="warn" title="هنوز پشتیبان نگرفته‌اید">اگر گوشی عوض شود یا دادهٔ مرورگر پاک شود، ثبت‌ها و خاطرات برنمی‌گردد. همین حالا یک نسخه بگیرید و جایی امن نگه دارید.</Callout></div>
          : diffDays(S.lastBackup, todayISO()) > 7
            ? <div className="mb-3"><Callout tone="warn" title={`${relDays(diffDays(todayISO(), S.lastBackup))} پشتیبان گرفتید`}>پشتیبان تازه بگیرید؛ این نسخه فقط تا {fmtDate(S.lastBackup)} را دارد.</Callout></div>
            : <p className="mb-3 text-[0.95rem] text-leaf"><b>آخرین پشتیبان: {fmtDate(S.lastBackup, "long")}</b></p>}
        <div className="flex flex-wrap gap-2"><Btn onClick={save}><Download size={18} />گرفتن پشتیبان</Btn><Btn variant="line" onClick={() => file.current?.click()}><Upload size={18} />بازگرداندن</Btn><Btn variant="line" disabled={!state.logs.some((l) => l.babyId === baby.id)} onClick={() => { downloadCSV(`gahvareh-logs-${baby.id}.csv`, logsToCSV(state.logs, baby)); toast("خروجی CSV ساخته شد"); }}><FileSpreadsheet size={18} />خروجی CSV ثبت‌ها</Btn><Btn variant="ghost" className="text-anar" onClick={() => setWipe("all")}><Trash2 size={18} />پاک کردن همه</Btn></div>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void restore(f); e.target.value = ""; }} />
        {err && <p role="alert" className="mt-3 font-medium text-anar">{err}</p>}</section>
      {edit && <Sheet title={edit === "new" ? "نوزاد تازه" : `ویرایش ${edit.name}`} onClose={() => setEdit(null)}><BabyForm edit={edit === "new" ? undefined : edit} onDone={() => setEdit(null)} /></Sheet>}
      {wipe && (
        <Sheet title={wipe === "all" ? "پاک کردن همهٔ داده‌ها؟" : `حذف پروندهٔ ${wipe.name}؟`} onClose={() => setWipe(null)}>
          <p>{wipe === "all" ? "همهٔ نوزادان، ثبت‌ها، نمودارها و خاطرات پاک می‌شود و برگشت ندارد. اول پشتیبان بگیرید." : "ثبت‌ها، نمودار رشد و خاطرات این نوزاد پاک می‌شود و برگشت ندارد."}</p>
          <div className="mt-5 grid grid-cols-2 gap-3"><Btn variant="line" onClick={() => setWipe(null)}>نگه داشتن</Btn><Btn variant="danger" onClick={() => {
            if (wipe === "all") set(() => EMPTY);
            else { const id = wipe.id; set((s) => { const f = <T extends { babyId: string }>(a: T[]) => a.filter((x) => x.babyId !== id); const o = <T,>(r: Record<string, T>) => Object.fromEntries(Object.entries(r).filter(([k]) => !k.startsWith(`${id}|`))) as Record<string, T>; const babies = s.babies.filter((b) => b.id !== id); return { ...s, babies, activeId: babies[0]?.id ?? null, logs: f(s.logs), growth: f(s.growth), memories: f(s.memories), appts: f(s.appts), timers: f(s.timers), checks: o(s.checks), daily: o(s.daily) }; }); }
            setWipe(null);
          }}>حذف</Btn></div>
        </Sheet>
      )}
    </div>
  );
}

/* ───────── منابع ───────── */
export function Sources() {
  const g = { med: "پزشکی", trad: "طب ایرانی و کارآزمایی‌ها", rel: "قرآن، دعا و حدیث" } as const;
  return (
    <div className="max-w-3xl">
      <PageHead title="منابع و روش کار" lead="هر راهنما، منبع خودش را زیر متن دارد. این‌جا فهرست کامل است." />
      <Callout title="حد و مرز این برنامه">این برنامه برای آگاهی و ثبت است و جای معاینه، تشخیص یا نسخه را نمی‌گیرد. برنامهٔ واکسن و مقدار داروها ممکن است تغییر کند؛ ملاک نهایی کارت واکسن، مرکز بهداشت و پزشک نوزاد شماست. احکام، خلاصهٔ نظر مشهور است و ملاک، رسالهٔ مرجع شماست.</Callout>
      {(Object.keys(g) as (keyof typeof g)[]).map((k) => (
        <section key={k} className="mt-8"><h2 className="text-lg font-black">{g[k]}</h2>
          <ul className="divide-y divide-line">{Object.entries(SOURCES).filter(([, s]) => s.g === k).map(([id, s]) => <li key={id} className="py-2.5">{s.u ? <a href={s.u} target="_blank" rel="noreferrer" className="font-bold underline decoration-line underline-offset-4 hover:text-teal hover:decoration-teal">{s.t}</a> : <b>{s.t}</b>}<span className="block text-[0.92rem] text-muted">{s.o}</span></li>)}</ul></section>
      ))}
      <section className="mt-8"><h2 className="text-lg font-black">چگونه انتخاب شد</h2><ul className="list-disc space-y-1 pr-5 marker:text-saffron-fill"><li>پزشکی: اولویت با برنامهٔ کشوری ایران، سپس سازمان جهانی بهداشت و انجمن‌های تخصصی.</li><li>طب ایرانی: توصیه‌ای که زیانش ثابت شده، هرچند در کتاب معتبر آمده باشد، در ستون «کنار گذاشته شود» است.</li><li>دعا: فقط با نشانی روشن. متن آیات از پایگاه قرآنی گرفته شده است. آنچه سند روشنی نداشت، به همین نام معرفی شده است.</li></ul></section>
    </div>
  );
}
