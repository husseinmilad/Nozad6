import { useMemo, useState } from "react";
import { CalendarPlus, Check, Plus, Stethoscope, Syringe, Trash2, HeartPulse } from "lucide-react";
import { uid, useApp } from "@/lib/store";
import { addDays, diffDays, fa, fmtDate, relDays, todayISO, type ISO } from "@/lib/jalali";
import { AFTER_VACCINE, VISITS } from "@/data/schedule";
import { WEEKS } from "@/data/weeks";
import { DOMAINS, STAGES, type Domain } from "@/data/milestones";
import { go } from "@/lib/nav";
import { Bar, Btn, Calendar, Callout, CheckRow, DateField, Field, Fold, PageHead, Refs, Sheet, Tabs, TimeField } from "@/components/ui";
import { downloadICS, type CalEvent } from "@/lib/calendar";
import { cn } from "@/utils/cn";

/* ───────── واکسن و پایش ───────── */
export function Vaccines({ param }: { param?: string }) {
  const { state, set, baby, today, isChecked, toggleCheck, toast } = useApp();
  const [form, setForm] = useState(param === "new");
  const [doneFor, setDoneFor] = useState<string | null>(null);
  const [doneDate, setDoneDate] = useState<ISO>(today);
  const [calDay, setCalDay] = useState<ISO>(today);
  const appts = state.appts.filter((a) => a.babyId === baby.id).sort((a, b) => (a.date < b.date ? -1 : 1));
  const marks = useMemo(() => {
    const m: Record<ISO, string> = {};
    for (const v of VISITS) m[v.at(baby.birthDate)] = v.kind === "vaccine" ? "bg-teal" : "bg-saffron-fill";
    for (const a of appts) m[a.date] = "bg-anar";
    return m;
  }, [baby.birthDate, appts]);
  const onDay = [...VISITS.filter((v) => v.at(baby.birthDate) === calDay).map((v) => v.title), ...appts.filter((a) => a.date === calDay).map((a) => a.title + (a.time ? `، ساعت ${fa(a.time)}` : ""))];
  // خلاصهٔ عملیاتیِ بالای صفحه: چندتا انجام شده، چندتا عقب است و نوبت بعدی کیست
  const doneCount = VISITS.filter((v) => isChecked(`visit:${v.id}`)).length;
  const lateVisits = VISITS.filter((v) => !isChecked(`visit:${v.id}`) && (v.until?.(baby.birthDate) ?? v.at(baby.birthDate)) < today);
  const leftVisits = VISITS.filter((v) => !isChecked(`visit:${v.id}`));
  const nextVisit = leftVisits.filter((v) => v.at(baby.birthDate) >= today).sort((a, b) => (a.at(baby.birthDate) < b.at(baby.birthDate) ? -1 : 1))[0] ?? lateVisits[0];

  return (
    <div>
      <PageHead title="واکسن و پایش" lead={`برنامهٔ کشوری ایران، با تاریخ شمسی محاسبه‌شده از تولد ${baby.name}.`}>
        <Btn variant="line" disabled={!VISITS.some((v) => !isChecked(`visit:${v.id}`)) && !appts.some((a) => !a.done)} onClick={() => {
          const events: CalEvent[] = [
            ...VISITS.filter((v) => !isChecked(`visit:${v.id}`)).map((v) => ({
              uid: `visit-${baby.id}-${v.id}`, title: `${v.title} — ${baby.name}`, date: v.at(baby.birthDate),
              description: v.items.map((x) => x.name).join("، ") + (v.until ? `؛ مهلت مطلوب تا ${fmtDate(v.until(baby.birthDate))}` : ""),
            })),
            ...appts.filter((a) => !a.done).map((a) => ({ uid: `appt-${a.id}`, title: a.title, date: a.date, time: a.time, location: a.place })),
          ];
          void downloadICS("gahvareh-calendar.ics", events);
          toast("فایل تقویم ساخته شد؛ در تقویم گوشی واردش کنید");
        }}><CalendarPlus size={18} />تقویم (.ics)</Btn>
        <Btn onClick={() => setForm(true)}><Plus size={18} />نوبت پزشک</Btn>
      </PageHead>
      <section aria-label="خلاصهٔ واکسن و مراقبت" className="panel mb-6 grid grid-cols-2 gap-px overflow-hidden bg-line sm:grid-cols-4">
        {([
          ["انجام‌شده", fa(`${doneCount} از ${VISITS.length}`), "bg-surface"],
          ["عقب‌افتاده", lateVisits.length ? fa(lateVisits.length) : "—", lateVisits.length ? "bg-anar-soft text-anar" : "bg-surface"],
          ["باقی‌مانده", fa(leftVisits.length), "bg-surface"],
          ["نوبت بعدی", nextVisit ? nextVisit.title : "همه انجام شده", nextVisit && (nextVisit.until?.(baby.birthDate) ?? nextVisit.at(baby.birthDate)) < today ? "bg-anar-soft text-anar" : "bg-surface"],
        ] as const).map(([k, v, cls]) => (
          <div key={k} className={`${cls} px-4 py-3`}>
            <span className="block text-sm text-muted">{k}</span>
            <b className="block truncate text-lg">{v}</b>
            {k === "نوبت بعدی" && nextVisit && <span className="block text-sm text-muted">{fmtDate(nextVisit.at(baby.birthDate), "short")}، {relDays(diffDays(today, nextVisit.at(baby.birthDate)))}</span>}
          </div>
        ))}
      </section>
      <div className="grid gap-8 lg:grid-cols-[1.45fr_1fr]">
        <ol className="relative">
          {VISITS.map((v, i) => {
            const d = v.at(baby.birthDate);
            const until = v.until?.(baby.birthDate) ?? d;
            const done = isChecked(`visit:${v.id}`);
            const late = !done && until < today;
            const due = !done && !late && d <= today;
            const I = v.kind === "vaccine" ? Syringe : v.kind === "mother" ? HeartPulse : Stethoscope;
            return (
              <li key={v.id} className="relative flex gap-4 pb-7">
                {i < VISITS.length - 1 && <i aria-hidden className={cn("absolute right-[22px] top-12 h-[calc(100%-3rem)] w-[3px] rounded", done ? "bg-teal" : "bg-line")} />}
                <span className={cn("z-[1] grid h-12 w-12 shrink-0 place-items-center rounded-2xl", done ? "bg-teal text-on-solid" : late ? "bg-anar-soft text-anar" : due ? "bg-saffron-fill text-[#14243d]" : "bg-sunken text-muted")}>{done ? <Check strokeWidth={3} className="anim-pop" /> : <I size={22} />}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-3">
                    <h2 className="text-lg font-black">{v.title}</h2>
                    {!done && <span className={cn("text-sm font-bold", late ? "text-anar" : due ? "text-saffron" : "text-muted")}>{late ? "عقب‌افتاده؛ همین هفته مراجعه کنید" : due ? "وقتش است" : relDays(diffDays(today, d))}</span>}
                  </div>
                  <p className="text-muted">{fmtDate(d, "full")}{until !== d && ` تا ${fmtDate(until, "dayMonth")}`}</p>
                  <ul className="mt-2 space-y-1.5">
                    {v.items.map((x) => <li key={x.name} className="leading-relaxed"><b>{x.name}</b>{x.how && <span className="text-muted"> ({x.how})</span>}: {x.why}</li>)}
                  </ul>
                  {v.note && <p className="mt-2 text-[0.95rem] text-muted">{v.note}</p>}
                  <div className="mt-3">
                    {done
                      ? <span className="inline-flex flex-wrap items-center gap-3"><span className="font-bold text-teal">انجام شد: {fmtDate(done)}</span><button type="button" className="min-h-[38px] text-sm text-muted underline underline-offset-4" onClick={() => toggleCheck(`visit:${v.id}`)}>لغو</button></span>
                      : d <= addDays(today, 3) && <Btn size="sm" variant={late || due ? "solid" : "soft"} onClick={() => { setDoneDate(today); setDoneFor(v.id); }}>ثبت انجام</Btn>}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <div className="space-y-6">
          <section className="panel p-4">
            <Calendar value={calDay} onPick={setCalDay} marks={marks} />
            <p className="border-t border-line pt-3 text-[0.95rem]"><b>{fmtDate(calDay, "short")}: </b>{onDay.length ? onDay.join("؛ ") : "برنامه‌ای نیست"}</p>
          </section>
          {appts.length > 0 && (
            <section className="panel p-4">
              <h2 className="font-black">نوبت‌های پزشک</h2>
              <div className="divide-y divide-line">
                {appts.map((a) => (
                  <CheckRow key={a.id} on={!!a.done} onToggle={() => set((s) => ({ ...s, appts: s.appts.map((x) => (x.id === a.id ? { ...x, done: !x.done } : x)) }))}
                    title={a.title} sub={`${fmtDate(a.date, "short")}${a.time ? `، ساعت ${fa(a.time)}` : ""}${a.place ? `، ${a.place}` : ""}`}
                    right={<button type="button" aria-label={`حذف ${a.title}`} className="grid h-10 w-9 place-items-center rounded-lg text-muted hover:text-anar" onClick={() => { set((s) => ({ ...s, appts: s.appts.filter((x) => x.id !== a.id) })); toast("نوبت حذف شد", () => set((s) => ({ ...s, appts: [...s.appts, a] }))); }}><Trash2 size={17} /></button>} />
                ))}
              </div>
            </section>
          )}
          <Fold title="بعد از واکسن" sub="چه واکنشی طبیعی است و چه زمانی باید مراجعه کرد">
            <p className="font-bold text-leaf">طبیعی است</p>
            <ul className="mb-3 list-disc pr-5 marker:text-leaf">{AFTER_VACCINE.normal.map((x) => <li key={x}>{x}</li>)}</ul>
            <p className="font-bold text-teal">چه کنیم</p>
            <ul className="mb-4 list-disc pr-5 marker:text-teal">{AFTER_VACCINE.care.map((x) => <li key={x}>{x}</li>)}</ul>
            <Callout tone="warn" title="پزشک یا اورژانس"><ul className="list-disc pr-4">{AFTER_VACCINE.doctor.map((x) => <li key={x}>{x}</li>)}</ul></Callout>
            <button type="button" onClick={() => go("tools")} className="mt-3 min-h-[40px] font-bold text-teal hover:underline">محاسبهٔ مقدار استامینوفن</button>
          </Fold>
        </div>
      </div>
      <Refs ids={["moh-vac", "moh"]} />
      {form && <ApptForm onClose={() => setForm(false)} />}
      {doneFor && (
        <Sheet title="چه روزی انجام شد؟" onClose={() => setDoneFor(null)}>
          <DateField value={doneDate} onChange={setDoneDate} min={baby.birthDate} max={todayISO()} />
          <Btn className="mt-4 w-full" onClick={() => { toggleCheck(`visit:${doneFor}`, doneDate); setDoneFor(null); toast("در پرونده ثبت شد"); }}>ثبت انجام</Btn>
        </Sheet>
      )}
    </div>
  );
}

function ApptForm({ onClose }: { onClose: () => void }) {
  const { set, baby, today, toast } = useApp();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("10:00");
  const [place, setPlace] = useState("");
  const [err, setErr] = useState(false);
  return (
    <Sheet title="نوبت پزشک" onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return setErr(true);
        set((s) => ({ ...s, appts: [...s.appts, { id: uid(), babyId: baby.id, title: title.trim(), date, time, place: place.trim() || undefined }] }));
        toast("نوبت ذخیره شد");
        onClose();
      }}>
        <Field label="موضوع"><input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثلاً ویزیت متخصص اطفال" /></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="تاریخ"><DateField value={date} onChange={setDate} min={baby.birthDate} /></Field><Field label="ساعت"><TimeField value={time} onChange={setTime} /></Field></div>
        <Field label="محل (اختیاری)"><input className="field" value={place} onChange={(e) => setPlace(e.target.value)} /></Field>
        {err && <p role="alert" className="font-medium text-anar">موضوع نوبت را بنویسید.</p>}
        <Btn type="submit" className="w-full">ذخیرهٔ نوبت</Btn>
      </form>
    </Sheet>
  );
}

/* ───────── راهنمای ۲۶ هفته ───────── */
const ONCE: { id: string; t: string; s: string; day: number }[] = [
  { id: "file", t: "تشکیل پروندهٔ نوزاد در مرکز بهداشت", s: "همراه مدارک زایشگاه، هم‌زمان با غربالگری پاشنهٔ پا", day: 5 },
  { id: "id", t: "گرفتن شناسنامه", s: "مهلت قانونی اعلام ولادت ۱۵ روز است", day: 15 },
  { id: "ins", t: "بیمهٔ نوزاد", s: "بلافاصله پس از شناسنامه", day: 25 },
  { id: "hear", t: "شنوایی‌سنجی", s: "حداکثر تا پایان یک‌ماهگی", day: 30 },
  { id: "hip", t: "سونوگرافی لگن برای نوزاد بریچ یا با سابقهٔ خانوادگی", s: "حدود شش هفتگی", day: 42 },
  { id: "swad", t: "کنار گذاشتن قنداق", s: "با اولین نشانهٔ غلت زدن", day: 100 },
  { id: "safe", t: "ایمن‌سازی خانه", s: "پیش از غلت و سینه‌خیز", day: 130 },
  { id: "food", t: "یادگیری غذای کمکی و کمک اولیهٔ خفگی", s: "پیش از اولین قاشق", day: 170 },
];
export function Guide({ param }: { param?: string }) {
  const { baby, age, isChecked, toggleCheck } = useApp();
  const n = Math.min(26, Math.max(1, Number(param) || age.week));
  const w = WEEKS[n - 1];
  const from = addDays(baby.birthDate, (n - 1) * 7);
  const visits = VISITS.filter((v) => v.week === n);
  return (
    <div>
      <PageHead title="راهنمای ۲۶ هفته" lead="هر هفته چه می‌گذرد، چه کاری لازم است و چه بازی‌ای به کار می‌آید." />
      <div className="mb-6 grid grid-cols-7 gap-1.5 sm:grid-cols-[repeat(13,minmax(0,1fr))]">
        {WEEKS.map((x, i) => (
          <button key={i} type="button" aria-label={fa(`هفتهٔ ${i + 1}: ${x.title}`)} aria-current={i + 1 === n} onClick={() => go("guide", String(i + 1))}
            className={cn("grid h-11 place-items-center rounded-xl font-bold", i + 1 === n ? "bg-ink text-bg" : i + 1 < age.week || age.over ? "bg-saffron-soft text-saffron" : i + 1 === age.week ? "ring-2 ring-inset ring-saffron-fill" : "bg-sunken text-muted")}>{fa(i + 1)}</button>
        ))}
      </div>
      <article className="panel p-5 sm:p-8">
        <p className="text-muted">{fa(`هفتهٔ ${n}`)}، {fmtDate(from, "long")} تا {fmtDate(addDays(from, 6), "long")}</p>
        <h2 className="text-2xl font-black">{w.title}</h2>
        <div className="mt-5 space-y-5">
          {([["نوزاد شما", w.baby], ["مراقبت این هفته", w.care], ["بازی و ارتباط", w.play], ["برای مادر", w.mother]] as const).map(([k, v]) => (
            <section key={k} className="grid gap-1 border-t border-line pt-4 sm:grid-cols-[150px_1fr]"><h3 className="font-bold text-teal">{k}</h3><p className="max-w-prose">{v}</p></section>
          ))}
        </div>
        {visits.length > 0 && <div className="mt-6"><Callout title="قرار این هفته">{visits.map((v) => `${v.title}، از ${fmtDate(v.at(baby.birthDate), "short")}`).join("؛ ")}</Callout></div>}
        <div className="mt-6 flex justify-between">
          <Btn variant="line" size="sm" disabled={n === 1} onClick={() => go("guide", String(n - 1))}>هفتهٔ قبل</Btn>
          <Btn variant="line" size="sm" disabled={n === 26} onClick={() => go("guide", String(n + 1))}>هفتهٔ بعد</Btn>
        </div>
      </article>
      <section className="mt-8">
        <h2 className="text-lg font-black">کارهای یک‌بارهٔ این شش ماه</h2>
        <div className="divide-y divide-line">
          {ONCE.map((o) => <CheckRow key={o.id} on={!!isChecked(`once:${o.id}`)} onToggle={() => toggleCheck(`once:${o.id}`)} title={o.t} sub={`${o.s}؛ تا ${fmtDate(addDays(baby.birthDate, o.day))}`} />)}
        </div>
      </section>
      <Refs ids={["moh", "aap-care", "cdc-ms"]} />
    </div>
  );
}

/* ───────── تکامل و بازی ───────── */
export function Milestones() {
  const { baby, age, isChecked, toggleCheck } = useApp();
  const m = Math.max(0, age.correctedDays) / 30.4375;
  const [id, setId] = useState((STAGES.find((s) => m >= s.from && m < s.to) ?? STAGES[m < 1 ? 0 : 3]).id);
  const st = STAGES.find((s) => s.id === id)!;
  const done = st.items.filter((i) => isChecked(`ms:${i.id}`)).length;
  const doms = (Object.keys(DOMAINS) as Domain[]).filter((d) => st.items.some((i) => i.d === d));
  return (
    <div>
      <PageHead title="تکامل و بازی" lead={age.premature ? `با سن اصلاح‌شدهٔ ${baby.name} بسنجید، نه سن تقویمی.` : "هر مورد کاری است که حدود سه‌چهارم کودکان تا آن سن انجام می‌دهند؛ دیرتر رسیدن یک مورد به‌تنهایی بیماری نیست."} />
      <Tabs label="مرحله" value={id} onChange={setId} items={STAGES.map((s) => ({ id: s.id, t: s.title }))} />
      <div className="mt-5 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <section className="panel p-5">
          <p>{st.intro}</p>
          <div className="my-3 flex items-center gap-3"><div className="flex-1"><Bar value={(done / st.items.length) * 100} label="پیشرفت" /></div><b className="text-sm">{fa(`${done} از ${st.items.length}`)}</b></div>
          {doms.map((d) => (
            <div key={d} className="mt-4"><h3 className="font-bold text-teal">{DOMAINS[d]}</h3>
              <div className="divide-y divide-line">
                {st.items.filter((i) => i.d === d).map((i) => { const c = isChecked(`ms:${i.id}`); return <CheckRow key={i.id} keep on={!!c} onToggle={() => toggleCheck(`ms:${i.id}`)} title={i.t} sub={c ? `دیده شد: ${fmtDate(c)}` : undefined} />; })}
              </div>
            </div>
          ))}
        </section>
        <div className="space-y-6">
          <Callout tone="warn" title="با پزشک در میان بگذارید"><ul className="list-disc pr-4">{st.flags.map((f) => <li key={f}>{f}</li>)}</ul></Callout>
          <section><h2 className="mb-2 text-lg font-black">بازی‌های این مرحله</h2>
            <dl className="space-y-4">{st.play.map((p) => <div key={p.t} className="border-r-[3px] border-saffron-fill pr-4"><dt className="font-bold">{p.t}</dt><dd>{p.d}</dd></div>)}</dl></section>
          <Callout>صفحهٔ نمایش (تلویزیون و گوشی) در این سن هیچ سودی ندارد و جای گفت‌وگو را می‌گیرد؛ تماس تصویری با خانواده استثناست.</Callout>
        </div>
      </div>
      <Refs ids={["cdc-ms", "aap-care", "moh"]} />
    </div>
  );
}
