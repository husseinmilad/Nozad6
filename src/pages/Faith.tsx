import { useEffect, useRef, useState } from "react";
import { ArrowRight, Copy, Minus, Pause, Play, Plus, RotateCcw, Star } from "lucide-react";
import { useApp } from "@/lib/store";
import { DUAS, DUA_CATS, type Dua, type DuaCat } from "@/data/duas";
import { AMAL, DAILY_ACTS, FIQH, MYTHS } from "@/data/amal";
import { NAMES, type NameGroup } from "@/data/names";
import { addDays, diffDays, fa, fmtDate, relDays } from "@/lib/jalali";
import { go } from "@/lib/nav";
import { norm } from "@/lib/search";
import type { Sex } from "@/lib/who";
import { Btn, Callout, CheckRow, Choice, Empty, Fold, PageHead, Refs, Tabs } from "@/components/ui";
import { cn } from "@/utils/cn";

const useFav = () => {
  const { state, set } = useApp();
  return { has: (id: string) => state.favs.includes(id), toggle: (id: string) => set((s) => ({ ...s, favs: s.favs.includes(id) ? s.favs.filter((x) => x !== id) : [...s.favs, id] })) };
};

/* ───────── دعا و قرآن ───────── */
export function Duas({ param }: { param?: string }) {
  const [cat, setCat] = useState<DuaCat | "fav">("protect");
  const fav = useFav();
  const cur = DUAS.find((d) => d.id === param);
  if (cur) return <Reader key={cur.id} d={cur} />;
  const list = cat === "fav" ? DUAS.filter((d) => fav.has(d.id)) : DUAS.filter((d) => d.cat === cat);
  return (
    <div>
      <PageHead title="دعا و قرآن" lead="متن کامل با ترجمه و نشانی سند، از قرآن، صحیفهٔ سجادیه، مفاتیح‌الجنان، الکافی و نهج‌البلاغه." />
      <Tabs<DuaCat | "fav"> label="دسته" value={cat} onChange={setCat} items={[...(Object.keys(DUA_CATS) as DuaCat[]).map((c) => ({ id: c, t: DUA_CATS[c] })), { id: "fav", t: "نشان‌شده‌ها" }]} />
      {list.length === 0 && <div className="mt-6"><Empty title="هنوز دعایی نشان نکرده‌اید">در صفحهٔ هر دعا، ستاره را لمس کنید.</Empty></div>}
      <ul className="mt-4 grid grid-cols-1 gap-x-10 md:grid-cols-2">
        {list.map((d) => (
          <li key={d.id} className="min-w-0 border-b border-line">
            <button type="button" onClick={() => go("duas", d.id)} className="group w-full py-4 text-right">
              <span className="flex items-baseline justify-between gap-3"><b className="text-lg group-hover:text-teal">{d.title}</b>{fav.has(d.id) && <Star size={16} className="shrink-0 fill-saffron-fill text-saffron-fill" />}</span>
              <span lang="ar" className="block truncate text-[1.05rem] leading-[2.3] text-teal">{d.lines[0].ar.replace(/\{.*?\}/g, "…")}</span>
              <span className="text-sm text-muted">{d.when}</span>
            </button>
          </li>
        ))}
      </ul>
      <Refs ids={["quran", "sahifa", "mafatih", "kafi2", "nahj"]} />
    </div>
  );
}

const p3 = (n: number) => String(n).padStart(3, "0");
const TASBIH = [["اللَّهُ أَكْبَرُ", 34], ["الْحَمْدُ لِلَّهِ", 67], ["سُبْحَانَ اللَّهِ", 100]] as const;

