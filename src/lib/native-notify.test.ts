import { describe, expect, it } from "vitest";
import { VISITS } from "@/data/schedule";
import { atTime } from "./jalali";
import { buildSchedule, type ScheduleInput } from "./native-notify";
import type { Baby, CustomReminder } from "./store";

const baby: Baby = { id: "b1", name: "سارا", sex: "girl", birthDate: "2026-01-01", gestWeeks: 39, feeding: "breast" };
const NOW = new Date(atTime("2026-01-11", "08:00"));
const base = (p: Partial<ScheduleInput> = {}): ScheduleInput => ({
  baby, today: "2026-01-11", checks: {}, daily: {}, appts: [], epds: [], custom: [], ...p,
});
const onDay = (list: ReturnType<typeof buildSchedule>, d: string) =>
  list.filter((e) => new Date(atTime(d, "00:00")).toDateString() === e.at.toDateString());

describe("buildSchedule — اعلان زمان‌بندی‌شدهٔ نیتیو", () => {
  it("قطرهٔ آ+د را هر روز ساعت ۹ رزرو می‌کند، روزِ تیک‌خورده را نه؛ آهن قبل از شش‌ماهگی نیست", () => {
    const list = buildSchedule(base(), NOW);
    const vits = list.filter((e) => e.title.includes("آ+د"));
    expect(vits.length).toBe(7);
    expect(vits[0].at.getTime()).toBe(atTime("2026-01-11", "09:00"));
    expect(list.some((e) => e.title.includes("آهن"))).toBe(false);
    const done = buildSchedule(base({ daily: { "b1|2026-01-11|t-vit": true } }), NOW);
    expect(onDay(done, "2026-01-11").some((e) => e.title.includes("آ+د"))).toBe(false);
  });

  it("همهٔ ورودی‌ها در آینده‌اند و به ترتیب زمانی چیده شده‌اند", () => {
    const list = buildSchedule(base(), NOW);
    for (const e of list) expect(e.at.getTime()).toBeGreaterThan(NOW.getTime() + 60_000);
    const times = list.map((e) => e.at.getTime());
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(list.length).toBeLessThanOrEqual(60);
  });

  it("یادآور سفارشی: نوبت گذشتهٔ امروز حذف، فردا با ساعت خودش رزرو؛ انجام‌شده‌ها کنار گذاشته می‌شوند", () => {
    const mk = (p: Partial<CustomReminder>): CustomReminder => ({
      id: "r1", babyId: "b1", title: "استامینوفن", kind: "med", date: "2026-01-11", time: "07:00", repeat: "daily", doneDates: [], ...p,
    });
    const list = buildSchedule(base({ custom: [mk({})] }), NOW);
    const meds = list.filter((e) => e.title === "استامینوفن");
    expect(meds.length).toBeGreaterThan(0);
    expect(meds[0].at.getTime()).toBe(atTime("2026-01-12", "07:00"));
    const done = buildSchedule(base({ custom: [mk({ doneDates: ["2026-01-12", "2026-01-13"] })] }), NOW);
    const times = done.filter((e) => e.title === "استامینوفن").map((e) => e.at.getTime());
    expect(times).not.toContain(atTime("2026-01-12", "07:00"));
    expect(times).not.toContain(atTime("2026-01-13", "07:00"));
  });

  it("واکسن عقب‌افتاده در نخستین ساعت روزانه می‌آید و واکسن انجام‌شده حذف می‌شود", () => {
    const v2 = VISITS.find((v) => v.id === "v2")!;
    const lateNow = new Date(atTime("2026-06-01", "08:00"));
    const list = buildSchedule(base({ today: "2026-06-01" }), lateNow);
    const entry = list.find((e) => e.title === v2.title);
    expect(entry?.at.getTime()).toBe(atTime("2026-06-01", "09:00"));
    const done = buildSchedule(base({ today: "2026-06-01", checks: { "b1|visit:v2": "2026-03-03" } }), lateNow);
    expect(done.some((e) => e.title === v2.title)).toBe(false);
  });

  it("نوبت پزشکِ آینده با ساعت خودش و نوبت انجام‌شده حذف", () => {
    const list = buildSchedule(base({
      appts: [
        { id: "a1", babyId: "b1", title: "متخصص اطفال", date: "2026-01-15", time: "10:30", place: "کلینیک" },
        { id: "a2", babyId: "b1", title: "انجام‌شده", date: "2026-01-12", done: true },
      ],
    }), NOW);
    const a1 = list.find((e) => e.title === "متخصص اطفال");
    expect(a1?.at.getTime()).toBe(atTime("2026-01-15", "10:30"));
    expect(a1?.body).toContain("کلینیک");
    expect(list.some((e) => e.title === "انجام‌شده")).toBe(false);
  });
});
