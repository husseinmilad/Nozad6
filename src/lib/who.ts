/** استانداردهای رشد سازمان جهانی بهداشت (WHO Child Growth Standards 2006)، مقادیر LMS ماهانه */
export type Sex = "boy" | "girl";
export type Metric = "weight" | "length" | "head";
type LMS = [number, number, number];

const T: Record<Metric, Record<Sex, LMS[]>> = {
  weight: {
    boy: [[0.3487, 3.3464, 0.14602], [0.2297, 4.4709, 0.13395], [0.197, 5.5675, 0.12385], [0.1738, 6.3762, 0.11727], [0.1553, 7.0023, 0.11316], [0.1395, 7.5105, 0.1108], [0.1257, 7.934, 0.10958], [0.1134, 8.297, 0.10902]],
    girl: [[0.3809, 3.2322, 0.14171], [0.1714, 4.1873, 0.13724], [0.0962, 5.1282, 0.13], [0.0402, 5.8458, 0.12619], [-0.005, 6.4237, 0.12402], [-0.043, 6.8985, 0.12274], [-0.0756, 7.297, 0.12204], [-0.1039, 7.6422, 0.12178]],
  },
  length: {
    boy: [[1, 49.8842, 0.03795], [1, 54.7244, 0.03557], [1, 58.4249, 0.03424], [1, 61.4292, 0.03328], [1, 63.886, 0.03257], [1, 65.9026, 0.03204], [1, 67.6236, 0.03165]],
    girl: [[1, 49.1477, 0.0379], [1, 53.6872, 0.0364], [1, 57.0673, 0.03568], [1, 59.8029, 0.0352], [1, 62.0899, 0.03486], [1, 64.0301, 0.03463], [1, 65.7311, 0.03448]],
  },
  head: {
    boy: [[1, 34.4618, 0.03686], [1, 37.2759, 0.03133], [1, 39.1285, 0.02997], [1, 40.5135, 0.02918], [1, 41.6317, 0.02868], [1, 42.5576, 0.02837], [1, 43.3306, 0.02817]],
    girl: [[1, 33.8787, 0.03496], [1, 36.5463, 0.0321], [1, 38.2521, 0.03168], [1, 39.5328, 0.0314], [1, 40.5817, 0.03119], [1, 41.459, 0.03102], [1, 42.1995, 0.03087]],
  },
};

const lmsAt = (metric: Metric, sex: Sex, months: number): LMS => {
  const t = T[metric][sex];
  const x = Math.min(Math.max(months, 0), t.length - 1);
  const i = Math.min(Math.floor(x), t.length - 2);
  const f = x - i;
  return [0, 1, 2].map((k) => t[i][k] + (t[i + 1][k] - t[i][k]) * f) as LMS;
};

export const valueAtZ = (metric: Metric, sex: Sex, months: number, z: number): number => {
  const [L, M, S] = lmsAt(metric, sex, months);
  return Math.abs(L) < 1e-6 ? M * Math.exp(S * z) : M * Math.pow(1 + L * S * z, 1 / L);
};
export const zScore = (metric: Metric, sex: Sex, months: number, value: number): number => {
  const [L, M, S] = lmsAt(metric, sex, months);
  return Math.abs(L) < 1e-6 ? Math.log(value / M) / S : (Math.pow(value / M, L) - 1) / (L * S);
};
export const percentile = (z: number): number => {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return (z > 0 ? 1 - p : p) * 100;
};

/** آمار یک نقطهٔ رشد برای نمایش تعاملی نمودار: z و صدکِ همان اندازه در همان سن */
export const pointStats = (metric: Metric, sex: Sex, months: number, value: number): { z: number; percentile: number } => {
  const z = zScore(metric, sex, months, value);
  return { z, percentile: percentile(z) };
};

export const DAYS_PER_MONTH = 30.4375;
export const CURVES = [
  { z: -1.881, label: "۳" },
  { z: -1.036, label: "۱۵" },
  { z: 0, label: "۵۰" },
  { z: 1.036, label: "۸۵" },
  { z: 1.881, label: "۹۷" },
];
export const METRICS: Record<Metric, { title: string; unit: string; step: number; min: number; max: number }> = {
  weight: { title: "وزن", unit: "کیلوگرم", step: 1, min: 2, max: 10 },
  length: { title: "قد", unit: "سانتی‌متر", step: 5, min: 45, max: 75 },
  head: { title: "دور سر", unit: "سانتی‌متر", step: 2, min: 32, max: 46 },
};
