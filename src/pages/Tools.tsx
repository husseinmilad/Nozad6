import { useEffect, useState } from "react";
import { Play, Square, Wind } from "lucide-react";
import { useApp } from "@/lib/store";
import { fa, faNum, fmtClock, fmtDate, fmtTime, hhmm, atTime, isoOf, todayISO } from "@/lib/jalali";
import { playSound, setVolume, stopSound, type SoundId } from "@/lib/audio";
import { LULLABIES } from "@/data/names";
import { Btn, Callout, CheckRow, Choice, DateField, Field, NumInput, PageHead, Refs, Tabs, TimeField } from "@/components/ui";
import { cn } from "@/utils/cn";

type ToolId = "dose" | "formula" | "loss" | "milk" | "breath" | "bag";
export function Tools() {
  const [t, setT] = useState<ToolId>("dose");
  return (
    <div>
      <PageHead title="ابزارها" lead="محاسبه‌های کوچک که اشتباه در آن‌ها خطرناک است." />
      <Tabs<ToolId> label="ابزار" value={t} onChange={setT} items={[{ id: "dose", t: "مقدار استامینوفن" }, { id: "formula", t: "مقدار شیر" }, { id: "loss", t: "کاهش وزن اولیه" }, { id: "milk", t: "مهلت شیر دوشیده" }, { id: "breath", t: "شمارش تنفس" }, { id: "bag", t: "کیف بیرون رفتن" }]} />
      <div className="panel mt-5 max-w-2xl p-5 sm:p-7">{t === "dose" ? <Dose /> : t === "formula" ? <Formula /> : t === "loss" ? <Loss /> : t === "milk" ? <MilkT /> : t === "breath" ? <Breath /> : <Bag />}</div>
    </div>
  );
}
const useLastWeight = () => {
  const { state, baby } = useApp();
  return state.growth.filter((g) => g.babyId === baby.id && g.weight).sort((a, b) => (a.date < b.date ? -1 : 1)).pop();
};
const Result = ({ big, children }: { big: string; children?: React.ReactNode }) => <div className="rounded-2xl bg-teal-soft px-5 py-4"><b className="block text-2xl font-black text-teal">{big}</b>{children}</div>;

