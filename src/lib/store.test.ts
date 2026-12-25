import { describe, expect, it } from "vitest";
import { atTime } from "./jalali";
import { sumDay, type Log } from "./store";

const log = (p: Partial<Log>): Log => ({ id: Math.random().toString(36).slice(2), babyId: "b1", type: "note", at: 0, ...p });

describe("sumDay", () => {
  const day = "2026-03-10";
  const logs: Log[] = [
    log({ type: "breast", at: atTime(day, "08:00"), left: 10 * 60000, right: 5 * 60000 }),
    log({ type: "bottle", at: atTime(day, "11:00"), ml: 120 }),
    log({ type: "pump", at: atTime(day, "12:00"), ml: 80 }),
    log({ type: "diaper", at: atTime(day, "09:00"), wet: true, dirty: true }),
    log({ type: "tummy", at: atTime(day, "10:00"), end: atTime(day, "10:10") }),
    // خواب از شب قبل تا ۰۲:۳۰ امروز ادامه دارد؛ فقط سهم امروز شمرده می‌شود
    log({ type: "sleep", at: atTime("2026-03-09", "23:00"), end: atTime(day, "02:30") }),
    // نوزاد دیگر و روز دیگر نباید شمرده شوند
    log({ babyId: "b2", type: "bottle", at: atTime(day, "11:00"), ml: 999 }),
    log({ type: "pump", at: atTime("2026-03-11", "12:00"), ml: 999 }),
  ];

  it("شیر، دوشیدن و پوشک را درست جمع می‌زند", () => {
    const s = sumDay(logs, "b1", day);
    expect(s.feeds).toBe(2); // پستان + شیشه؛ دوشیدن نوبت شیر خوردن نیست
    expect(s.breastMs).toBe(15 * 60000);
    expect(s.ml).toBe(120);
    expect(s.pumpMl).toBe(80);
    expect(s.wet).toBe(1);
    expect(s.dirty).toBe(1);
    expect(s.tummyMs).toBe(10 * 60000);
  });

  it("خوابِ عبوری از نیمه‌شب را به دو روز تقسیم می‌کند", () => {
    expect(sumDay(logs, "b1", day).sleepMs).toBe(150 * 60000);
    expect(sumDay(logs, "b1", "2026-03-09").sleepMs).toBe(60 * 60000);
  });
});
