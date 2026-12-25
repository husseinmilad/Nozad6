import { useState } from "react";
import { AlarmClock, Check, Pencil, Plus, Trash2 } from "lucide-react";
import { uid, useApp, type CustomReminder, type ReminderKind, type ReminderRepeat } from "@/lib/store";
import { addDays, diffDays, fa, fmtDate, type ISO } from "@/lib/jalali";
import { dueReminders, occurrencesBetween } from "@/lib/reminders";
import { go } from "@/lib/nav";
import { Btn, Callout, Choice, DateField, Empty, Field, PageHead, Sheet, TimeField } from "@/components/ui";
import { cn } from "@/utils/cn";

export const REPEAT_LABEL: Record<ReminderRepeat, string> = { none: "یک‌بار", daily: "هر روز", weekly: "هر هفته", monthly: "هر ماه" };
export const KIND_LABEL: Record<ReminderKind, string> = { med: "دارو", drop: "قطره", vaccine: "واکسن", appt: "نوبت پزشک", care: "مراقبت" };

export function Reminders() {
  const { state, set, baby, today, toast } = useApp();
  const [form, setForm] = useState<Partial<CustomReminder> | "new" | null>(null);
  const mine = state.customReminders.filter((r) => r.babyId === baby.id);
  const due = dueReminders({ baby, today, now: new Date(), checks: state.checks, daily: state.daily, appts: state.appts, epds: state.epds, custom: state.customReminders, reminderHour: state.settings.reminderHour });
  const until = addDays(today, 14);
  const upcoming = mine
    .flatMap((r) => occurrencesBetween(r, today, until).map((d) => ({ r, d })))
    .sort((a, b) => (a.d < b.d ? -1 : 1));
  const toggleDone = (r: CustomReminder, d: ISO) =>
    set((s) => ({ ...s, customReminders: s.customReminders.map((x) => x.id === r.id ? { ...x, doneDates: x.doneDates.includes(d) ? x.doneDates.filter((v) => v !== d) : [...x.doneDates, d] } : x) }));
  const remove = (r: CustomReminder) => {
    set((s) => ({ ...s, customReminders: s.customReminders.filter((x) => x.id !== r.id) }));
    toast("یادآور حذف شد", () => set((s) => ({ ...s, customReminders: [...s.customReminders, r] })));
  };

  return (
    <div className="max-w-3xl">
      <PageHead title="یادآور هوشمند" lead={`دارو، قطره، واکسن، نوبت پزشک و کارهای مراقبتی — با ساعت و تکرارِ دلخواه. یادآوری‌های خودکارِ واکسن و قطره هم این‌جا کنار هم دیده می‌شوند.`}>
        <Btn onClick={() => setForm("new")}><Plus size={18} />یادآور تازه</Btn>
      </PageHead>

      <Callout title="ساعت یادآوری روزانه">
        <p>ساعتِ روزانه از تنظیمات ← یادآوری‌ها تنظیم می‌شود (هم‌اکنون {fa(state.settings.reminderHour ?? "09:00")}).
          هر یادآور می‌تواند ساعتِ خودش را هم داشته باشد. اعلانِ گوشی وقتی می‌آید که برنامه باز یا نصب‌شده باشد؛ بنر خانه و تقویم همیشه در دسترس‌اند.</p>
      </Callout>

      {due.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-lg font-black">امروز و عقب‌افتاده ({fa(due.length)})</h2>
          <ul className="panel divide-y divide-line px-4">
            {due.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => go(r.page)} className="flex w-full items-center gap-3 py-3 text-right">
                  <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", r.urgency === "overdue" ? "bg-anar-soft text-anar" : "bg-saffron-soft text-saffron")}><AlarmClock size={19} /></span>
                  <span className="min-w-0 flex-1"><b>{r.title}</b><span className="block text-[0.92rem] text-muted">{r.body}</span></span>
                  <span className={cn("shrink-0 rounded-full px-3 py-0.5 text-sm font-bold", r.urgency === "overdue" ? "bg-anar-soft text-anar" : "bg-saffron-soft text-saffron")}>{r.urgency === "overdue" ? "عقب‌افتاده" : "امروز"}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-2 text-lg font-black">دو هفتهٔ پیش رو</h2>
        {upcoming.length === 0 ? (
          <Empty title="یادآوری در دو هفتهٔ پیش نیست">یک یادآور با ساعت و تکرار بسازید؛ مثلاً «قطرهٔ آهن، هر روز ساعت ۸» یا «ویزیت متخصص، یک‌بار».</Empty>
        ) : (
          <ul className="panel divide-y divide-line px-4">
            {upcoming.map(({ r, d }) => {
              const done = r.doneDates.includes(d);
              return (
                <li key={`${r.id}-${d}`} className="flex items-center gap-3 py-2.5">
                  <button type="button" role="checkbox" aria-checked={done} aria-label={`انجام نوبت ${r.title} در ${fmtDate(d)}`} onClick={() => toggleDone(r, d)}
                    className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 transition", done ? "border-teal bg-teal text-on-solid" : "border-line hover:border-teal")}>
                    {done && <Check size={17} strokeWidth={3} className="anim-pop" />}
                  </button>
                  <span className="min-w-0 flex-1">
                    <b className={cn(done && "text-muted line-through")}>{r.title}</b>
                    <span className="block text-[0.92rem] text-muted">{KIND_LABEL[r.kind]} · {REPEAT_LABEL[r.repeat]}{r.time ? ` · ساعت ${fa(r.time.replace(":", " و "))}` : ""} · {fmtDate(d, "long")}{d === today ? " (امروز)" : ""}</span>
                    {r.note && <span className="block text-[0.9rem] text-muted">{r.note}</span>}
                  </span>
                  <Btn size="icon" variant="ghost" aria-label={`ویرایش ${r.title}`} onClick={() => setForm(r)}><Pencil size={17} /></Btn>
                  <Btn size="icon" variant="ghost" className="text-anar" aria-label={`حذف ${r.title}`} onClick={() => remove(r)}><Trash2 size={17} /></Btn>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {mine.length > 0 && (
        <p className="mt-4 text-sm text-muted">{fa(mine.length)} یادآور فعال برای {baby.name} ساخته شده است. برای تغییر ساعت یا تکرار، روی مداد بزنید.</p>
      )}
      {form && <ReminderForm init={form === "new" ? {} : form} onClose={() => setForm(null)} />}
    </div>
  );
}

function ReminderForm({ init, onClose }: { init: Partial<CustomReminder>; onClose: () => void }) {
  const { set, baby, today, toast } = useApp();
  const [title, setTitle] = useState(init.title ?? "");
  const [kind, setKind] = useState<ReminderKind>(init.kind ?? "med");
  const [date, setDate] = useState<ISO>(init.date ?? today);
  const [hasTime, setHasTime] = useState(!!init.time);
  const [time, setTime] = useState(init.time ?? "09:00");
  const [repeat, setRepeat] = useState<ReminderRepeat>(init.repeat ?? "daily");
  const [hasEnd, setHasEnd] = useState(!!init.endDate);
  const [endDate, setEndDate] = useState<ISO>(init.endDate ?? addDays(today, 30));
  const [note, setNote] = useState(init.note ?? "");
  const [err, setErr] = useState("");

  const save = () => {
    if (!title.trim()) return setErr("عنوان یادآور را بنویسید؛ مثلاً «قطرهٔ آهن».");
    if (hasEnd && endDate < date) return setErr("تاریخ پایان قبل از تاریخ شروع است.");
    if (diffDays(baby.birthDate, date) < 0) return setErr("تاریخ شروع نمی‌تواند قبل از تولد باشد.");
    const r: CustomReminder = {
      id: init.id ?? uid(), babyId: baby.id, title: title.trim(), kind, date,
      time: hasTime ? time : undefined, repeat, endDate: hasEnd && repeat !== "none" ? endDate : undefined,
      note: note.trim() || undefined, doneDates: init.doneDates ?? [],
    };
    set((s) => ({ ...s, customReminders: [...s.customReminders.filter((x) => x.id !== r.id), r] }));
    toast("یادآور ذخیره شد");
    onClose();
  };

  return (
    <Sheet title={init.id ? "ویرایش یادآور" : "یادآور تازه"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="عنوان"><input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثلاً قطرهٔ آهن، استامینوفن، ویزیت متخصص…" /></Field>
        <div>
          <span className="mb-1 block text-sm font-medium">نوع</span>
          <Choice label="نوع یادآور" value={kind} onChange={setKind} items={(Object.keys(KIND_LABEL) as ReminderKind[]).map((k) => ({ id: k, t: KIND_LABEL[k] }))} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="تاریخ شروع"><DateField value={date} onChange={setDate} min={baby.birthDate} /></Field>
          <Field label="تکرار">
            <select className="field" value={repeat} onChange={(e) => setRepeat(e.target.value as ReminderRepeat)}>
              {(Object.keys(REPEAT_LABEL) as ReminderRepeat[]).map((k) => <option key={k} value={k}>{REPEAT_LABEL[k]}</option>)}
            </select>
          </Field>
        </div>
        <div>
          <span className="mb-1 block text-sm font-medium">ساعت یادآوری</span>
          <Choice label="ساعت مشخص" value={hasTime ? "yes" : "no"} onChange={(v) => setHasTime(v === "yes")} items={[{ id: "yes", t: "ساعت مشخص" }, { id: "no", t: "ساعت روزانهٔ تنظیمات" }]} />
        </div>
        {hasTime && <Field label="ساعت"><TimeField value={time} onChange={setTime} /></Field>}
        {repeat !== "none" && (
          <div>
            <span className="mb-1 block text-sm font-medium">پایان تکرار</span>
            <Choice label="پایان تکرار" value={hasEnd ? "yes" : "no"} onChange={(v) => setHasEnd(v === "yes")} items={[{ id: "yes", t: "تاریخ پایان دارد" }, { id: "no", t: "بدون پایان" }]} />
            {hasEnd && <div className="mt-3"><Field label="تاریخ پایان"><DateField value={endDate} onChange={setEndDate} min={date} /></Field></div>}
          </div>
        )}
        <Field label="یادداشت (اختیاری)"><input className="field" value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثلاً بین دو وعدهٔ شیر، با غذا…" /></Field>
        {err && <p role="alert" className="font-medium text-anar">{err}</p>}
        <Btn type="submit" className="w-full">{init.id ? "ذخیرهٔ تغییرها" : "ساختن یادآور"}</Btn>
      </form>
    </Sheet>
  );
}
