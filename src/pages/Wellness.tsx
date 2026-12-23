import { useState } from "react";
import { Ban, CircleAlert, CircleCheck, Phone } from "lucide-react";
import { PRINCIPLES, TRAD, VERDICTS, type Verdict } from "@/data/tradmed";
import { EPDS_Q, MOM, MOM_RED } from "@/data/mother";
import { uid, useApp } from "@/lib/store";
import { fa, fmtDate, todayISO } from "@/lib/jalali";
import { Btn, Callout, Fold, PageHead, Refs, Sheet, Tabs } from "@/components/ui";
import { cn } from "@/utils/cn";

/* ───────── طب ایرانی ───────── */
const VI = { ok: CircleCheck, caution: CircleAlert, banned: Ban };
const VC: Record<Verdict, string> = { ok: "bg-leaf-soft text-leaf", caution: "bg-saffron-soft text-saffron", banned: "bg-anar-soft text-anar" };
export function Trad({ param }: { param?: string }) {
  const start = TRAD.find((t) => t.id === param);
  const [v, setV] = useState<Verdict>(start?.v ?? "ok");
  const [who, setWho] = useState<"all" | "baby" | "mother">("all");
  const list = TRAD.filter((t) => t.v === v && (who === "all" || t.who === who));
  return (
    <div>
      <PageHead title="طب ایرانی، سنجیده با شواهد" lead="آنچه بزرگان طب ایران گفته‌اند کنار پژوهش امروز. هر مورد یک حکم روشن دارد." />
      <div className="mb-8 grid gap-5 md:grid-cols-3">
        {PRINCIPLES.map((p) => <div key={p.t} className="border-t-[3px] border-teal pt-3"><h2 className="font-black">{p.t}</h2><p>{p.d}</p><p className="mt-1 text-sm text-muted">{p.s}</p></div>)}
      </div>
      <div role="tablist" aria-label="حکم" className="grid gap-2 sm:grid-cols-3">
        {(Object.keys(VERDICTS) as Verdict[]).map((k) => {
          const I = VI[k];
          return (
            <button key={k} role="tab" type="button" aria-selected={v === k} onClick={() => { setV(k); setWho("all"); }} className={cn("rounded-2xl border-2 px-4 py-3 text-right transition", v === k ? `border-current ${VC[k]}` : "border-line bg-surface hover:border-muted")}>
              <span className="flex items-center gap-2 text-lg font-black"><I size={20} />{VERDICTS[k].title}<span className="ms-auto text-sm">{fa(TRAD.filter((t) => t.v === k).length)}</span></span>
              <span className={cn("block text-[0.88rem]", v === k ? "text-ink" : "text-muted")}>{VERDICTS[k].desc}</span>
            </button>
          );
        })}
      </div>
      {v !== "banned" && <div className="mt-4"><Tabs label="برای چه کسی" value={who} onChange={setWho} items={[{ id: "all", t: "همه" }, { id: "baby", t: "نوزاد" }, { id: "mother", t: "مادر" }]} /></div>}
      <div className="mt-3">
        {list.map((t) => (
          <Fold key={t.id} open={t.id === param} title={t.title} sub={t.who === "mother" ? "برای مادر" : "برای نوزاد"}>
            <div className="grid gap-5 md:grid-cols-2">
              <div><h3 className="font-bold text-saffron">در سنت</h3><p>{t.old}</p></div>
              <div><h3 className="font-bold text-teal">پژوهش امروز</h3><p>{t.now}</p></div>
            </div>
            {t.how && <p className={cn("mt-4 rounded-2xl px-4 py-3", VC[t.v].split(" ")[0])}><b>{t.v === "ok" ? "روش درست: " : "اگر انجام می‌دهید: "}</b>{t.how}</p>}
            <Refs ids={t.src} />
          </Fold>
        ))}
      </div>
    </div>
  );
}

