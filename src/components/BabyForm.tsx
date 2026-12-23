import { useState } from "react";
import { uid, useApp, type Baby } from "@/lib/store";
import { addJMonths, fa, todayISO } from "@/lib/jalali";
import type { Sex } from "@/lib/who";
import { Btn, Callout, Choice, DateField, Field, NumInput, TimeField } from "./ui";

export function BabyForm({ edit, onDone }: { edit?: Baby; onDone: () => void }) {
  const { set, toast } = useApp();
  const [name, setName] = useState(edit?.name ?? "");
  const [sex, setSex] = useState<Sex | undefined>(edit?.sex);
  const [birthDate, setBirth] = useState(edit?.birthDate ?? todayISO());
  const [birthTime, setTime] = useState(edit?.birthTime ?? "08:00");
  const [weeks, setWeeks] = useState<number | undefined>(edit?.gestWeeks ?? 39);
  const [weight, setWeight] = useState(edit?.birthWeight);
  const [length, setLength] = useState(edit?.birthLength);
  const [head, setHead] = useState(edit?.birthHead);
  const [father, setFather] = useState(edit?.father ?? "");
  const [mother, setMother] = useState(edit?.mother ?? "");
  const [feeding, setFeeding] = useState<Baby["feeding"]>(edit?.feeding ?? "breast");
  const [err, setErr] = useState("");

  const save = () => {
    if (!name.trim()) return setErr("نام نوزاد را بنویسید. اگر هنوز نام ندارد «نی‌نی» بنویسید و بعد عوضش کنید.");
    if (!sex) return setErr("جنسیت را انتخاب کنید؛ نمودار رشد به آن نیاز دارد.");
    if (!weeks || weeks < 22 || weeks > 43) return setErr("هفتهٔ بارداری هنگام تولد باید بین ۲۲ تا ۴۳ باشد.");
    if (weight !== undefined && (weight < 400 || weight > 7000)) return setErr("وزن تولد را به گرم وارد کنید؛ مثلاً ۳۲۰۰.");
    if (length !== undefined && (length < 25 || length > 65)) return setErr("قد تولد باید بین ۲۵ تا ۶۵ سانتی‌متر باشد.");
    if (head !== undefined && (head < 20 || head > 45)) return setErr("دور سر تولد باید بین ۲۰ تا ۴۵ سانتی‌متر باشد.");
    const id = edit?.id ?? uid();
    const b: Baby = { id, name: name.trim(), sex, birthDate, birthTime, gestWeeks: weeks, birthWeight: weight, birthLength: length, birthHead: head, father: father.trim() || undefined, mother: mother.trim() || undefined, feeding };
    set((s) => {
      const growth = s.growth.filter((g) => g.id !== `birth-${id}`);
      if (weight || length || head) growth.push({ id: `birth-${id}`, babyId: id, date: birthDate, weight: weight ? weight / 1000 : undefined, length, head });
      return { ...s, babies: edit ? s.babies.map((x) => (x.id === id ? b : x)) : [...s.babies, b], activeId: id, growth };
    });
    if (edit) toast("مشخصات ذخیره شد");
    onDone();
  };

  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Field label="نام نوزاد"><input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً زهرا" autoComplete="off" /></Field>
      <Choice label="جنسیت" value={sex} onChange={setSex} items={[{ id: "girl", t: "دختر" }, { id: "boy", t: "پسر" }]} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="تاریخ تولد (شمسی)"><DateField label="تاریخ تولد" value={birthDate} onChange={setBirth} max={todayISO()} min={addJMonths(todayISO(), -12)} /></Field>
        <Field label="ساعت تولد"><TimeField value={birthTime} onChange={setTime} /></Field>
      </div>
      <Field label="هفتهٔ بارداری هنگام تولد" hint="برای نوزاد نارس (زیر ۳۷ هفته) سن اصلاح‌شده حساب می‌شود."><NumInput value={weeks} onChange={setWeeks} unit="هفته" /></Field>
      <fieldset>
        <legend className="mb-2 text-sm text-muted">اندازه‌های تولد از کارت زایشگاه (اختیاری)</legend>
        <div className="grid grid-cols-3 gap-3">
          <Field label="وزن (گرم)"><NumInput value={weight} onChange={setWeight} placeholder="3200" /></Field>
          <Field label="قد (سانت)"><NumInput value={length} onChange={setLength} placeholder="50" /></Field>
          <Field label="دور سر (سانت)"><NumInput value={head} onChange={setHead} placeholder="34" /></Field>
        </div>
      </fieldset>
      <div>
        <span className="mb-1 block text-sm font-medium">تغذیه</span>
        <Choice label="تغذیه" value={feeding} onChange={setFeeding} items={[{ id: "breast", t: "شیر مادر" }, { id: "mixed", t: "ترکیبی" }, { id: "formula", t: "شیرخشک" }]} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="نام پدر (اختیاری)"><input className="field" value={father} onChange={(e) => setFather(e.target.value)} /></Field>
        <Field label="نام مادر (اختیاری)"><input className="field" value={mother} onChange={(e) => setMother(e.target.value)} /></Field>
      </div>
      {weeks !== undefined && weeks >= 22 && weeks < 37 && <Callout>نوزاد {fa(40 - weeks)} هفته زود به دنیا آمده است. تکامل با سن اصلاح‌شده و واکسن با سن تقویمی سنجیده می‌شود.</Callout>}
      {err && <p role="alert" className="font-medium text-anar">{err}</p>}
      <Btn type="submit" className="w-full">{edit ? "ذخیره" : "ورود به گهواره"}</Btn>
    </form>
  );
}