function Dose() {
  const { age } = useApp();
  const lw = useLastWeight();
  const [w, setW] = useState(lw?.weight ? Math.round(lw.weight * 1000) : undefined);
  const [form, setForm] = useState<"drop" | "syrup">("drop");
  const kg = (w ?? 0) / 1000;
  const mgPerMl = form === "drop" ? 100 : 24;
  const ok = kg >= 2 && kg <= 14;
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-black">مقدار استامینوفن خوراکی</h2>
      {age.months < 3 && <Callout tone="warn" title="زیر سه‌ماهگی فقط با دستور پزشک">تب ۳۸ درجه یا بیشتر در این سن اورژانسی است و تب‌بر نشانه را پنهان می‌کند. تنها استثنا، دستور مرکز بهداشت پس از واکسن دو ماهگی است.</Callout>}
      <Field label="وزن امروز" hint={lw ? `آخرین وزن ثبت‌شده: ${fmtDate(lw.date)}` : "وزن تازه لازم است، نه وزن تولد."}><NumInput value={w} onChange={setW} unit="گرم" /></Field>
      <div><span className="mb-1 block text-sm font-medium">فرآورده؛ روی شیشه را بخوانید</span><Choice label="فرآورده" value={form} onChange={setForm} items={[{ id: "drop", t: "قطره ۱۰۰ در هر سی‌سی" }, { id: "syrup", t: "شربت ۱۲۰ در ۵ سی‌سی" }]} /></div>
      {w !== undefined && !ok && <p className="text-anar">وزن را به گرم و بین ۲۰۰۰ تا ۱۴۰۰۰ وارد کنید.</p>}
      {ok && <Result big={`${faNum((kg * 10) / mgPerMl, 2)} تا ${faNum((kg * 15) / mgPerMl, 2)} سی‌سی در هر نوبت`}><p>برابر {fa(Math.round(kg * 10))} تا {fa(Math.round(kg * 15))} میلی‌گرم. فاصلهٔ نوبت‌ها دست‌کم ۴ تا ۶ ساعت، حداکثر ۴ نوبت در شبانه‌روز.</p></Result>}
      <p className="text-muted">با سرنگ خوراکی مدرج بکشید. پیش از نخستین مصرف، مقدار را با پزشک یا داروساز (۱۴۹۰) تأیید کنید. بیش از ۴۸ ساعت ادامه ندهید.</p>
      <Refs ids={["aap-dose"]} />
    </div>
  );
}
function Formula() {
  const lw = useLastWeight();
  const { age, baby } = useApp();
  const [w, setW] = useState(lw?.weight ? Math.round(lw.weight * 1000) : undefined);
  const [n, setN] = useState<number | undefined>(age.months < 1 ? 8 : age.months < 3 ? 7 : 6);
  const kg = (w ?? 0) / 1000;
  const per = age.days < 7 ? [60, 80, 100, 120, 140, 150, 150][age.days] : 150;
  const total = Math.min(960, Math.round((kg * per) / 10) * 10);
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-black">مقدار تقریبی شیر با شیشه</h2>
      <div className="grid grid-cols-2 gap-3"><Field label="وزن"><NumInput value={w} onChange={setW} unit="گرم" /></Field><Field label="نوبت در شبانه‌روز"><NumInput value={n} onChange={setN} unit="نوبت" /></Field></div>
      {kg >= 1.5 && n ? <Result big={fa(`حدود ${total} سی‌سی در شبانه‌روز`)}><p>{fa(`نزدیک ${Math.round(total / n / 5) * 5} سی‌سی در هر نوبت`)}، بر پایهٔ {fa(per)} سی‌سی به ازای هر کیلوگرم.</p></Result> : <p className="text-muted">وزن و تعداد نوبت را وارد کنید.</p>}
      <p className="text-muted">این عدد راهنماست. به نشانهٔ سیری {baby.name} احترام بگذارید و شیشه را به‌زور تمام نکنید. در نوزاد نارس یا بیمار، مقدار را پزشک تعیین می‌کند.</p>
      <Refs ids={["aap-bf", "who-formula"]} />
    </div>
  );
}
function Loss() {
  const { baby } = useApp();
  const [b, setB] = useState(baby.birthWeight);
  const [c, setC] = useState<number | undefined>();
  const p = b && c ? ((b - c) / b) * 100 : undefined;
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-black">کاهش وزن روزهای اول</h2>
      <div className="grid grid-cols-2 gap-3"><Field label="وزن تولد"><NumInput value={b} onChange={setB} unit="گرم" /></Field><Field label="وزن امروز"><NumInput value={c} onChange={setC} unit="گرم" /></Field></div>
      {p !== undefined && Math.abs(p) < 40 && (p <= 0
        ? <Result big="وزن تولد جبران شده است"><p>خوب پیش می‌رود.</p></Result>
        : <Callout tone={p > 10 ? "warn" : p > 7 ? "info" : "good"} title={`${faNum(p)} درصد کاهش`}>{p > 10 ? "بیش از ۱۰ درصد: همین امروز پزشک و بررسی شیردهی." : p > 7 ? "بین ۷ تا ۱۰ درصد: شیردهی را با مشاور بررسی و ۲۴ ساعت بعد دوباره وزن کنید." : "تا ۷ درصد در روزهای اول طبیعی است."}</Callout>)}
      <p className="text-muted">تا روز ۱۰ تا ۱۴ باید به وزن تولد برگردد.</p>
    </div>
  );
}
function MilkT() {
  const [d, setD] = useState(todayISO());
  const [t, setT] = useState(hhmm(Date.now()));
  const at = atTime(d, t);
  const rows: [string, number][] = [["دمای اتاق (تا ۲۵ درجه)", 4 / 24], ["یخچال ۴ درجه", 4], ["فریزر، بهترین کیفیت", 180], ["فریزر، قابل قبول", 365], ["یخ‌زدایی‌شده در یخچال", 1]];
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-black">تا کی قابل مصرف است؟</h2>
      <div className="grid grid-cols-2 gap-3"><Field label="تاریخ دوشیدن"><DateField value={d} onChange={setD} max={todayISO()} /></Field><Field label="ساعت"><TimeField value={t} onChange={setT} /></Field></div>
      <ul className="divide-y divide-line">{rows.map(([k, days]) => { const e = new Date(at + days * 86400000); const over = e.getTime() < Date.now(); return <li key={k} className="flex flex-wrap justify-between gap-x-4 py-2.5"><b>{k}</b><span className={cn(over && "font-bold text-anar")}>{over ? "مهلت گذشته است" : `${fmtDate(isoOf(e), "long")}${days <= 4 ? `، ${fmtTime(e.getTime())}` : ""}`}</span></li>; })}</ul>
      <p className="text-muted">برای نوزاد نارس یا بستری، زمان‌های کوتاه‌تر بیمارستان را ملاک بگیرید.</p>
      <Refs ids={["cdc-milk"]} />
    </div>
  );
}
function Breath() {
  const { age } = useApp();
  const [st, setSt] = useState<number | null>(null);
  const [left, setLeft] = useState(60);
  const [n, setN] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (st === null) return;
    const id = window.setInterval(() => {
      const l = 60 - Math.floor((Date.now() - st) / 1000);
      setLeft(Math.max(0, l));
      if (l <= 0) { setSt(null); setDone(true); }
    }, 200);
    return () => window.clearInterval(id);
  }, [st]);
  const lim = age.months < 2 ? 60 : 50;
  return (
    <div className="space-y-4 text-center">
      <h2 className="text-xl font-black">شمارش تنفس در یک دقیقه</h2>
      <p className="text-muted">وقتی خواب یا آرام است. با هر بالا آمدن شکم یک بار لمس کنید. نفس نوزاد نامنظم است؛ یک دقیقهٔ کامل بشمارید.</p>
      {st === null ? <Btn onClick={() => { setN(0); setDone(false); setLeft(60); setSt(Date.now()); }}><Wind size={18} />{done ? "دوباره" : "شروع شمارش"}</Btn>
        : <button type="button" onClick={() => setN(n + 1)} className="mx-auto grid h-48 w-48 select-none place-items-center rounded-full bg-teal text-on-solid active:scale-95"><span><b className="block text-6xl font-black leading-tight">{fa(n)}</b>{fa(left)} ثانیه</span></button>}
      {done && <Callout tone={n >= lim ? "warn" : "good"} title={fa(`${n} نفس در دقیقه`)}>{n >= lim ? "تندتر از حد طبیعی است. یک بار دیگر بشمارید؛ اگر باز همین بود، زیر سه‌ماهگی به اورژانس و بالاتر از آن همان روز نزد پزشک بروید." : "در محدودهٔ معمول است. اگر ناله، کبودی یا تو رفتن سینه می‌بینید، به عدد تکیه نکنید و مراجعه کنید."}</Callout>}
    </div>
  );
}
const BAG = ["پوشک، یکی برای هر دو ساعت و دو تا اضافه", "زیرانداز، دستمال و کیسهٔ پوشک کثیف", "پماد زینک‌اکساید", "یک دست لباس کامل نوزاد و یک بلوز برای خودتان", "شیشه و شیرخشک پیمانه‌شده یا وسایل شیردهی", "پتوی نازک، کلاه و آغوشی", "کارت واکسن و دفترچهٔ بیمه", "دماسنج دیجیتال", "آب و میان‌وعده برای مادر"];
function Bag() {
  const { isDaily, toggleDaily } = useApp();
  return <div><h2 className="text-xl font-black">کیف بیرون رفتن</h2><p className="text-muted">تیک‌ها هر روز از نو شروع می‌شود.</p><div className="divide-y divide-line">{BAG.map((b, i) => <CheckRow key={b} on={isDaily(`bag${i}`)} onToggle={() => toggleDaily(`bag${i}`)} title={b} />)}</div></div>;
}

