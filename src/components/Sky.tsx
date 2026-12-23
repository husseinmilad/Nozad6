import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/utils/cn";
import { fa } from "@/lib/jalali";

export type Phase = "night" | "dawn" | "day" | "dusk";
export const phaseOf = (h: number): Phase => (h >= 5 && h < 8 ? "dawn" : h >= 8 && h < 17 ? "day" : h >= 17 && h < 20 ? "dusk" : "night");
const SKY: Record<Phase, string> = {
  night: "linear-gradient(180deg,#0a1730 0%,#122c57 62%,#1d4a72 100%)",
  dawn: "linear-gradient(180deg,#17305c 0%,#3d4f7e 48%,#a8566a 86%,#d98a62 100%)",
  day: "linear-gradient(180deg,#0b4a66 0%,#0f6c7c 60%,#2a8f8f 100%)",
  dusk: "linear-gradient(180deg,#14264d 0%,#34406f 45%,#8d3f5c 85%,#c06a50 100%)",
};
const VAX_WEEKS: Record<number, string> = { 1: "تولد", 9: "واکسن دو ماهگی", 18: "واکسن چهار ماهگی", 26: "واکسن شش ماهگی" };

const useNarrow = () => {
  const [n, setN] = useState(() => window.matchMedia("(max-width: 760px)").matches);
  useEffect(() => {
    const m = window.matchMedia("(max-width: 760px)");
    const f = () => setN(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return n;
};

/** ستارهٔ هشت‌پر (خاتم) */
const khatam = (r: number) => {
  const p: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI / 8) * i;
    const q = i % 2 ? r * 0.72 : r;
    p.push(`${(Math.sin(a) * q).toFixed(2)},${(-Math.cos(a) * q).toFixed(2)}`);
  }
  return p.join(" ");
};

export function Cradle() {
  return (
    <g>
      <path d="M0 0 L-43 33 M0 0 L43 33" stroke="#f0b445" strokeWidth="1.4" opacity="0.75" fill="none" />
      {/* نوزاد */}
      <g>
        <path d="M-36 45 C-34 30 -6 27 14 34 C20 38 18 52 8 57 C-10 62 -32 58 -36 45Z" fill="#fff6e6" />
        <path d="M-22 34 C-15 43 -13 50 -16 58 M-6 30.5 C1 40 3 49 0 58" stroke="#1f9e9a" strokeWidth="1.6" fill="none" opacity="0.75" />
        <circle cx="23" cy="36" r="12.5" fill="#f3c7a6" />
        <path d="M11 33 C12 21 32 18 36 33 C28 28.500 18 28.500 11 33Z" fill="#e2708a" />
        <circle cx="25" cy="19.500" r="3" fill="#fff6e6" />
        <path d="M16.500 37.500 q2.400 2.200 4.800 0 M25.500 37.500 q2.400 2.200 4.800 0" stroke="#5b3a2c" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        <path d="M21.500 43 q1.900 1.500 3.800 0" stroke="#a8513f" strokeWidth="1.200" fill="none" strokeLinecap="round" />
        <circle cx="16" cy="41" r="2" fill="#e2708a" opacity="0.45" /><circle cx="30.500" cy="41" r="2" fill="#e2708a" opacity="0.45" />
      </g>
      {/* هلال */}
      <path d="M-47 30 C-46 84 46 84 47 30 C34 60 -34 60 -47 30Z" fill="#f0b445" />
      <path d="M-40 47 C-28 74 28 74 40 47 C26 64 -26 64 -40 47Z" fill="#ffd98a" opacity="0.6" />
      <path d="M-24 66.500 l3 -3 3 3 -3 3Z M-3 70 l3 -3 3 3 -3 3Z M18 66.500 l3 -3 3 3 -3 3Z" fill="#b97a12" opacity="0.7" />
    </g>
  );
}

export function Sky({ current, selected, onSelect, hour, children }: { current: number; selected: number; onSelect: (w: number) => void; hour: number; children: React.ReactNode }) {
  const narrow = useNarrow();
  const ref = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState(false);
  const phase = phaseOf(hour);
  const g = narrow ? { W: 380, H: 224, pad: 40, base: 136, rise: 100, k: 0.8 } : { W: 1000, H: 372, pad: 66, base: 236, rise: 190, k: 1.18 };

  const pts = useMemo(() => Array.from({ length: 26 }, (_, i) => {
    const t = i / 25;
    return { w: i + 1, x: g.W - g.pad - t * (g.W - 2 * g.pad), y: g.base - g.rise * 4 * t * (1 - t) };
  }), [g.W, g.pad, g.base, g.rise]);

  const dust = useMemo(() => Array.from({ length: narrow ? 26 : 60 }, (_, i) => ({ x: Math.abs((Math.sin(i * 12.9898 + 1) * 43758.5453) % 1) * g.W, y: Math.abs((Math.sin(i * 78.233 + 2) * 12543.123) % 1) * g.H * 0.85, r: 0.5 + ((i * 13) % 10) / 9, d: (i % 7) * 0.7 })), [narrow, g.W, g.H]);

  const pick = (e: PointerEvent) => {
    const b = ref.current!.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * g.W;
    const t = (g.W - g.pad - x) / (g.W - 2 * g.pad);
    onSelect(Math.max(1, Math.min(26, Math.round(t * 25) + 1)));
  };
  const key = (e: KeyboardEvent) => {
    const step = { ArrowLeft: 1, ArrowUp: 1, ArrowRight: -1, ArrowDown: -1 }[e.key];
    if (step) { e.preventDefault(); onSelect(Math.max(1, Math.min(26, selected + step))); }
    if (e.key === "Home") { e.preventDefault(); onSelect(1); }
    if (e.key === "End") { e.preventDefault(); onSelect(26); }
  };
  const p = pts[selected - 1];

  return (
    <section className="relative overflow-hidden rounded-[28px] text-white" style={{ background: SKY[phase] }}>
      <svg
        ref={ref} viewBox={`0 0 ${g.W} ${g.H}`} className="block w-full scroll-mt-20 touch-pan-y select-none" role="slider" tabIndex={0}
        aria-label="انتخاب هفته" aria-valuemin={1} aria-valuemax={26} aria-valuenow={selected} aria-valuetext={fa(`هفتهٔ ${selected}`)}
        onKeyDown={key}
        onPointerDown={(e) => { setDrag(true); e.currentTarget.setPointerCapture(e.pointerId); pick(e); }}
        onPointerMove={(e) => drag && pick(e)} onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)}
        style={{ cursor: drag ? "grabbing" : "pointer" }}
      >
        <g fill="#fff">
          {dust.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} className={i % 3 ? undefined : "anim-twinkle"} style={{ animationDelay: `${s.d}s` }} opacity={phase === "day" ? 0.16 : 0.42} />)}
        </g>
        {/* ابرهای اَبری ایرانی */}
        <g fill="none" stroke="#8fe0da" strokeWidth={narrow ? 1.2 : 1.8} opacity="0.32" strokeLinecap="round" transform={`translate(0 ${g.H - (narrow ? 34 : 50)}) scale(${narrow ? 0.55 : 1})`}>
          <path d="M-10 40 C20 40 24 14 48 14 C70 14 72 36 56 36 C46 36 46 24 56 25 M48 14 C58 -8 96 -8 100 16 C122 6 140 26 124 38 C116 43 108 36 114 30 M124 38 C160 44 190 34 214 42" />
          <path d="M700 42 C730 36 744 44 760 36 C742 24 758 4 780 14 C788 -10 826 -8 832 14 C852 10 862 30 848 36 C838 40 832 30 840 27 M848 36 C890 44 950 34 1010 42" />
        </g>
        <path d={`M${pts.map((q) => `${q.x} ${q.y}`).join(" L")}`} fill="none" stroke="#fff" strokeOpacity="0.22" strokeWidth="1.2" strokeDasharray="1 7" strokeLinecap="round" />
        {pts.map((q) => {
          const past = q.w <= current;
          const vax = VAX_WEEKS[q.w];
          return (
            <g key={q.w} transform={`translate(${q.x} ${q.y})`}>
              {vax
                ? <polygon points={khatam(narrow ? 7 : 11)} fill={past ? "#55c7c3" : "none"} stroke="#55c7c3" strokeWidth="1.6" />
                : <circle r={past ? (narrow ? 3.2 : 4.6) : narrow ? 2.2 : 3} fill={past ? "#f0b445" : "#fff"} opacity={past ? 1 : 0.5} />}
              {q.w === current && <circle r={narrow ? 9 : 14} fill="none" stroke="#f0b445" strokeWidth="1.5" />}
              {vax && !narrow && q.w !== selected && <text y={q.w === 1 || q.w === 26 ? 32 : -20} textAnchor="middle" fill="#d9f3f1" fontSize="14">{vax}</text>}
            </g>
          );
        })}
        <g style={{ transform: `translate(${p.x}px, ${p.y}px) scale(${g.k})`, transition: drag ? "none" : "transform .45s cubic-bezier(.3,.9,.3,1)" }}>
          <g className="anim-sway"><Cradle /></g>
        </g>
      </svg>
      <div className={cn("text-center", narrow ? "relative px-5 pb-6" : "pointer-events-none absolute inset-x-0 bottom-7 mx-auto max-w-[520px]")}>{children}</div>
    </section>
  );
}