/* ───────── سلامت مادر ───────── */
export function Mother() {
  const { state, set, baby, toast } = useApp();
  const [quiz, setQuiz] = useState(false);
  const [ans, setAns] = useState<(number | undefined)[]>([]);
  const [i, setI] = useState(0);
  const [res, setRes] = useState<{ score: number; harm: boolean } | null>(null);
  const open = () => { setAns([]); setI(0); setRes(null); setQuiz(true); };
  const answer = (v: number) => {
    const a = [...ans]; a[i] = v; setAns(a);
    if (i < EPDS_Q.length - 1) return setI(i + 1);
    const score = a.reduce<number>((s, x) => s + (x ?? 0), 0);
    const harm = (a[9] ?? 0) > 0;
    setRes({ score, harm });
    set((s) => ({ ...s, epds: [...s.epds, { id: uid(), date: todayISO(), score, selfHarm: harm }] }));
  };
  const read = (n: number) => (n >= 13 ? "احتمال افسردگی زیاد است" : n >= 10 ? "احتمال افسردگی هست" : "نشانهٔ روشنی از افسردگی نیست");
  return (
    <div>
      <PageHead title="سلامت مادر" lead={baby.mother ? `${baby.mother} عزیز، مراقبت از شما بخشی از مراقبت از ${baby.name} است.` : "مراقبت از مادر، بخشی از مراقبت نوزاد است."} />
      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>{MOM.map((m, k) => (
          <Fold key={m.id} title={m.title} sub={m.when} open={k === 0}>
            <ul className="list-disc space-y-1 pr-5 marker:text-saffron-fill">{m.list.map((x) => <li key={x}>{x}</li>)}</ul>
            {m.warn && <div className="mt-3"><Callout tone="warn">{m.warn}</Callout></div>}
          </Fold>))}
        </div>
        <div className="space-y-6">
          <section className="rounded-3xl bg-[#0e1f3d] p-6 text-white">
            <h2 className="text-xl font-black">حال دلتان چطور است؟</h2>
            <p className="mt-1 text-white/85">پرسش‌نامهٔ ادینبورگ، ده پرسش دربارهٔ هفت روز گذشته. از هر هفت مادر یک نفر افسردگی پس از زایمان را تجربه می‌کند؛ درمان دارد و تقصیر شما نیست.</p>
            <Btn className="mt-4 bg-[#f0b445] text-[#14243d]" onClick={open}>شروع پرسش‌نامه</Btn>
            {state.epds.length > 0 && <ul className="mt-4 divide-y divide-white/15 border-t border-white/15">{[...state.epds].reverse().slice(0, 5).map((e) => <li key={e.id} className="flex items-center justify-between gap-2 py-2 text-[0.95rem]"><span>{fmtDate(e.date)}</span><span>{fa(`${e.score} از ۳۰`)}</span><button type="button" className="min-h-[36px] text-white/70 underline underline-offset-4" onClick={() => { set((s) => ({ ...s, epds: s.epds.filter((x) => x.id !== e.id) })); toast("نتیجه حذف شد"); }}>حذف</button></li>)}</ul>}
          </section>
          <Callout tone="warn" title="همین حالا کمک بگیرید"><ul className="list-disc pr-4">{MOM_RED.map((x) => <li key={x}>{x}</li>)}</ul>
            <div className="mt-2 flex flex-wrap gap-2">{[["115", "اورژانس"], ["4030", "وزارت بهداشت"], ["1480", "صدای مشاور"]].map(([n, t]) => <a key={n} href={`tel:${n}`} className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-surface px-3 font-bold text-anar"><Phone size={16} />{t} {fa(n)}</a>)}</div>
          </Callout>
          <section><h2 className="font-black">غم زودگذر یا افسردگی؟</h2><p>گریه و زودرنجی در روز ۳ تا ۱۴ در بیشتر مادران پیش می‌آید و خودبه‌خود می‌رود. اگر بیش از دو هفته ماند، لذت و خواب را گرفت یا کنار آمدن را ناممکن کرد، وقت کمک حرفه‌ای است. بسیاری از داروهای افسردگی با شیردهی سازگارند.</p></section>
        </div>
      </div>
      <Refs ids={["epds", "moh", "who-pnc", "abm"]} />
      {quiz && (
        <Sheet title="پرسش‌نامهٔ ادینبورگ" onClose={() => setQuiz(false)}>
          {!res ? (
            <div>
              <p className="text-sm text-muted">{fa(`پرسش ${i + 1} از ۱۰`)}، در هفت روز گذشته:</p>
              <p className="my-4 text-xl font-bold leading-relaxed">{EPDS_Q[i].q}</p>
              <div className="space-y-2">{EPDS_Q[i].o.map(([t, v]) => <button key={t} type="button" onClick={() => answer(v)} className={cn("min-h-[50px] w-full rounded-xl border-[1.5px] px-4 text-right font-medium", ans[i] === v ? "border-teal bg-teal-soft" : "border-line hover:border-teal")}>{t}</button>)}</div>
              {i > 0 && <Btn variant="ghost" size="sm" className="mt-3" onClick={() => setI(i - 1)}>پرسش قبل</Btn>}
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-center"><b className="block text-5xl font-black text-teal">{fa(res.score)}</b><span className="text-muted">از ۳۰</span></p>
              <h3 className="text-center text-xl font-black">{read(res.score)}</h3>
              {res.harm && <Callout tone="warn" title="تنها نمانید">گفته‌اید فکر آسیب به خود به سراغتان آمده است. همین حالا به یک نفر که به او اعتماد دارید بگویید و با ۱۱۵، ۱۲۳ یا ۱۴۸۰ تماس بگیرید. این فکرها با درمان از بین می‌روند.</Callout>}
              <p>{res.score >= 10 ? "این عدد تشخیص نیست، اما می‌گوید در چند روز آینده با پزشک، روان‌پزشک یا مراقب سلامت حرف بزنید و همین نتیجه را نشان دهید." : "اگر حالتان بد است، به عدد اکتفا نکنید و کمک بگیرید. دو هفتهٔ دیگر دوباره پر کنید."}</p>
              <Btn className="w-full" onClick={() => setQuiz(false)}>بستن</Btn>
            </div>
          )}
        </Sheet>
      )}
    </div>
  );
}
