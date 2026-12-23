/** صداهای آرامش‌بخش؛ همگی در خود دستگاه ساخته می‌شوند و به اینترنت نیاز ندارند. */
export type SoundId = "womb" | "shush" | "rain" | "waves" | "brown" | "fan";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let stopFns: (() => void)[] = [];

const noiseBuffer = (c: AudioContext, brown: boolean): AudioBuffer => {
  const len = c.sampleRate * 6;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.2;
    } else d[i] = w * 0.6;
  }
  // محو کردن درز حلقه
  const f = Math.floor(c.sampleRate * 0.05);
  for (let i = 0; i < f; i++) d[i] = d[i] * (i / f) + d[len - f + i] * (1 - i / f);
  return buf;
};

const noise = (c: AudioContext, out: AudioNode, o: { brown?: boolean; type: BiquadFilterType; freq: number; q?: number; gain: number; lfo?: { hz: number; depth: number } }) => {
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, !!o.brown);
  src.loop = true;
  const f = c.createBiquadFilter();
  f.type = o.type;
  f.frequency.value = o.freq;
  f.Q.value = o.q ?? 0.7;
  const g = c.createGain();
  g.gain.value = o.gain;
  src.connect(f).connect(g).connect(out);
  src.start();
  stopFns.push(() => src.stop());
  if (o.lfo) {
    const l = c.createOscillator();
    const lg = c.createGain();
    l.frequency.value = o.lfo.hz;
    lg.gain.value = o.lfo.depth;
    l.connect(lg).connect(g.gain);
    l.start();
    stopFns.push(() => l.stop());
  }
};

const heartbeat = (c: AudioContext, out: AudioNode) => {
  const beat = (t: number, vol: number) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(62, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.14);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.25);
  };
  let next = c.currentTime + 0.1;
  const id = window.setInterval(() => {
    while (next < c.currentTime + 1.5) {
      beat(next, 0.9);
      beat(next + 0.28, 0.55);
      next += 0.86;
    }
  }, 400);
  stopFns.push(() => window.clearInterval(id));
};

export const stopSound = () => {
  const c = ctx;
  const m = master;
  const fns = stopFns;
  stopFns = [];
  if (!c || !m) return;
  m.gain.cancelScheduledValues(c.currentTime);
  m.gain.setTargetAtTime(0, c.currentTime, 0.25);
  window.setTimeout(() => {
    fns.forEach((f) => { try { f(); } catch { /* قبلاً متوقف شده */ } });
    m.disconnect();
  }, 1200);
  master = null;
};

export const setVolume = (v: number) => {
  if (ctx && master) master.gain.setTargetAtTime(v * 0.6, ctx.currentTime, 0.1);
};

export const playSound = (id: SoundId, volume: number) => {
  stopSound();
  ctx ??= new AudioContext();
  void ctx.resume();
  const c = ctx;
  const m = c.createGain();
  m.gain.value = 0;
  m.connect(c.destination);
  master = m;
  setVolume(volume);
  switch (id) {
    case "womb":
      noise(c, m, { brown: true, type: "lowpass", freq: 320, gain: 0.7, lfo: { hz: 0.22, depth: 0.18 } });
      heartbeat(c, m);
      break;
    case "shush":
      noise(c, m, { type: "bandpass", freq: 2600, q: 0.6, gain: 0.3, lfo: { hz: 0.75, depth: 0.24 } });
      break;
    case "rain":
      noise(c, m, { type: "highpass", freq: 1400, gain: 0.16 });
      noise(c, m, { brown: true, type: "lowpass", freq: 700, gain: 0.5 });
      break;
    case "waves":
      noise(c, m, { brown: true, type: "lowpass", freq: 900, gain: 0.75, lfo: { hz: 0.1, depth: 0.55 } });
      noise(c, m, { type: "highpass", freq: 2200, gain: 0.06, lfo: { hz: 0.1, depth: 0.05 } });
      break;
    case "brown":
      noise(c, m, { brown: true, type: "lowpass", freq: 1200, gain: 1 });
      break;
    case "fan":
      noise(c, m, { brown: true, type: "lowpass", freq: 480, gain: 0.9 });
      noise(c, m, { type: "bandpass", freq: 900, q: 0.8, gain: 0.09 });
      break;
  }
};