/* ───────── آرامش و لالایی ───────── */
const SOUNDS: { id: SoundId; t: string; d: string }[] = [
  { id: "womb", t: "ضربان و صدای رحم", d: "برای هفته‌های اول" }, { id: "shush", t: "شُش آرام", d: "ریتم آهستهٔ شُش" }, { id: "rain", t: "باران", d: "یکنواخت و ملایم" },
  { id: "waves", t: "موج دریا", d: "کند و کشیده" }, { id: "brown", t: "نوفهٔ قهوه‌ای", d: "بم و نرم" }, { id: "fan", t: "پنکه", d: "صدای آشنا" },
];
export function Sounds() {
  const { baby } = useApp();
  const [cur, setCur] = useState<SoundId | null>(null);
  const [vol, setVol] = useState(0.4);
  const [mins, setMins] = useState<"15" | "30" | "60">("30");
  const [end, setEnd] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => () => stopSound(), []);
  useEffect(() => {
    if (!cur) return;
    const id = window.setInterval(() => { setNow(Date.now()); if (Date.now() >= end) { stopSound(); setCur(null); } }, 1000);
    return () => window.clearInterval(id);
  }, [cur, end]);
  const toggle = (s: SoundId) => {
    if (cur === s) { stopSound(); return setCur(null); }
    playSound(s, vol); setCur(s); setNow(Date.now()); setEnd(Date.now() + Number(mins) * 60000);
  };
  return (
    <div>
      <PageHead title="آرامش و لالایی" lead="صداها در خود دستگاه ساخته می‌شوند و بدون اینترنت کار می‌کنند." />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {SOUNDS.map((s) => (
          <button key={s.id} type="button" aria-pressed={cur === s.id} onClick={() => toggle(s.id)} className={cn("flex items-center gap-3 rounded-2xl px-4 py-4 text-right transition", cur === s.id ? "bg-[#0e1f3d] text-white" : "panel hover:border-teal")}>
            <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full", cur === s.id ? "bg-[#f0b445] text-[#14243d]" : "bg-teal-soft text-teal")}>{cur === s.id ? <Square size={17} fill="currentColor" /> : <Play size={19} />}</span>
            <span><b className="block leading-snug">{s.t}</b><span className="text-sm opacity-75">{s.d}</span></span>
          </button>
        ))}
      </div>
      <div className="mt-4 grid items-end gap-4 sm:grid-cols-2">
        <Field label="بلندی صدا"><input type="range" min={0.05} max={1} step={0.05} value={vol} onChange={(e) => { setVol(+e.target.value); setVolume(+e.target.value); }} className="h-11 w-full accent-[var(--teal)]" /></Field>
        <div><span className="mb-1 block text-sm font-medium">{cur ? `خاموشی خودکار تا ${fmtClock(end - now)}` : "خاموشی خودکار"}</span><Choice label="زمان" value={mins} onChange={(m) => { setMins(m); if (cur) setEnd(Date.now() + Number(m) * 60000); }} items={[{ id: "15", t: "۱۵ دقیقه" }, { id: "30", t: "۳۰ دقیقه" }, { id: "60", t: "۶۰ دقیقه" }]} /></div>
      </div>
      <div className="mt-4"><Callout tone="warn" title="گوش نوزاد حساس است">گوشی را دست‌کم دو متر دورتر و بیرون از تخت بگذارید و بلندی را تا اندازهٔ صدای گفت‌وگوی آرام (حدود ۵۰ دسی‌بل) نگه دارید. وقتی خوابید خاموش کنید.</Callout></div>
      <h2 className="mb-3 mt-8 text-xl font-black">متن لالایی‌ها</h2>
      <p className="mb-4 max-w-prose text-muted">ابن‌سینا حرکت ملایم را برای تن و لالایی را برای جان نوزاد می‌دانست. صدای خود شما، حتی خارج از دستگاه، بهترین صداست.</p>
      <div className="grid gap-6 sm:grid-cols-2">{LULLABIES.map((l) => <figure key={l.title} className="border-r-[3px] border-saffron-fill pr-5"><figcaption className="font-bold text-saffron">{l.title}</figcaption><p className="text-lg leading-[2.2]">{l.lines.map((x) => <span key={x} className="block">{x.replace("{name}", baby.name)}</span>)}</p></figure>)}</div>
      <Refs ids={["avicenna", "loewy"]} />
    </div>
  );
}
