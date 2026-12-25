import { useState } from "react";
import { BedDouble, CircleAlert, ClipboardCheck, Droplet, FlaskConical, Pencil, Pill, Plus, StickyNote, Sun, Trash2 } from "lucide-react";
import { uid, useApp, type MedicalKind, type MedicalRecord, type MedicalResult } from "@/lib/store";
import { fmtDate, todayISO } from "@/lib/jalali";
import { Btn, Callout, Choice, DateField, Empty, Field, PageHead, Sheet } from "@/components/ui";
import { cn } from "@/utils/cn";

export const MEDICAL_KIND_LABEL: Record<MedicalKind, string> = {
  lab: "آزمایش", screening: "غربالگری", blood: "گروه خونی", jaundice: "زردی",
  allergy: "حساسیت", prescription: "نسخه", hospital: "سوابق بستری", note: "یادداشت پزشکی",
};
const KIND_ICON: Record<MedicalKind, typeof FlaskConical> = {
  lab: FlaskConical, screening: ClipboardCheck, blood: Droplet, jaundice: Sun,
  allergy: CircleAlert, prescription: Pill, hospital: BedDouble, note: StickyNote,
};
const RESULT_LABEL: Record<MedicalResult, string> = { normal: "طبیعی", abnormal: "نیازمند پیگیری", pending: "در انتظار نتیجه" };
const RESULT_CLS: Record<MedicalResult, string> = { normal: "bg-leaf-soft text-leaf", abnormal: "bg-anar-soft text-anar", pending: "bg-saffron-soft text-saffron" };
const ORDER: MedicalKind[] = ["blood", "allergy", "jaundice", "screening", "lab", "prescription", "hospital", "note"];

