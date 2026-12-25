import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, Check, ChevronLeft, ChevronRight, CircleAlert, ExternalLink, Info, X } from "lucide-react";
import { cn } from "@/utils/cn";
import { addJMonths, fa, fmtDate, fromJ, J_MONTHS, J_WEEKDAYS, J_WEEKDAYS_SHORT, jMonthLen, toEn, toJ, todayISO, weekdayIndex, type ISO } from "@/lib/jalali";
import { SOURCES } from "@/data/sources";

/* ───────── دکمه ───────── */
type Variant = "solid" | "soft" | "line" | "ghost" | "danger";
const V: Record<Variant, string> = {
  solid: "bg-teal text-on-solid hover:brightness-110",
  soft: "bg-teal-soft text-teal hover:brightness-95 dark:hover:brightness-125",
  line: "border-[1.5px] border-line bg-surface text-ink hover:border-muted",
  ghost: "text-ink hover:bg-sunken",
  danger: "bg-anar text-on-solid hover:brightness-110",
};
export function Btn({ variant = "solid", size = "md", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "icon" }) {
  return (
    <button
      type="button"
      {...p}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-bold transition active:translate-y-px disabled:pointer-events-none disabled:opacity-45",
        size === "md" && "min-h-[46px] px-5",
        size === "sm" && "min-h-[38px] px-3.5 text-sm",
        size === "icon" && "h-11 w-11 shrink-0",
        V[variant], className,
      )}
    />
  );
}

/* ───────── سرصفحه ───────── */
export function PageHead({ title, lead, children }: { title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="text-[1.65rem] font-black sm:text-3xl">{title}</h1>
        {lead && <p className="mt-1.5 text-muted">{lead}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

/* ───────── زبانه‌ها ───────── */
export function Tabs<T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: { id: T; t: ReactNode }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="no-bar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
      {items.map((i) => (
        <button
          key={i.id} role="tab" type="button" aria-selected={value === i.id} onClick={() => onChange(i.id)}
          className={cn("min-h-[42px] shrink-0 whitespace-nowrap rounded-full px-4 text-[0.95rem] font-medium transition",
            value === i.id ? "bg-ink text-bg" : "bg-sunken text-ink hover:brightness-95 dark:hover:brightness-125")}
        >{i.t}</button>
      ))}
    </div>
  );
}

/* ───────── پنجره ───────── */
export function Sheet({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  return createPortal(
    <dialog
      ref={ref} aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); e.stopPropagation(); onClose(); }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}
      className={cn("anim-sheet m-0 mt-auto w-full max-w-none bg-transparent p-0 text-ink backdrop:bg-[#07101f]/60 sm:m-auto", wide ? "sm:max-w-3xl" : "sm:max-w-lg")}
    >
      <div className="scroll-thin max-h-[88dvh] overflow-y-auto rounded-t-3xl bg-surface pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-3xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3">
          <h2 id={id} className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="بستن" className="grid h-10 w-10 place-items-center rounded-full hover:bg-sunken"><X size={20} /></button>
        </div>
        <div className="px-5 pt-4">{children}</div>
      </div>
    </dialog>,
    document.body,
  );
}

/* ───────── فیلدها ───────── */
export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[0.82rem] text-muted">{hint}</span>}
    </label>
  );
}

