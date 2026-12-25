import { useEffect, useRef, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { uid, useApp, type Baby, type Growth as G } from "@/lib/store";
import { diffDays, fa, faNum, fmtAge, fmtDate, todayISO } from "@/lib/jalali";
import { CURVES, DAYS_PER_MONTH, METRICS, percentile, pointStats, valueAtZ, zScore, type Metric } from "@/lib/who";
import { Btn, Callout, DateField, Empty, Field, NumInput, PageHead, Refs, Sheet, Tabs } from "@/components/ui";

/** سن به ماه؛ برای نوزاد نارس، سن اصلاح‌شده */
export const ageMonths = (b: Baby, date: string) => (diffDays(b.birthDate, date) - (b.gestWeeks < 37 ? (40 - b.gestWeeks) * 7 : 0)) / DAYS_PER_MONTH;

export function GrowthChart({ metric, baby, rows, height = 420, interactive = true }: { metric: Metric; baby: Baby; rows: G[]; height?: number; interactive?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(680);
  const [selId, setSelId] = useState<string | undefined>(undefined);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setW(Math.max(280, e.contentRect.width)));
    if (box.current) o.observe(box.current);
    return () => o.disconnect();
  }, []);
  const m = METRICS[metric];
  const pts = rows.filter((r) => r[metric] !== undefined).map((r) => ({ x: ageMonths(baby, r.date), v: r[metric]!, r })).filter((p) => p.x >= 0 && p.x <= 6.6);
  const lo = Math.min(m.min, ...pts.map((p) => Math.floor(p.v - 0.5)));
  const hi = Math.max(m.max, ...pts.map((p) => Math.ceil(p.v + 0.5)));
  const L = 40, R = 34, T = 14, B = 42;
  const X = (x: number) => L + (x / 6.6) * (W - L - R);
  const Y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (height - T - B);
  const line = (z: number) => Array.from({ length: 53 }, (_, i) => { const x = (i / 52) * 6; return `${i ? "L" : "M"}${X(x).toFixed(1)} ${Y(valueAtZ(metric, baby.sex, x, z)).toFixed(1)}`; }).join(" ");
  const area = `${line(-1.881)} ${line(1.881).replace(/^M/, "L").split(/(?=L)/).reverse().join(" ")} Z`;
  const ticks: number[] = [];
  for (let v = Math.ceil(lo / m.step) * m.step; v <= hi; v += m.step) ticks.push(v);
  // نقطهٔ انتخاب‌شده: پیش‌فرض آخرین اندازه؛ با لمس/کلیک یا صفحه‌کلید عوض می‌شود
  const selected = interactive ? (pts.find((p) => p.r.id === selId) ?? pts[pts.length - 1]) : undefined;
  const selStats = selected ? pointStats(metric, baby.sex, selected.x, selected.v) : undefined;
  const select = (id: string) => setSelId(id);
  return (
    <>
    <div ref={box} dir="ltr">
      <svg width={W} height={height} role="img" aria-label={`نمودار ${m.title} نسبت به سن با صدک‌های سازمان جهانی بهداشت`} className="block">
        {ticks.map((v) => <g key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="var(--line)" /><text x={L - 8} y={Y(v) + 4} textAnchor="end" fontSize="12.5" fill="var(--muted)">{fa(v)}</text></g>)}
        {[0, 1, 2, 3, 4, 5, 6].map((x) => <g key={x}><line x1={X(x)} x2={X(x)} y1={T} y2={height - B} stroke="var(--line)" strokeDasharray="2 5" /><text x={X(x)} y={height - B + 18} textAnchor="middle" fontSize="12.5" fill="var(--muted)">{fa(x)}</text></g>)}
        <text x={(W + L - R) / 2} y={height - 6} textAnchor="middle" fontSize="12.5" fill="var(--muted)" direction="rtl">{baby.gestWeeks < 37 ? "سن اصلاح‌شده (ماه)" : "سن (ماه)"}</text>
        <path d={area} fill="var(--teal-soft)" opacity="0.6" />
        {CURVES.map((c) => (
          <g key={c.label}>
            <path d={line(c.z)} fill="none" stroke="var(--teal)" strokeWidth={c.z === 0 ? 2.2 : 1.2} strokeDasharray={Math.abs(c.z) > 1.5 ? "5 4" : undefined} opacity={c.z === 0 ? 1 : 0.7} />
            <text x={X(6) + 6} y={Y(valueAtZ(metric, baby.sex, 6, c.z)) + 4} fontSize="12" fill="var(--teal)">{c.label}</text>
          </g>
        ))}
        {pts.length > 1 && <path key={`${metric}-${baby.id}-${pts.length}`} pathLength={1000} strokeDasharray={1000} className="anim-grow" d={pts.map((p, i) => `${i ? "L" : "M"}${X(p.x)} ${Y(p.v)}`).join(" ")} fill="none" stroke="var(--anar)" strokeWidth="2.6" strokeLinejoin="round" />}
        {pts.map((p) => {
          const isSel = interactive && selected?.r.id === p.r.id;
          const label = `${fmtDate(p.r.date)}، ${fmtAge(baby.birthDate, p.r.date)}، ${faNum(p.v, 2)} ${m.unit}`;
          return (
            <g key={p.r.id} role={interactive ? "button" : undefined} tabIndex={interactive ? 0 : undefined}
              aria-label={interactive ? `نقطهٔ ${label}؛ برای جزئیات لمس کنید` : label} aria-pressed={interactive ? isSel : undefined}
              className={interactive ? "cursor-pointer outline-none" : undefined}
              onClick={interactive ? () => select(p.r.id) : undefined}
              onKeyDown={interactive ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(p.r.id); } } : undefined}>
              {interactive && <circle cx={X(p.x)} cy={Y(p.v)} r="16" fill="transparent" />}
              <circle cx={X(p.x)} cy={Y(p.v)} r={isSel ? 8 : 5.5} fill="var(--anar)" stroke="var(--surface)" strokeWidth="2" className={isSel ? "anim-pop" : undefined}><title>{label}</title></circle>
            </g>
          );
        })}
      </svg>
    </div>
    {interactive && selected && selStats && (
      <div role="status" aria-live="polite" className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line text-right sm:grid-cols-4">
        {([
          ["تاریخ", fmtDate(selected.r.date, "long")],
          ["سن نوزاد", fmtAge(baby.birthDate, selected.r.date)],
          [`${m.title}`, `${faNum(selected.v, 2)} ${m.unit}`],
          ["صدک (WHO)", selStats.percentile < 1 ? "زیر ۱" : selStats.percentile > 99 ? "بالای ۹۹" : `حدود ${fa(Math.round(selStats.percentile))}`],
        ] as const).map(([k, v]) => (
          <div key={k} className="bg-surface px-4 py-3"><span className="block text-sm text-muted">{k}</span><b className="text-[1.02rem]">{v}</b></div>
        ))}
      </div>
    )}
    </>
  );
}