function Reader({ d }: { d: Dua }) {
  const { baby, state, set, toast } = useApp();
  const fav = useFav();
  const [n, setN] = useState(0);
  const [playing, setPlaying] = useState<number | null>(null);
  const [audioErr, setAudioErr] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const verses = d.lines.filter((l) => l.s);
  const scale = state.settings.arabicScale;
  const setScale = (v: number) => set((s) => ({ ...s, settings: { ...s.settings, arabicScale: Math.min(1.8, Math.max(0.8, Math.round(v * 10) / 10)) } }));
  const fill = (t: string) => t.replace("{name}", baby.name || "…").replace("{ibn}", baby.sex === "girl" ? "بِنْتِ" : "بْنِ").replace("{father}", baby.father || "…");

  const stop = () => { audio.current?.pause(); audio.current = null; setPlaying(null); };
  useEffect(() => stop, []);
  const play = (i: number) => {
    stop();
    setAudioErr(false);
    const urls = [...(d.basmala ? ["001001"] : []), ...verses.map((v) => p3(v.s!) + p3(v.a!))];
    if (i >= urls.length) return;
    const a = new Audio(`https://everyayah.com/data/Parhizgar_48kbps/${urls[i]}.mp3`);
    audio.current = a;
    setPlaying(d.basmala ? i - 1 : i);
    a.onended = () => (i + 1 < urls.length ? play(i + 1) : stop());
    const fail = () => { if (audio.current === a) { stop(); setAudioErr(true); } };
    a.onerror = fail;
    a.play().catch(fail);
  };
  const target = d.count ?? 0;
  const count = () => {
    const x = n + 1;
    setN(x > target ? 1 : x);
    if ("vibrate" in navigator && x >= target) navigator.vibrate?.(120);
  };
  const stage = d.id === "tasbih" ? TASBIH.find(([, end]) => n < end) ?? TASBIH[2] : null;
  const copy = () => navigator.clipboard.writeText([d.title, ...d.lines.map((l) => `${fill(l.ar)}\n${fill(l.fa)}`), d.source].join("\n\n")).then(() => toast("متن کپی شد"), () => toast("کپی ممکن نشد؛ متن را با انگشت انتخاب کنید"));

  return (
    <div className="mx-auto max-w-3xl">
      <button type="button" onClick={() => go("duas")} className="mb-3 inline-flex min-h-[40px] items-center gap-2 font-bold text-teal"><ArrowRight size={18} />همهٔ دعاها</button>
      <div className="flex items-start justify-between gap-3">
        <div><h1 className="text-2xl font-black sm:text-3xl">{d.title}</h1><p className="text-muted">{d.when}</p></div>
        <Btn variant="line" size="icon" aria-pressed={fav.has(d.id)} aria-label="نشان کردن" onClick={() => fav.toggle(d.id)}><Star size={20} className={cn(fav.has(d.id) && "fill-saffron-fill text-saffron-fill")} /></Btn>
      </div>
      <div className="no-print my-4 flex flex-wrap items-center gap-2">
        {verses.length > 0 && <Btn size="sm" onClick={() => (audio.current ? stop() : play(0))}>{playing !== null ? <Pause size={16} /> : <Play size={16} />}{playing !== null ? "توقف" : "تلاوت پرهیزگار (آنلاین)"}</Btn>}
        <span className="flex items-center rounded-xl border-[1.5px] border-line"><button type="button" aria-label="کوچک‌تر کردن متن" className="grid h-9 w-10 place-items-center" onClick={() => setScale(scale - 0.1)}><Minus size={16} /></button><span className="text-sm">متن عربی</span><button type="button" aria-label="بزرگ‌تر کردن متن" className="grid h-9 w-10 place-items-center" onClick={() => setScale(scale + 0.1)}><Plus size={16} /></button></span>
        <Btn size="sm" variant="line" onClick={copy}><Copy size={16} />کپی</Btn>
      </div>
      {audioErr && <p role="alert" className="mb-3 text-anar">تلاوت پخش نشد. اتصال اینترنت را بررسی کنید و دوباره بزنید.</p>}
      <div className="tazhib px-4 py-6 sm:px-10">
        {d.basmala && <p lang="ar" className="arabic text-center text-teal">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>}
        {d.lines.map((l, i) => (
          <div key={i} className={cn("border-b border-line/70 py-4 text-center transition-colors last:border-0", playing === i && "rounded-xl bg-saffron-soft")}>
            <p lang="ar" className="arabic">{fill(l.ar)}{l.a && <span className="mx-2 inline-grid h-8 min-w-8 place-items-center rounded-full border border-saffron-fill px-1 align-middle text-sm leading-none text-saffron">{fa(l.a)}</span>}</p>
            <p className="mt-1 text-muted">{fill(l.fa)}</p>
          </div>
        ))}
      </div>
      {target > 0 && (
        <div className="mt-6 flex items-center justify-center gap-4">
          <button type="button" onClick={count} aria-label={fa(`شمارنده: ${n} از ${target}`)} className="grid h-36 w-36 place-items-center rounded-full bg-teal text-center text-on-solid transition active:scale-95" style={{ background: `conic-gradient(var(--saffron-fill) ${(n / target) * 360}deg, var(--teal-soft) 0)` }}>
            <span className="grid h-[124px] w-[124px] place-items-center rounded-full bg-teal"><span><b className="block text-4xl font-black leading-tight">{fa(n)}</b><span className="text-sm" lang={stage ? "ar" : undefined}>{stage ? stage[0] : fa(`از ${target}`)}</span></span></span>
          </button>
          <Btn variant="ghost" size="icon" aria-label="صفر کردن شمارنده" onClick={() => setN(0)}><RotateCcw size={20} /></Btn>
        </div>
      )}
      {d.note && <div className="mt-6"><Callout>{d.note}</Callout></div>}
      <p className="mt-5 text-sm text-muted"><b>سند:</b> {d.source}{d.url && <>، <a href={d.url} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-teal">متن مرجع</a></>}</p>
    </div>
  );
}

/* ───────── آداب و اعمال ───────── */
export function Amals() {
  const { baby, today, isChecked, toggleCheck, isDaily, toggleDaily } = useApp();
  const list = AMAL.filter((a) => !a.sex || a.sex === baby.sex);
  const days = [...new Set(list.map((a) => a.day))];
  const label = (d: number) => (d === 0 ? "روز تولد" : d === 6 ? "روز هفتم" : "چهل روزگی");
  return (
    <div>
      <PageHead title="آداب و اعمال" lead="مستحبات ثابت‌شدهٔ تولد با سند شیعی، تاریخ شمسی هر کدام و نکتهٔ پزشکی کنارش." />
      <section className="panel mb-8 p-5">
        <h2 className="text-lg font-black">هر روز</h2>
        <div className="divide-y divide-line">{DAILY_ACTS.map((a) => <CheckRow key={a.id} on={isDaily(a.id)} onToggle={() => toggleDaily(a.id)} title={a.title} sub={a.text} right={a.dua && <Btn size="sm" variant="ghost" className="text-teal" onClick={() => go("duas", a.dua)}>متن</Btn>} />)}</div>
      </section>
      {days.map((d) => {
        const date = addDays(baby.birthDate, d);
        return (
          <section key={d} className="mb-8">
            <h2 className="border-b-2 border-saffron-fill pb-1 text-xl font-black">{label(d)} <span className="text-base font-medium text-muted">{fmtDate(date, "full")}{date >= today && `، ${relDays(diffDays(today, date))}`}</span></h2>
            {list.filter((a) => a.day === d).map((a) => {
              const c = isChecked(`amal:${a.id}`);
              return (
                <div key={a.id} className="border-b border-line py-2">
                  <CheckRow keep on={!!c} onToggle={() => toggleCheck(`amal:${a.id}`)} title={a.title} sub={c ? `انجام شد: ${fmtDate(c)}` : undefined} right={a.dua && <Btn size="sm" variant="soft" onClick={() => go("duas", a.dua)}>متن دعا</Btn>} />
                  <div className="max-w-prose pr-10"><p>{a.text}</p>{a.med && <p className="mt-1 text-teal"><b>نکتهٔ پزشکی: </b>{a.med}</p>}<p className="mt-1 text-sm text-muted">سند: {a.src}</p></div>
                </div>
              );
            })}
          </section>
        );
      })}
      <div className="grid gap-8 lg:grid-cols-2">
        <section><h2 className="text-xl font-black">بی‌سند یا زیان‌آور</h2><p className="mb-2 text-muted">این‌ها را به نام دین یا سنت انجام ندهید.</p>
          <dl className="space-y-3">{MYTHS.map((m) => <div key={m.t} className="border-r-[3px] border-anar pr-4"><dt className="font-bold">{m.t}</dt><dd className="text-muted">{m.d}</dd></div>)}</dl></section>
        <section><h2 className="text-xl font-black">احکام پرتکرار</h2><p className="mb-2 text-muted">خلاصهٔ نظر مشهور؛ ملاک، رسالهٔ مرجع تقلید شماست.</p>
          {FIQH.map((f) => <Fold key={f.t} title={f.t}><p>{f.d}</p></Fold>)}</section>
      </div>
      <Refs ids={["kafi6-24", "kafi6-40", "mafatih", "makarim"]} />
    </div>
  );
}

/* ───────── نام‌ها ───────── */
export function Names() {
  const { baby } = useApp();
  const fav = useFav();
  const [sex, setSex] = useState<Sex>(baby.sex);
  const [g, setG] = useState<NameGroup | "all" | "fav">("all");
  const [q, setQ] = useState("");
  const list = NAMES.filter((n) => n.s === sex && (g === "all" || (g === "fav" ? fav.has(`name:${n.n}`) : n.g === g)) && (!q || norm(n.n + n.m).includes(norm(q))));
  return (
    <div>
      <PageHead title="نام نیکو" lead="امام کاظم علیه‌السلام: نخستین نیکی مرد به فرزندش این است که نام نیکو بر او بگذارد." />
      <div className="grid gap-3 sm:grid-cols-[240px_1fr]"><Choice label="جنسیت" value={sex} onChange={setSex} items={[{ id: "girl", t: "دخترانه" }, { id: "boy", t: "پسرانه" }]} /><input type="search" className="field" aria-label="جست‌وجوی نام یا معنی" placeholder="جست‌وجوی نام یا معنی" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="mt-3"><Tabs<NameGroup | "all" | "fav"> label="گروه نام" value={g} onChange={setG} items={[{ id: "all", t: "همه" }, { id: "اهل‌بیت", t: "اهل‌بیت" }, { id: "قرآنی", t: "قرآنی" }, { id: "یاران و بزرگان", t: "یاران و بزرگان" }, { id: "فارسی", t: "فارسی" }, { id: "fav", t: "پسندیده‌ها" }]} /></div>
      {list.length === 0 && <div className="mt-5"><Empty title="نامی در این فهرست نیست">گروه یا واژهٔ جست‌وجو را عوض کنید.</Empty></div>}
      <ul className="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((n) => (
          <li key={n.n} className="flex items-center gap-2 border-b border-line py-2.5">
            <div className="flex-1"><b className="text-xl">{n.n}</b><span className="block text-[0.92rem] text-muted">{n.m}</span></div>
            <button type="button" aria-label={`پسندیدن ${n.n}`} aria-pressed={fav.has(`name:${n.n}`)} onClick={() => fav.toggle(`name:${n.n}`)} className="grid h-11 w-11 place-items-center rounded-xl hover:bg-sunken"><Star size={19} className={cn(fav.has(`name:${n.n}`) ? "fill-saffron-fill text-saffron-fill" : "text-muted")} /></button>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-muted">پیش از ثبت، نام را در فهرست سازمان ثبت احوال بررسی کنید و یک بار با نام خانوادگی بلند بخوانید.</p>
    </div>
  );
}