/** ورودی عدد که رقم فارسی و لاتین را می‌پذیرد */
export function NumInput({ value, onChange, placeholder, unit, label }: { value: number | undefined; onChange: (v: number | undefined) => void; placeholder?: string; unit?: string; label?: string }) {
  const [txt, setTxt] = useState(value === undefined ? "" : fa(value));
  const last = useRef(value);
  useEffect(() => {
    if (value !== last.current) {
      last.current = value;
      setTxt(value === undefined ? "" : fa(value));
    }
  }, [value]);
  return (
    <span className="relative block">
      <input
        inputMode="decimal" className={cn("field", unit && "pl-20")} value={txt} aria-label={label}
        placeholder={placeholder && fa(placeholder)}
        onChange={(e) => {
          const clean = toEn(e.target.value).replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");
          setTxt(fa(clean).replace(".", "٫"));
          const n = clean === "" || clean === "." ? undefined : Number(clean);
          last.current = n;
          onChange(n);
        }}
      />
      {unit && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">{unit}</span>}
    </span>
  );
}

export function Choice<T extends string>({ value, onChange, items, label }: { value: T | undefined; onChange: (v: T) => void; items: { id: T; t: ReactNode }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {items.map((i) => (
        <button key={i.id} type="button" role="radio" aria-checked={value === i.id} onClick={() => onChange(i.id)}
          className={cn("min-h-[44px] flex-1 whitespace-nowrap rounded-xl border-[1.5px] px-3.5 font-medium transition",
            value === i.id ? "border-teal bg-teal-soft text-teal" : "border-line bg-surface hover:border-muted")}>
          {i.t}
        </button>
      ))}
    </div>
  );
}

export function TimeField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [h, m] = value.split(":");
  const opts = (n: number) => Array.from({ length: n }, (_, i) => String(i).padStart(2, "0"));
  return (
    <span dir="ltr" className="flex items-center gap-1.5">
      <select aria-label="ساعت" className="field text-center" value={h} onChange={(e) => onChange(`${e.target.value}:${m}`)}>
        {opts(24).map((x) => <option key={x} value={x}>{fa(x)}</option>)}
      </select>
      <b>:</b>
      <select aria-label="دقیقه" className="field text-center" value={m} onChange={(e) => onChange(`${h}:${e.target.value}`)}>
        {opts(60).map((x) => <option key={x} value={x}>{fa(x)}</option>)}
      </select>
    </span>
  );
}

/* ───────── تقویم شمسی ───────── */
export function DateField({ value, onChange, min, max, label = "تاریخ" }: { value: ISO; onChange: (v: ISO) => void; min?: ISO; max?: ISO; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-label={`${label}: ${fmtDate(value, "full")}`} onClick={(e) => { e.preventDefault(); setOpen(true); }} className="field flex items-center justify-between gap-2 text-right">
        <span>{fmtDate(value, "long")}</span>
        <CalendarDays size={18} className="shrink-0 text-muted" />
      </button>
      {open && (
        <Sheet title={label} onClose={() => setOpen(false)}>
          <Calendar value={value} min={min} max={max} onPick={(v) => { onChange(v); setOpen(false); }} />
        </Sheet>
      )}
    </>
  );
}