const verdict = (baby: Baby, rows: G[], metric: Metric): { tone: "good" | "warn" | "info"; title: string; text: string } | null => {
  const r = rows.filter((x) => x[metric] !== undefined && ageMonths(baby, x.date) >= 0);
  if (!r.length) return null;
  const last = r[r.length - 1];
  const z = zScore(metric, baby.sex, ageMonths(baby, last.date), last[metric]!);
  const p = percentile(z);
  const pt = p < 1 ? "زیر صدک ۱" : p > 99 ? "بالای صدک ۹۹" : fa(`صدک ${Math.round(p)}`);
  let text = `از هر صد نوزاد هم‌سن و هم‌جنس، حدود ${fa(Math.min(99, Math.max(1, Math.round(p))))} نفر ${metric === "weight" ? "سبک‌تر" : metric === "length" ? "کوتاه‌تر" : "با دور سر کوچک‌تر"} از او هستند. مهم‌تر از عدد صدک، ماندن روی مسیر خودش است.`;
  if (metric === "weight") {
    const seq = r.filter((x) => x.date !== last.date);
    const prev = seq[seq.length - 1];
    if (prev) {
      const d = diffDays(prev.date, last.date);
      const g = ((last.weight! - prev.weight!) * 1000) / d;
      const early = diffDays(baby.birthDate, last.date) < 14;
      if (!early) text += ` از ${fmtDate(prev.date, "dayMonth")} تا ${fmtDate(last.date, "dayMonth")} روزی ${fa(Math.round(g))} گرم وزن گرفته است؛ بازهٔ معمول ${(ageMonths(baby, last.date) + ageMonths(baby, prev.date)) / 2 < 3 ? "۲۰ تا ۳۰" : "۱۵ تا ۲۰"} گرم است.`;
    }
  }
  const zs = r.map((x) => zScore(metric, baby.sex, ageMonths(baby, x.date), x[metric]!));
  const drop = zs.length > 1 ? Math.max(...zs.slice(0, -1)) - z : 0;
  if (z < -2 || z > 2) return { tone: "warn", title: `${pt}؛ نیاز به بررسی پزشک`, text };
  if (drop > 1.3) return { tone: "warn", title: `${pt}؛ افت از مسیر قبلی`, text: `${text} افت نسبت به اندازه‌های پیشین زیاد است؛ همین هفته معاینه شود.` };
  return { tone: "good", title: `${pt}؛ در محدودهٔ طبیعی`, text };
};

