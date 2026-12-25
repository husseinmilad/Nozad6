import { describe, expect, it } from "vitest";
import { atTime } from "./jalali";
import { readBackup, sanitizeState, sumDay, type Log } from "./store";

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

describe("sanitizeState / readBackup", () => {
  it("رکوردهای خراب را حذف و فیلدهای نامعتبر را پیش‌فرض می‌کند", () => {
    const s = sanitizeState({
      babies: [
        { id: "b1", name: "سارا", sex: "پسر؟", birthDate: "2026-01-01", gestWeeks: "چهل", feeding: "??? " },
        { name: "بی‌شناسه", birthDate: "2026-01-01" },
        "خراب",
      ],
      logs: [{ id: "l1", babyId: "b1", type: "bottle", at: 5 }, { id: "l2", babyId: "b1" }],
      growth: null,
      timers: [{ kind: "breast", babyId: "b1", startedAt: 1 }, { kind: "run", babyId: "b1", startedAt: 1 }],
      settings: { theme: "neon", fontScale: 99, notifications: true, lastBackup: "2026-01-02" },
      activeId: "ghost",
    });
    expect(s.babies).toHaveLength(1);
    expect(s.babies[0]).toMatchObject({ sex: "girl", gestWeeks: 39, feeding: "breast" });
    expect(s.logs).toHaveLength(1);
    expect(s.growth).toEqual([]);
    expect(s.timers).toHaveLength(1);
    expect(s.settings).toMatchObject({ theme: "auto", fontScale: 1, notifications: true, lastBackup: "2026-01-02" });
    expect(s.activeId).toBe("b1");
  });

  it("فایل غیرِگهواره را رد می‌کند و فایل سالم را می‌خواند", async () => {
    const bad = new File([JSON.stringify({ hello: 1 })], "x.json", { type: "application/json" });
    await expect(readBackup(bad)).rejects.toThrow();
    const good = new File([JSON.stringify({ babies: [{ id: "b1", name: "س", birthDate: "2026-01-01" }], logs: [], settings: { notifications: true } })], "g.json", { type: "application/json" });
    const s = await readBackup(good);
    expect(s.babies[0].name).toBe("س");
    expect(s.settings.notifications).toBe(true);
  });
});

describe("sanitizeState — یادآور هوشمند و پروندهٔ پزشکی", () => {
  const raw = {
    babies: [{ id: "b1", name: "سارا", sex: "girl", birthDate: "2026-01-01", gestWeeks: 39, feeding: "breast" }],
    customReminders: [
      { id: "r1", babyId: "b1", title: "قطرهٔ آهن", kind: "drop", date: "2026-01-02", time: "08:00", repeat: "daily", doneDates: ["2026-01-02"] },
      { id: "r2", babyId: "b1", title: "خراب", kind: "zzz", date: "2026-01-02", repeat: "daily", doneDates: [] },
      { id: "r3", babyId: "b1", title: "بدون ساعت", kind: "med", date: "2026-06-01", time: "9am", repeat: "wrong", doneDates: "x" },
    ],
    medical: [
      { id: "m1", babyId: "b1", kind: "jaundice", date: "2026-01-04", title: "بیلی‌روبین", value: "12.4", unit: "mg/dL", result: "abnormal" },
      { id: "m2", babyId: "b1", kind: "zzz", date: "2026-01-04", title: "خراب" },
    ],
    settings: { reminderHour: "25:99" },
  };
  it("رکورد معتبر را نگه می‌دارد، ساعت و تکرار خراب را پیش‌فرض می‌کند و نوع نامعتبر را به مراقبت برمی‌گرداند", () => {
    const s = sanitizeState(raw);
    expect(s.customReminders).toHaveLength(3);
    expect(s.customReminders[0]).toMatchObject({ time: "08:00", repeat: "daily", doneDates: ["2026-01-02"] });
    expect(s.customReminders[1].kind).toBe("care");
    expect(s.customReminders[2].time).toBeUndefined();
    expect(s.customReminders[2].repeat).toBe("none");
    expect(s.customReminders[2].doneDates).toEqual([]);
    expect(s.medical).toHaveLength(2);
    expect(s.medical[0]).toMatchObject({ kind: "jaundice", value: "12.4", result: "abnormal" });
    expect(s.medical[1].kind).toBe("note");
    expect(s.settings.reminderHour).toBeUndefined();
  });
  it("عکس قدیمیِ خاطره به photos منتقل می‌شود", () => {
    const s = sanitizeState({ ...raw, memories: [{ id: "x1", babyId: "b1", title: "تولد", date: "2026-01-01", photo: "data:image/jpeg;base64,AAA" }] });
    expect((s.memories[0] as { photos?: string[] }).photos).toEqual(["data:image/jpeg;base64,AAA"]);
  });
});
