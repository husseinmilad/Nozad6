import { useEffect, useRef, useState } from "react";
import { ArrowRight, Phone, Search, Square, Volume2 } from "lucide-react";
import { ARTICLES, CATS, type CatId } from "@/data/care";
import { FIRST_AID, GROUPS, LEVELS, PHONES, type Level } from "@/data/danger";
import { useApp } from "@/lib/store";
import { fa, fmtAge } from "@/lib/jalali";
import { go } from "@/lib/nav";
import { norm } from "@/lib/search";
import { Btn, Callout, Empty, Fold, PageHead, Refs, Tabs } from "@/components/ui";
import { cn } from "@/utils/cn";

/* ───────── دانشنامه ───────── */
export function Care({ param }: { param?: string }) {
  const [cat, setCat] = useState<CatId | "all">("all");
  const [q, setQ] = useState("");
  const art = ARTICLES.find((a) => a.id === param);
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (art) head.current?.focus({ preventScroll: true }); }, [art]);
  const list = ARTICLES.filter((a) => (cat === "all" || a.cat === cat) && (!q || norm(`${a.title} ${a.short} ${JSON.stringify(a.body)}`).includes(norm(q))));
  return (
    <div>
      <div className={cn(art && "max-lg:hidden")}>
        <PageHead title="دانشنامهٔ مراقبت" lead={fa(`${ARTICLES.length} راهنمای کوتاه و عملی بر پایهٔ وزارت بهداشت، سازمان جهانی بهداشت و آکادمی اطفال.`)} />
        <div className="relative mb-3"><Search size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted" /><input className="field pr-11" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="جست‌وجو: زردی، بادگلو، پوشک…" aria-label="جست‌وجو در دانشنامه" /></div>
        <Tabs<CatId | "all"> label="دسته" value={cat} onChange={setCat} items={[{ id: "all", t: "همه" }, ...(Object.keys(CATS) as CatId[]).map((c) => ({ id: c, t: CATS[c] }))]} />
      </div>
      <div className="mt-5 grid gap-8 lg:grid-cols-[320px_1fr]">
        <nav aria-label="راهنماها" className={cn("scroll-thin lg:max-h-[72vh] lg:overflow-y-auto lg:pl-2", art && "max-lg:hidden")}>
          {list.length === 0 && <Empty title="چیزی پیدا نشد">واژهٔ کوتاه‌تری امتحان کنید.</Empty>}
          {list.map((a) => (
            <button key={a.id} type="button" onClick={() => go("care", a.id)} aria-current={a.id === param}
              className={cn("block w-full rounded-xl border-b border-line px-3 py-2.5 text-right last:border-0", a.id === param ? "bg-teal-soft" : "hover:bg-sunken")}>
              <b className="block">{a.title}</b><span className="text-[0.9rem] text-muted">{a.short}</span>
            </button>
          ))}
        </nav>
        {art ? (
          <article className="panel h-fit p-5 sm:p-8">
            <button type="button" onClick={() => go("care")} className="mb-3 inline-flex min-h-[40px] items-center gap-2 font-bold text-teal lg:hidden"><ArrowRight size={18} />همهٔ راهنماها</button>
            <p className="text-sm font-bold text-saffron">{CATS[art.cat]}</p>
            <h2 ref={head} tabIndex={-1} className="text-2xl font-black outline-none">{art.title}</h2>
            <p className="mb-5 text-muted">{art.short}</p>
            <div className="max-w-prose space-y-4">
              {art.body.map((b, i) => (
                <section key={i}>
                  {b.h && <h3 className="mb-1 font-bold text-teal">{b.h}</h3>}
                  {b.p && <p>{b.p}</p>}
                  {b.list && <ul className="list-disc space-y-1 pr-5 marker:text-saffron-fill">{b.list.map((x) => <li key={x}>{x}</li>)}</ul>}
                  {b.steps && <ol className="space-y-2">{b.steps.map((x, k) => <li key={x} className="flex gap-3"><span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-saffron-soft text-sm font-black text-saffron">{fa(k + 1)}</span><span>{x}</span></li>)}</ol>}
                  {b.warn && <Callout tone="warn">{b.warn}</Callout>}
                </section>
              ))}
            </div>
            <Refs ids={art.src} />
          </article>
        ) : (
          <div className="hidden place-items-center rounded-2xl border-2 border-dashed border-line p-10 text-center text-muted lg:grid"><p>یک راهنما را از فهرست باز کنید.<br />برای شروع: «خواب ایمن» و «درست گرفتن پستان».</p></div>
        )}
      </div>
    </div>
  );
}

/* ───────── علائم خطر ───────── */
const LV: Record<Level, string> = { red: "bg-anar text-on-solid", amber: "bg-saffron-fill text-[#14243d]", green: "bg-leaf-soft text-leaf" };
const DOT: Record<Level, string> = { red: "bg-anar", amber: "bg-saffron-fill", green: "bg-leaf" };

function Metronome() {
  const [on, setOn] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!on) return;
    const c = new AudioContext();
    let k = 0;
    const beep = () => {
      k = (k % 30) + 1;
      setN(k);
      const o = c.createOscillator(); const g = c.createGain();
      o.frequency.value = k === 30 ? 1320 : 880;
      g.gain.setValueAtTime(0.4, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.09);
      o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.1);
    };
    beep();
    const id = window.setInterval(beep, 60000 / 110);
    return () => { window.clearInterval(id); void c.close(); setN(0); };
  }, [on]);
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-sunken p-3">
      <Btn size="sm" variant={on ? "danger" : "solid"} onClick={() => setOn(!on)}>{on ? <Square size={14} fill="currentColor" /> : <Volume2 size={17} />}{on ? "توقف" : "ضرباهنگ فشار (۱۱۰ در دقیقه)"}</Btn>
      {on && <b className="text-2xl tabular-nums">{fa(n)}</b>}
      <span className="text-sm text-muted">بعد از ۳۰ فشار، دو تنفس بدهید.</span>
    </div>
  );
}