export function Medical() {
  const { state, set, baby, toast } = useApp();
  const [form, setForm] = useState<Partial<MedicalRecord> | "new" | null>(null);
  const mine = state.medical.filter((m) => m.babyId === baby.id).sort((a, b) => (a.date < b.date ? 1 : -1));
  const latest = (k: MedicalKind) => mine.find((m) => m.kind === k);
  const blood = latest("blood");
  const jaundice = latest("jaundice");
  const allergies = mine.filter((m) => m.kind === "allergy");

  const remove = (m: MedicalRecord) => {
    set((s) => ({ ...s, medical: s.medical.filter((x) => x.id !== m.id) }));
    toast("رکورد حذف شد", () => set((s) => ({ ...s, medical: [...s.medical, m] })));
  };

  return (
    <div className="max-w-3xl">
      <PageHead title="پروندهٔ پزشکی" lead={`آزمایش‌ها، غربالگری، گروه خونی، زردی، حساسیت‌ها، نسخه‌ها و سوابق بستریِ ${baby.name} — همه در یک جا، برای روز ویزیت.`}>
        <Btn onClick={() => setForm("new")}><Plus size={18} />ثبت تازه</Btn>
      </PageHead>

      <div className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
        <div className="bg-surface px-4 py-3"><span className="block text-sm text-muted">گروه خونی</span><b className="text-lg">{blood ? (blood.value ?? blood.title) : "ثبت نشده"}</b>{blood && <span className="block text-[0.82rem] text-muted">{fmtDate(blood.date, "short")}</span>}</div>
        <div className="bg-surface px-4 py-3"><span className="block text-sm text-muted">آخرین زردی</span><b className="text-lg">{jaundice ? `${jaundice.value ?? "—"} ${jaundice.unit ?? ""}`.trim() : "ثبت نشده"}</b>{jaundice && <span className="block text-[0.82rem] text-muted">{fmtDate(jaundice.date, "short")}</span>}</div>
        <div className="bg-surface px-4 py-3"><span className="block text-sm text-muted">حساسیت‌ها</span><b className="text-lg">{allergies.length ? `${allergies.length} مورد` : "ندارد / ثبت نشده"}</b></div>
        <div className="bg-surface px-4 py-3"><span className="block text-sm text-muted">مجموع رکوردها</span><b className="text-lg">{mine.length}</b></div>
      </div>

      <div className="mb-6"><Callout title="این پرونده فقط ثبتِ خودتان است">عدد و نتیجه را همان‌طور که روی برگه آمده وارد کنید؛ تفسیرِ «طبیعی است یا نه» با پزشک و مرکز بهداشت است. این بخش جای برگه‌های آزمایش نیست؛ عکسِ برگه‌ها را در دفتر خاطرات هم می‌توانید نگه دارید.</Callout></div>

      {mine.length === 0 ? (
        <Empty title="هنوز رکورد پزشکی‌ای ثبت نشده است">گروه خونی، نتیجهٔ غربالگری پاشنهٔ پا، عددِ زردی یا هر نسخه‌ای را این‌جا وارد کنید تا روز ویزیت لازم نباشد دنبال برگه‌ها بگردید.</Empty>
      ) : ORDER.map((k) => {
        const rows = mine.filter((m) => m.kind === k);
        if (!rows.length) return null;
        const I = KIND_ICON[k];
        return (
          <section key={k} className="mb-7">
            <h2 className="mb-2 flex items-center gap-2 text-lg font-black"><span className="grid h-9 w-9 place-items-center rounded-xl bg-teal-soft text-teal"><I size={18} /></span>{MEDICAL_KIND_LABEL[k]}</h2>
            <ul className="panel divide-y divide-line px-4">
              {rows.map((m) => (
                <li key={m.id} className="flex items-start gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <b>{m.title}</b>
                    {m.result && <span className={cn("ms-2 rounded-full px-2.5 py-0.5 text-sm font-bold", RESULT_CLS[m.result])}>{RESULT_LABEL[m.result]}</span>}
                    <span className="block text-[0.92rem] text-muted">
                      {fmtDate(m.date, "long")}{m.value ? ` · ${m.value}${m.unit ? ` ${m.unit}` : ""}` : ""}{m.place ? ` · ${m.place}` : ""}
                    </span>
                    {m.detail && <p className="mt-1 whitespace-pre-line text-[0.95rem]">{m.detail}</p>}
                  </div>
                  <Btn size="icon" variant="ghost" aria-label={`ویرایش ${m.title}`} onClick={() => setForm(m)}><Pencil size={17} /></Btn>
                  <Btn size="icon" variant="ghost" className="text-anar" aria-label={`حذف ${m.title}`} onClick={() => remove(m)}><Trash2 size={17} /></Btn>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {form && <MedicalForm init={form === "new" ? {} : form} onClose={() => setForm(null)} />}
    </div>
  );
}

function MedicalForm({ init, onClose }: { init: Partial<MedicalRecord>; onClose: () => void }) {
  const { set, baby, toast } = useApp();
  const [kind, setKind] = useState<MedicalKind>(init.kind ?? "lab");
  const [title, setTitle] = useState(init.title ?? "");
  const [date, setDate] = useState(init.date ?? todayISO());
  const [value, setValue] = useState(init.value ?? "");
  const [unit, setUnit] = useState(init.unit ?? "");
  const [result, setResult] = useState<MedicalResult | "">((init.result as MedicalResult) ?? "");
  const [place, setPlace] = useState(init.place ?? "");
  const [detail, setDetail] = useState(init.detail ?? "");
  const [err, setErr] = useState("");

  const save = () => {
    if (!title.trim()) return setErr("عنوان را بنویسید؛ مثلاً «غربالگری پاشنهٔ پا» یا «بیلی‌روبین».");
    const rec: MedicalRecord = {
      id: init.id ?? uid(), babyId: baby.id, kind, date, title: title.trim(),
      value: value.trim() || undefined, unit: unit.trim() || undefined,
      result: result || undefined, place: place.trim() || undefined, detail: detail.trim() || undefined,
    };
    set((s) => ({ ...s, medical: [...s.medical.filter((x) => x.id !== rec.id), rec] }));
    toast("در پرونده ثبت شد");
    onClose();
  };

  return (
    <Sheet title={init.id ? "ویرایش رکورد پزشکی" : "ثبت پزشکی تازه"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div>
          <span className="mb-1 block text-sm font-medium">نوع رکورد</span>
          <Choice label="نوع رکورد" value={kind} onChange={setKind} items={(Object.keys(MEDICAL_KIND_LABEL) as MedicalKind[]).map((k) => ({ id: k, t: MEDICAL_KIND_LABEL[k] }))} />
        </div>
        <Field label="عنوان"><input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === "blood" ? "مثلاً A مثبت" : kind === "jaundice" ? "مثلاً بیلی‌روبین ساعت ۷۲" : "عنوانِ روی برگه"} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="تاریخ"><DateField value={date} onChange={setDate} min={baby.birthDate} max={todayISO()} /></Field>
          <Field label="محل (اختیاری)"><input className="field" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="مرکز بهداشت، بیمارستان…" /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="مقدار / نتیجه (اختیاری)"><input className="field" value={value} onChange={(e) => setValue(e.target.value)} placeholder={kind === "jaundice" ? "مثلاً ۱۲٫۴" : kind === "blood" ? "مثلاً O مثبت" : ""} /></Field>
          <Field label="واحد (اختیاری)"><input className="field" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder={kind === "jaundice" ? "mg/dL" : ""} /></Field>
        </div>
        <div>
          <span className="mb-1 block text-sm font-medium">نتیجه (همان‌طور که گزارش شده)</span>
          <Choice label="نتیجه" value={result || "none"} onChange={(v) => setResult(v === "none" ? "" : v as MedicalResult)} items={[{ id: "none", t: "ثبت نشده" }, { id: "normal", t: "طبیعی" }, { id: "abnormal", t: "نیازمند پیگیری" }, { id: "pending", t: "در انتظار نتیجه" }]} />
        </div>
        <Field label="توضیح"><textarea rows={3} className="field" value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="هرچه روی برگه یا نسخه نوشته شده؛ دارو و مقدارِ نسخه هم این‌جا…" /></Field>
        {err && <p role="alert" className="font-medium text-anar">{err}</p>}
        <Btn type="submit" className="w-full">{init.id ? "ذخیرهٔ تغییرها" : "ثبت در پرونده"}</Btn>
      </form>
    </Sheet>
  );
}
