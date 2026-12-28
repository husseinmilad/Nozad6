import { useState } from "react";
import { ArrowLeft, ChevronDown, Droplets, HandHeart, HeartHandshake, Milk, Moon, Phone, Plus, Square } from "lucide-react";
import { useApp, sumDay, type LogType } from "@/lib/store";
import { addDays, ago, diffDays, fa, fmtAge, fmtDate, fmtDur, relDays } from "@/lib/jalali";
import { go } from "@/lib/nav";
import { Sky } from "@/components/Sky";
import { InstallCard } from "@/components/Install";
import { Btn, Callout, CheckRow, Fold } from "@/components/ui";
import { LOG_META, useNow, useTimers } from "@/components/logs";
import { dueReminders } from "@/lib/reminders";
import { WEEKS } from "@/data/weeks";
import { VISITS } from "@/data/schedule";
import { DUAS, WISDOM } from "@/data/duas";
import { AMAL } from "@/data/amal";
import { cn } from "@/utils/cn";

export function Home({ openLog }: { openLog: (t?: LogType) => void }) {
  const { state, baby, age, today, addLog, isChecked, toggleCheck, isDaily, toggleDaily } = useApp();
  const now = useNow(30000);
  const { find, start, finish } = useTimers();
  const [sel, setSel] = useState(age.week);
  const w = WEEKS[sel - 1];
  const from = addDays(baby.birthDate, (sel - 1) * 7);
  const isNow = sel === age.week && !age.over;
  const s = sumDay(state.logs, baby.id, today);
  const logs = state.logs.filter((l) => l.babyId === baby.id);
  const last = (...t: LogType[]) => logs.filter((l) => t.includes(l.type)).reduce<number>((m, l) => Math.max(m, l.end && l.type === "sleep" ? l.end : l.at), 0);
  const lastFeed = last("breast", "bottle");
  const lastSleep = last("sleep");
  const lastDiaper = last("diaper");
  const sleeping = find("sleep");
  const nursing = find("breast");

  const tummyGoal = age.months < 1 ? "۳ نوبت یک‌دقیقه‌ای" : age.months < 3 ? "در مجموع ۱۰ تا ۱۵ دقیقه" : "در مجموع ۲۰ تا ۳۰ دقیقه";
  const tasks = [
    ...(age.days >= 3 ? [{ id: "t-vit", t: "قطرهٔ آ+د یا مولتی‌ویتامین", s: "۲۵ قطره (یک سی‌سی) از فرآوردهٔ رایج کشوری" }] : []),
    ...(age.months >= 6 ? [{ id: "t-iron", t: "قطرهٔ آهن", s: "بین دو وعدهٔ شیر؛ مقدار را از مراقب سلامت بپرسید" }] : []),
    { id: "t-tummy", t: "دمر در بیداری", s: tummyGoal },
    { id: "t-talk", t: "بازی این هفته", s: WEEKS[age.week - 1].play },
    { id: "d-kursi", t: "آیةالکرسی پیش از خواب", s: "دست بر سر نوزاد، آرام" },
    { id: "t-mom", t: "استراحت مادر", s: "یک خواب پیوسته یا بیست دقیقه برای خودش" },
  ];

  const upcoming = [
    ...VISITS.filter((v) => !isChecked(`visit:${v.id}`)).map((v) => ({ id: `visit:${v.id}`, t: v.title, d: v.at(baby.birthDate), until: v.until?.(baby.birthDate), page: "vaccines" as const, kind: v.kind })),
    ...AMAL.filter((a) => (!a.sex || a.sex === baby.sex) && !isChecked(`amal:${a.id}`) && a.day > 0 && a.day - age.days < 14 && a.day - age.days > -14).map((a) => ({ id: `amal:${a.id}`, t: a.title, d: addDays(baby.birthDate, a.day), until: undefined, page: "amal" as const, kind: "amal" })),
    ...state.appts.filter((a) => a.babyId === baby.id && !a.done && a.date >= today).map((a) => ({ id: `appt:${a.id}`, t: a.title, d: a.date, until: undefined, page: "vaccines" as const, kind: "appt" })),
  ].filter((u) => u.d >= addDays(baby.birthDate, 0) && (u.until ?? u.d) >= addDays(today, -60)).sort((a, b) => (a.d < b.d ? -1 : 1)).slice(0, 5);

  const reminders = dueReminders({ baby, today, now: new Date(now), checks: state.checks, daily: state.daily, appts: state.appts, epds: state.epds, custom: state.customReminders, reminderHour: state.settings.reminderHour }).filter((r) => r.urgency !== "soon").slice(0, 3);
  const [openTasks, setOpenTasks] = useState(true);
  const [openUpcoming, setOpenUpcoming] = useState(true);
  const [openDua, setOpenDua] = useState(true);

  // دسترسی سریع: همان هویتِ آیکون/رنگِ ثبت‌ها (LOG_META) در یک لمس، بدون باز کردنِ فهرست ثبت
  const quick = [
    { type: (baby.feeding === "formula" ? "bottle" : "breast") as LogType, label: baby.feeding === "formula" ? "شیشه دادن" : "شیر دادن", active: !!nursing, onClick: () => (nursing ? finish("breast") : openLog(baby.feeding === "formula" ? "bottle" : "breast")) },
    { type: "diaper" as LogType, label: "پوشک", active: false, onClick: () => openLog("diaper") },
    { type: "sleep" as LogType, label: sleeping ? "بیدار شد" : "خوابید", active: !!sleeping, onClick: () => (sleeping ? finish("sleep") : start("sleep")) },
    { type: "med" as LogType, label: "دارو", active: false, onClick: () => openLog("med") },
    { type: "temp" as LogType, label: "دما", active: false, onClick: () => openLog("temp") },
  ];

  const doy = Math.floor(Date.parse(today) / 86400000);
  const wis = WISDOM[doy % WISDOM.length];
  const duaIds = ["sahifa25", "furqan74", "taawidh", "ibrahim40", "sahifa23", "imran38", "inshirah", "falaq", "saffat100"];
  const dua = DUAS.find((d) => d.id === duaIds[doy % duaIds.length])!;

  return (
    <div className="space-y-8">
      <Sky current={age.over ? 26 : age.week} selected={sel} onSelect={setSel} hour={new Date(now).getHours()}>
        {isNow || (age.over && sel === 26) ? (
          <>
            <h1 className="text-3xl font-black sm:text-[2.6rem]">{baby.name}</h1>
            <p className="mt-1 text-xl font-bold text-[#ffd98a]">{fmtAge(baby.birthDate, today)}</p>
            <p className="mt-1 text-[0.95rem] text-white/85">{fmtDate(today, "full")}{age.premature && age.correctedDays >= 0 && fa(`، سن اصلاح‌شده ${Math.floor(age.correctedDays / 7)} هفته`)}</p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-black sm:text-3xl">{fa(`هفتهٔ ${sel}`)}</h1>
            <p className="mt-1 text-xl font-bold text-[#ffd98a]">{w.title}</p>
            <p className="mt-1 text-[0.95rem] text-white/85">{fmtDate(from, "dayMonth")} تا {fmtDate(addDays(from, 6), "dayMonth")}</p>
            <button type="button" onClick={() => setSel(age.week)} className="pointer-events-auto mt-2 min-h-[38px] rounded-full bg-white/15 px-4 text-sm font-medium hover:bg-white/25">برگشت به هفتهٔ جاری</button>
          </>
        )}
      </Sky>

      {age.over && <Callout tone="good" title="شش ماه نخست کامل شد">واکسن شش‌ماهگی، شروع غذای کمکی و قطرهٔ آهن قدم‌های بعدی‌اند. شیر مادر تا دو سالگی ادامه دارد. ثبت‌ها و نمودارها همچنان کار می‌کنند.</Callout>}

      {reminders.length > 0 && (
        <Callout tone={reminders[0].urgency === "overdue" ? "warn" : "info"} title="یادآوری امروز">
          <ul className="divide-y divide-line/60">
            {reminders.map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-2">
                <button type="button" onClick={() => go(r.page)} className="min-w-0 flex-1 text-right">
                  <b>{r.title}</b>
                  <span className="block text-[0.92rem] opacity-90">{r.body}</span>
                </button>
                <span className={cn("shrink-0 rounded-full px-3 py-0.5 text-sm font-bold", r.urgency === "overdue" ? "bg-anar-soft text-anar" : "bg-saffron-soft text-saffron")}>{r.urgency === "overdue" ? "عقب‌افتاده" : "امروز"}</span>
              </li>
            ))}
          </ul>
        </Callout>
      )}

      <InstallCard />

      {/* وضعیت اکنون */}
      <section aria-label="وضعیت اکنون" className="panel grid divide-y divide-line overflow-hidden md:grid-cols-3 md:divide-x md:divide-y-0">
        <Now icon={baby.feeding === "formula" ? <Milk /> : <HandHeart />} tone={baby.feeding === "formula" ? LOG_META.bottle.c : LOG_META.breast.c} title="شیر" value={nursing ? "در حال شیر خوردن" : lastFeed ? ago(lastFeed, now) : "هنوز ثبت نشده"}
          sub={fa(`امروز ${s.feeds} نوبت`) + (s.ml ? fa(`، ${s.ml} سی‌سی شیشه`) : "") + (s.pumpMl ? fa(`، ${s.pumpMl} سی‌سی دوشیده`) : "") + (s.breastMs ? `، ${fmtDur(s.breastMs)}` : "")}>
          {baby.feeding !== "formula" && !nursing && <><Btn size="sm" variant="soft" onClick={() => start("breast", "right")}>شروع راست</Btn><Btn size="sm" variant="soft" onClick={() => start("breast", "left")}>شروع چپ</Btn></>}
          {nursing && <Btn size="sm" onClick={() => finish("breast")}><Square size={13} fill="currentColor" />پایان</Btn>}
          {baby.feeding !== "breast" && <Btn size="sm" variant="soft" onClick={() => openLog("bottle")}>شیشه</Btn>}
        </Now>
        <Now icon={<Moon />} tone={LOG_META.sleep.c} title="خواب" value={sleeping ? `${fmtDur(now - sleeping.startedAt)} است خوابیده` : lastSleep ? `بیدار از ${ago(lastSleep, now)}` : "هنوز ثبت نشده"} sub={`امروز ${fmtDur(s.sleepMs + (sleeping ? now - sleeping.startedAt : 0))}`}>
          {sleeping ? <Btn size="sm" onClick={() => finish("sleep")}>بیدار شد</Btn> : <Btn size="sm" variant="soft" onClick={() => start("sleep")}>خوابید</Btn>}
        </Now>
        <Now icon={<Droplets />} tone={LOG_META.diaper.c} title="پوشک" value={lastDiaper ? ago(lastDiaper, now) : "هنوز ثبت نشده"} sub={fa(`امروز ${s.wet} خیس، ${s.dirty} کثیف`)}>
          <Btn size="sm" variant="soft" onClick={() => addLog({ type: "diaper", at: Date.now(), wet: true })}>خیس</Btn>
          <Btn size="sm" variant="soft" onClick={() => addLog({ type: "diaper", at: Date.now(), wet: true, dirty: true, color: age.days < 3 ? "قیری (مکونیوم)" : "زرد" })}>کثیف</Btn>
        </Now>
      </section>

      {/* دسترسی سریع: پرتکرارترین ثبت‌ها در یک لمس، با هویت ثابتِ هر بخش */}
      <section aria-label="دسترسی سریع" className="-mt-3">
        <h2 className="mb-2 text-lg font-black">دسترسی سریع</h2>
        <div className="grid grid-cols-5 gap-2">
          {quick.map((q) => {
            const meta = LOG_META[q.type];
            const I = meta.I;
            return (
              <button key={q.type} type="button" onClick={q.onClick} aria-pressed={q.active || undefined}
                className={cn("flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-2xl px-1 text-center transition active:scale-95", meta.c, q.active && "anim-pop ring-2 ring-current ring-offset-2 ring-offset-bg")}>
                <I size={24} aria-hidden />
                <span className="text-[0.82rem] font-bold leading-tight">{q.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* میانبر صدقه: درگاه پرداخت دو خیریهٔ شناخته‌شده؛ در برگهٔ تازه باز می‌شوند تا از برنامه بیرون نروید */}
      <section aria-label="صدقه" className="grid grid-cols-2 gap-2">
        <a href="https://sama.emdad.ir/Sama" target="_blank" rel="noopener noreferrer"
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-saffron-soft px-3 text-center font-bold text-saffron transition hover:brightness-95 active:scale-[0.98]">
          <HandHeart size={20} aria-hidden />صدقه کمیته امداد
        </a>
        <a href="https://mahak-charity.org/online-payment/" target="_blank" rel="noopener noreferrer"
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-teal-soft px-3 text-center font-bold text-teal transition hover:brightness-95 active:scale-[0.98]">
          <HeartHandshake size={20} aria-hidden />صدقه خیریه محک
        </a>
      </section>

      {/* راهنمای هفتهٔ انتخاب‌شده */}
      <section aria-live="polite">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-black">{fa(`هفتهٔ ${sel}`)}: {w.title}</h2>
          <button type="button" onClick={() => go("guide", String(sel))} className="inline-flex min-h-[40px] items-center gap-1.5 font-bold text-teal hover:underline">راهنمای همهٔ هفته‌ها<ArrowLeft size={17} /></button>
        </div>
        <Fold title="جزئیات این هفته" sub="نوزاد، مراقبت، بازی و مادر — برای خواندن لمس کنید" open={isNow}>
          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {([["نوزاد", w.baby], ["مراقبت", w.care], ["بازی", w.play], ["مادر", w.mother]] as const).map(([k, v]) => (
              <div key={k} className="border-r-[3px] border-saffron-fill pr-4"><dt className="font-bold text-saffron">{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </Fold>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <section className="panel p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black">کارهای امروز</h2>
            <CollapseBtn open={openTasks} onToggle={() => setOpenTasks(!openTasks)} label="کارهای امروز" />
          </div>
          {openTasks && (
            <div className="mt-1 divide-y divide-line">
              {tasks.map((t) => <CheckRow key={t.id} on={isDaily(t.id)} onToggle={() => toggleDaily(t.id)} title={t.t} sub={t.s} />)}
            </div>
          )}
        </section>
        <section className="panel p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1 text-lg font-black">پیش رو<CollapseBtn open={openUpcoming} onToggle={() => setOpenUpcoming(!openUpcoming)} label="پیش رو" /></h2>
            <Btn size="sm" variant="ghost" onClick={() => go("vaccines", "new")}><Plus size={17} />نوبت پزشک</Btn>
          </div>
          {openUpcoming && <ul className="mt-1 divide-y divide-line">
            {upcoming.length === 0 && <li className="py-4 text-muted">کاری باقی نمانده است.</li>}
            {upcoming.map((u) => {
              const n = diffDays(today, u.d);
              const late = (u.until ?? u.d) < today;
              const open = n <= 0 && !late;
              return (
                <li key={u.id} className="flex items-center gap-3 py-3">
                  <button type="button" onClick={() => go(u.page)} className="min-w-0 flex-1 text-right">
                    <b className="block hover:text-teal">{u.t}</b>
                    <span className="text-[0.9rem] text-muted">{fmtDate(u.d, "short")}</span>
                  </button>
                  <span className={cn("shrink-0 rounded-full px-3 py-0.5 text-sm font-bold", late ? "bg-anar-soft text-anar" : open || n <= 3 ? "bg-saffron-soft text-saffron" : "bg-sunken text-muted")}>{late ? "عقب‌افتاده" : open ? "وقتش است" : relDays(n)}</span>
                  {!u.id.startsWith("appt") && (n <= 0) && <Btn size="sm" variant="line" onClick={() => toggleCheck(u.id)}>انجام شد</Btn>}
                </li>
              );
            })}
          </ul>}
        </section>
      </div>

      {/* دعای روز */}
      <section className="tazhib px-5 py-5 text-center sm:px-10">
        <div className="flex items-center justify-center gap-1">
          <p className="text-sm font-bold text-saffron">دعای امروز: {dua.title}</p>
          <CollapseBtn open={openDua} onToggle={() => setOpenDua(!openDua)} label="دعای امروز" />
        </div>
        {openDua && (
          <>
            <p lang="ar" className="arabic mx-auto mt-2 max-w-3xl">{dua.lines[0].ar}</p>
            <p className="mx-auto mt-2 max-w-2xl text-muted">{dua.lines[0].fa}</p>
            <Btn variant="ghost" size="sm" className="mt-3 text-teal" onClick={() => go("duas", dua.id)}>خواندن کامل<ArrowLeft size={16} /></Btn>
          </>
        )}
      </section>
      <blockquote className="mx-auto max-w-2xl text-center">
        {wis.ar && <p lang="ar" className="font-medium leading-[2.3]">{wis.ar}</p>}
        <p>{wis.fa}</p>
        <cite className="text-sm not-italic text-muted">{wis.src}</cite>
      </blockquote>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-anar-soft px-5 py-4">
        <div><b className="text-anar">نگران چیزی هستید؟</b><p>نشانه را پیدا کنید تا بدانید الان اورژانس لازم است یا نه.</p></div>
        <div className="flex gap-2"><Btn variant="danger" onClick={() => go("danger")}>بررسی علائم خطر</Btn><a href="tel:115" className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border-[1.5px] border-anar px-4 font-bold text-anar"><Phone size={17} />۱۱۵</a></div>
      </section>
    </div>
  );
}

const CollapseBtn = ({ open, onToggle, label }: { open: boolean; onToggle: () => void; label: string }) => (
  <button type="button" onClick={onToggle} aria-expanded={open} aria-label={open ? `جمع کردنِ ${label}` : `باز کردنِ ${label}`}
    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-muted hover:bg-sunken">
    <ChevronDown size={20} className={cn("transition", open && "rotate-180")} />
  </button>
);

function Now({ icon, tone, title, value, sub, children }: { icon: React.ReactNode; tone: string; title: string; value: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 p-5">
      <div className="flex items-start gap-3">
        <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-2xl [&>svg]:h-[22px] [&>svg]:w-[22px]", tone)}>{icon}</span>
        <div className="min-w-0"><span className="text-sm text-muted">{title}</span><b className="block text-[1.05rem] leading-snug">{value}</b><span className="text-sm text-muted">{sub}</span></div>
      </div>
      <div className="mt-auto flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