export function Growth() {
  const { state, set, baby, toast } = useApp();
  const [metric, setMetric] = useState<Metric>("weight");
  const [form, setForm] = useState<G | "new" | null>(null);
  const rows = state.growth.filter((g) => g.babyId === baby.id).sort((a, b) => (a.date < b.date ? -1 : 1));
  const v = verdict(baby, rows, metric);
  const m = METRICS[metric];
  const first = rows.find((r) => r.id.startsWith("birth-"));
  const early = first?.weight ? rows.filter((r) => r.weight && r.id !== first.id && diffDays(baby.birthDate, r.date) <= 14).pop() : undefined;
  const loss = early && first?.weight ? ((first.weight - early.weight!) / first.weight) * 100 : 0;

  return (
    <div>
      <PageHead title="نمودار رشد" lead="صدک‌های سازمان جهانی بهداشت؛ همان مبنای کارت رشد مرکز بهداشت.">
        <Btn onClick={() => setForm("new")}><Plus size={18} />اندازهٔ تازه</Btn>
      </PageHead>
      {rows.length > 0 && (
        <div role="group" aria-label="خلاصهٔ آخرین اندازه‌ها؛ برای دیدن نمودار هر شاخص لمس کنید" className="mb-4 grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-line bg-line">
          {(Object.keys(METRICS) as Metric[]).map((k) => {
            const last = [...rows].reverse().find((r) => r[k] !== undefined);
            return (
              <button key={k} type="button" onClick={() => setMetric(k)} aria-pressed={metric === k} className={`bg-surface px-3 py-3 text-right ${metric === k ? "ring-2 ring-inset ring-teal" : "hover:bg-sunken"}`}>
                <span className="block text-sm text-muted">{METRICS[k].title} — آخرین</span>
                <span className="block font-black">{last ? `${faNum(last[k]!, 2)} ${METRICS[k].unit}` : "ثبت نشده"}</span>
                {last && <span className="block text-[0.82rem] text-muted">{fmtDate(last.date, "short")}</span>}
              </button>
            );
          })}
        </div>
      )}
      <Tabs<Metric> label="شاخص رشد" value={metric} onChange={setMetric} items={(Object.keys(METRICS) as Metric[]).map((k) => ({ id: k, t: METRICS[k].title }))} />
      <section className="panel mt-4 p-3 sm:p-5">
        <GrowthChart metric={metric} baby={baby} rows={rows} />
        <p className="px-2 text-sm text-muted">خط‌های سبزآبی از پایین به بالا صدک ۳، ۱۵، ۵۰، ۸۵ و ۹۷ و خط سرخ، {baby.name} است. واحد: {m.unit}.</p>
      </section>
      <div className="mt-5 space-y-3">
        {loss > 10 && <Callout tone="warn" title={`کاهش وزن ${faNum(loss)} درصد`}>بیش از ۱۰ درصد وزن تولد کم شده است. همین امروز شیردهی و زردی بررسی شود.</Callout>}
        {v ? <Callout tone={v.tone} title={v.title}>{v.text}</Callout> : <Empty title={`هنوز ${m.title} ثبت نشده است`}>عددهای کارت مراقبت را وارد کنید تا جای نوزاد روی نمودار دیده شود.</Empty>}
      </div>
      {rows.length > 0 && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[520px] text-right">
            <thead><tr className="border-b-2 border-line text-sm text-muted">{["تاریخ", "سن", "وزن", "قد", "دور سر", ""].map((h, i) => <th key={i} className="px-2 py-2 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {[...rows].reverse().map((r) => (
                <tr key={r.id} className="border-b border-line">
                  <td className="px-2 py-2.5 font-medium">{fmtDate(r.date)}</td><td className="px-2 text-muted">{r.id.startsWith("birth-") ? "تولد" : fmtAge(baby.birthDate, r.date)}</td>
                  <td className="px-2">{r.weight ? `${faNum(r.weight, 2)} کیلو` : "ثبت نشده"}</td><td className="px-2">{r.length ? `${faNum(r.length)} سانت` : "ثبت نشده"}</td><td className="px-2">{r.head ? `${faNum(r.head)} سانت` : "ثبت نشده"}</td>
                  <td className="whitespace-nowrap px-1 text-left">
                    {!r.id.startsWith("birth-") && <>
                      <button type="button" aria-label="ویرایش" onClick={() => setForm(r)} className="inline-grid h-10 w-9 place-items-center rounded-lg text-muted hover:bg-sunken"><Pencil size={17} /></button>
                      <button type="button" aria-label="حذف" onClick={() => { set((s) => ({ ...s, growth: s.growth.filter((x) => x.id !== r.id) })); toast("حذف شد", () => set((s) => ({ ...s, growth: [...s.growth, r] }))); }} className="inline-grid h-10 w-9 place-items-center rounded-lg text-muted hover:bg-anar-soft hover:text-anar"><Trash2 size={17} /></button>
                    </>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <section className="mt-8">
        <h2 className="mb-2 text-lg font-black">اندازه‌گیری درست</h2>
        <ul className="list-disc space-y-1 pr-5 marker:text-saffron-fill">
          <li>وزن: بدون لباس و پوشک، روی ترازوی نوزاد، ترجیحاً همیشه همان ترازو. وزن کردن هر روزه لازم نیست.</li>
          <li>قد: خوابیده، زانو صاف؛ خطای یک سانتی‌متری در خانه عادی است.</li>
          <li>دور سر: متر پارچه‌ای از بالای ابرو تا برجسته‌ترین جای پشت سر؛ بزرگ‌ترین عدد از سه بار.</li>
          <li>وزن تا حدود پنج‌ماهگی دو برابر وزن تولد می‌شود.</li>
        </ul>
        <Refs ids={["who-growth", "moh"]} />
      </section>
      {form && <GrowthForm edit={form === "new" ? undefined : form} onClose={() => setForm(null)} />}
    </div>
  );
}

function GrowthForm({ edit, onClose }: { edit?: G; onClose: () => void }) {
  const { set, baby, toast } = useApp();
  const [date, setDate] = useState(edit?.date ?? todayISO());
  const [weight, setWeight] = useState(edit?.weight ? Math.round(edit.weight * 1000) : undefined);
  const [length, setLength] = useState(edit?.length);
  const [head, setHead] = useState(edit?.head);
  const [err, setErr] = useState("");
  const save = () => {
    if (!weight && !length && !head) return setErr("دست‌کم یکی از اندازه‌ها را وارد کنید.");
    if (weight && (weight < 400 || weight > 15000)) return setErr("وزن را به گرم وارد کنید؛ مثلاً ۵۴۰۰.");
    if (length && (length < 25 || length > 90)) return setErr("قد باید بین ۲۵ تا ۹۰ سانتی‌متر باشد.");
    if (head && (head < 20 || head > 55)) return setErr("دور سر باید بین ۲۰ تا ۵۵ سانتی‌متر باشد.");
    const g: G = { id: edit?.id ?? uid(), babyId: baby.id, date, weight: weight ? weight / 1000 : undefined, length, head };
    set((s) => ({ ...s, growth: [...s.growth.filter((x) => x.id !== g.id), g] }));
    toast("اندازه‌ها ذخیره شد");
    onClose();
  };
  return (
    <Sheet title={edit ? "ویرایش اندازه" : "اندازهٔ تازه"} onClose={onClose}>
      <div className="space-y-4">
        <Field label="تاریخ"><DateField value={date} onChange={setDate} min={baby.birthDate} max={todayISO()} /></Field>
        <Field label="وزن"><NumInput value={weight} onChange={setWeight} unit="گرم" placeholder="5400" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="قد"><NumInput value={length} onChange={setLength} unit="سانت" /></Field>
          <Field label="دور سر"><NumInput value={head} onChange={setHead} unit="سانت" /></Field>
        </div>
        {err && <p role="alert" className="font-medium text-anar">{err}</p>}
        <Btn className="w-full" onClick={save}>ذخیرهٔ اندازه‌ها</Btn>
      </div>
    </Sheet>
  );
}