export function Danger({ param }: { param?: string }) {
  const { baby, age, today } = useApp();
  const under3 = age.months < 3;
  const [tab, setTab] = useState<"signs" | "aid">(param === "aid" ? "aid" : "signs");
  const [grp, setGrp] = useState(GROUPS[0].id);
  const [open, setOpen] = useState<string | null>(null);
  const g = GROUPS.find((x) => x.id === grp)!;
  const order: Level[] = ["red", "amber", "green"];
  const items = g.items.map((s) => ({ ...s, lv: (under3 && s.under3m) || s.level })).sort((a, b) => order.indexOf(a.lv) - order.indexOf(b.lv));
  return (
    <div>
      <PageHead title="علائم خطر و فوریت" lead={<>درجه‌بندی برای سن {baby.name} ({fmtAge(baby.birthDate, today)}) تنظیم شده است. اگر دلتان شور می‌زند، همین کافی است که معاینه شود.</>} />
      <div className="no-bar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-5 sm:px-0">
        {PHONES.map((p, i) => (
          <a key={p.n} href={`tel:${p.n}`} className={cn("flex min-w-[136px] flex-col rounded-2xl px-4 py-3", i === 0 ? "bg-anar text-on-solid" : "panel hover:border-muted")}>
            <span className="flex items-center gap-2 text-2xl font-black"><Phone size={18} />{fa(p.n)}</span><b className="text-sm">{p.t}</b><span className="text-[0.82rem] opacity-80">{p.d}</span>
          </a>
        ))}
      </div>
      <Tabs label="بخش" value={tab} onChange={setTab} items={[{ id: "signs", t: "نشانه‌ها" }, { id: "aid", t: "کمک‌های اولیه و احیا" }]} />
      {tab === "signs" ? (
        <div className="mt-5 grid gap-6 lg:grid-cols-[230px_1fr]">
          <div className="no-bar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
            {GROUPS.map((x) => <button key={x.id} type="button" aria-pressed={grp === x.id} onClick={() => { setGrp(x.id); setOpen(null); }} className={cn("min-h-[46px] shrink-0 rounded-xl px-4 text-right font-medium", grp === x.id ? "bg-ink text-bg" : "bg-sunken hover:brightness-95 dark:hover:brightness-125")}>{x.title}</button>)}
          </div>
          <div>
            <p className="mb-2 text-muted">نشانه‌ای را که می‌بینید لمس کنید.</p>
            <ul className="space-y-2">
              {items.map((s) => (
                <li key={s.t} className="panel overflow-hidden">
                  <button type="button" aria-expanded={open === s.t} onClick={() => setOpen(open === s.t ? null : s.t)} className="flex w-full items-center gap-3 px-4 py-3 text-right">
                    <i aria-hidden className={cn("h-3.5 w-3.5 shrink-0 rounded-full", DOT[s.lv])} /><span className="flex-1 font-medium">{s.t}</span>
                    <span className={cn("hidden shrink-0 rounded-full px-3 text-sm font-bold sm:block", LV[s.lv])}>{s.lv === "red" ? "اورژانس" : s.lv === "amber" ? "همین امروز" : "در خانه"}</span>
                  </button>
                  {open === s.t && (
                    <div className={cn("px-4 py-3", LV[s.lv])}>
                      <b className="text-lg">{LEVELS[s.lv].title}</b><p>{s.act}</p><p className="mt-1 text-sm opacity-85">{LEVELS[s.lv].hint}</p>
                      {s.lv === "red" && <a href="tel:115" className="mt-2 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-surface px-5 font-black text-anar"><Phone size={18} />تماس با ۱۱۵</a>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <Callout>این متن جای دورهٔ عملی را نمی‌گیرد. هلال‌احمر و بسیاری از مراکز بهداشت دورهٔ احیای نوزاد برگزار می‌کنند؛ پیش از شروع غذای کمکی شرکت کنید.</Callout>
          <div className="mt-3">
            {FIRST_AID.map((f, i) => (
              <Fold key={f.id} title={f.title} sub={f.urgent} open={i === 0}>
                <ol className="space-y-2">{f.steps.map((x, k) => <li key={x} className="flex gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-anar font-black text-on-solid">{fa(k + 1)}</span><span className="pt-0.5">{x}</span></li>)}</ol>
                {f.id === "cpr" && <Metronome />}
                <div className="mt-4"><Callout tone="warn" title="این کارها را نکنید"><ul className="list-disc pr-4">{f.never.map((x) => <li key={x}>{x}</li>)}</ul></Callout></div>
                <Refs ids={[f.source]} />
              </Fold>
            ))}
          </div>
        </div>
      )}
      {tab === "signs" && <Refs ids={["moh", "nice-fever", "aap-care"]} />}
    </div>
  );
}