export function Calendar({ value, onPick, min, max, marks }: { value: ISO; onPick: (v: ISO) => void; min?: ISO; max?: ISO; marks?: Record<ISO, string> }) {
  const [view, setView] = useState<ISO>(value);
  const { jy, jm } = toJ(view);
  const first = fromJ(jy, jm, 1);
  const pad = weekdayIndex(first);
  const len = jMonthLen(jy, jm);
  const today = todayISO();
  const years = Array.from({ length: 7 }, (_, i) => toJ(today).jy - 4 + i);
  if (!years.includes(jy)) years.unshift(jy);
  const jump = (y: number, m: number) => setView(fromJ(y, m, 1));
  return (
    <div className="pb-2">
      <div className="mb-3 flex items-center gap-2">
        <button type="button" aria-label="ماه قبل" onClick={() => setView(addJMonths(first, -1))} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl hover:bg-sunken"><ChevronRight size={20} /></button>
        <select aria-label="ماه" className="field" value={jm} onChange={(e) => jump(jy, +e.target.value)}>
          {J_MONTHS.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
        </select>
        <select aria-label="سال" className="field" value={jy} onChange={(e) => jump(+e.target.value, jm)}>
          {years.map((y) => <option key={y} value={y}>{fa(y)}</option>)}
        </select>
        <button type="button" aria-label="ماه بعد" onClick={() => setView(addJMonths(first, 1))} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl hover:bg-sunken"><ChevronLeft size={20} /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {J_WEEKDAYS_SHORT.map((d, i) => <abbr key={d + i} title={J_WEEKDAYS[i]} className={cn("py-1 text-sm no-underline", i === 6 ? "text-anar" : "text-muted")}>{d}</abbr>)}
        {Array.from({ length: pad }, (_, i) => <span key={`p${i}`} />)}
        {Array.from({ length: len }, (_, i) => {
          const iso = fromJ(jy, jm, i + 1);
          const off = (min && iso < min) || (max && iso > max);
          const sel = iso === value;
          return (
            <button key={iso} type="button" disabled={!!off} aria-label={fmtDate(iso, "full")} aria-pressed={sel} onClick={() => onPick(iso)}
              className={cn("relative grid aspect-square min-h-[40px] place-items-center rounded-xl font-medium transition",
                sel ? "bg-teal text-on-solid" : "hover:bg-sunken", iso === today && !sel && "ring-2 ring-inset ring-saffron-fill",
                (pad + i) % 7 === 6 && !sel && "text-anar", off && "opacity-30")}>
              {fa(i + 1)}
              {marks?.[iso] && <i className={cn("absolute bottom-1 h-1.5 w-1.5 rounded-full", marks[iso])} />}
            </button>
          );
        })}
      </div>
      {(!max || today <= max) && (!min || today >= min) && <Btn variant="soft" size="sm" className="mt-3 w-full" onClick={() => { setView(today); onPick(today); }}>امروز، {fmtDate(today, "short")}</Btn>}
    </div>
  );
}

/* ───────── یادداشت‌های برجسته ───────── */
export function Callout({ tone = "info", children, title }: { tone?: "info" | "warn" | "good"; children: ReactNode; title?: string }) {
  const c = { info: "bg-lapis-soft", warn: "bg-anar-soft", good: "bg-leaf-soft" }[tone];
  const ic = { info: "text-lapis", warn: "text-anar", good: "text-leaf" }[tone];
  const I = tone === "warn" ? CircleAlert : tone === "good" ? Check : Info;
  return (
    <div className={cn("flex gap-3 rounded-2xl px-4 py-3", c)}>
      <I size={20} className={cn("mt-1 shrink-0", ic)} aria-hidden />
      <div className="min-w-0">{title && <b className={cn("block", ic)}>{title}</b>}{children}</div>
    </div>
  );
}

export function Refs({ ids }: { ids: string[] }) {
  return (
    <p className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-line pt-3 text-sm text-muted">
      <span className="font-bold">منبع:</span>
      {ids.map((id) => {
        const s = SOURCES[id];
        if (!s) return null;
        const t = `${s.t}، ${s.o}`;
        return s.u
          ? <a key={id} href={s.u} target="_blank" rel="noreferrer" className="inline-flex items-baseline gap-1 underline decoration-line underline-offset-4 hover:text-teal hover:decoration-teal">{t}<ExternalLink size={12} className="self-center" aria-label="(در پنجرهٔ تازه)" /></a>
          : <span key={id}>{t}</span>;
      })}
    </p>
  );
}

/* ───────── ردیف قابل تیک ───────── */
export function CheckRow({ on, onToggle, title, sub, right, keep }: { keep?: boolean; on: boolean; onToggle: () => void; title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <button type="button" role="checkbox" aria-checked={on} onClick={onToggle} className="group flex min-w-0 flex-1 items-start gap-3 text-right">
        <span className={cn("mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border-2 transition", on ? "border-teal bg-teal text-on-solid" : "border-line bg-surface group-hover:border-teal")}>{on && <Check size={17} strokeWidth={3} className="anim-pop" />}</span>
        <span className="min-w-0">
          <span className={cn("block font-medium", on && !keep && "text-muted line-through decoration-1")}>{title}</span>
          {sub && <span className="block text-[0.9rem] text-muted">{sub}</span>}
        </span>
      </button>
      {right}
    </div>
  );
}

export function Bar({ value, tone = "bg-teal", label }: { value: number; tone?: string; label: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} className="h-2.5 overflow-hidden rounded-full bg-sunken">
      <div className={cn("h-full rounded-full transition-[width] duration-500", tone)} style={{ width: `${v}%` }} />
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-line px-6 py-10 text-center">
      <p className="font-bold">{title}</p>
      {children && <div className="mt-1 text-muted">{children}</div>}
    </div>
  );
}

export function Fold({ title, sub, children, open, id }: { title: ReactNode; sub?: ReactNode; children: ReactNode; open?: boolean; id?: string }) {
  return (
    <details id={id} open={open} className="group border-b border-line last:border-0">
      <summary className="flex list-none items-center gap-3 py-3.5 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1"><b className="block">{title}</b>{sub && <span className="block text-[0.9rem] text-muted">{sub}</span>}</span>
        <ChevronLeft size={20} className="shrink-0 text-muted transition group-open:-rotate-90" />
      </summary>
      <div className="pb-5">{children}</div>
    </details>
  );
}
