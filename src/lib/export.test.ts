import { describe, expect, it } from "vitest";
import { logsToCSV } from "./export";
import { atTime } from "./jalali";
import type { Baby, Log } from "./store";

const baby: Baby = { id: "b1", name: "سارا", sex: "girl", birthDate: "2026-01-01", gestWeeks: 39, feeding: "breast" };
const log = (p: Partial<Log>): Log => ({ id: Math.random().toString(36).slice(2), babyId: "b1", type: "note", at: 0, ...p });

describe("logsToCSV", () => {
  const day = "2026-01-11";
  const csv = logsToCSV([
    log({ type: "bottle", at: atTime(day, "11:00"), ml: 120, milk: "formula" }),
    log({ type: "breast", at: atTime(day, "08:00"), left: 10 * 60000, right: 5 * 60000 }),
    log({ type: "note", at: atTime(day, "20:00"), note: 'گفت "خوب است"، فردا چک شود' }),
    log({ babyId: "b2", type: "bottle", at: atTime(day, "11:00"), ml: 999 }),
  ], baby);
  const lines = csv.replace(/^\ufeff/, "").split("\r\n").filter(Boolean);

  it("BOM و سرستون فارسی دارد و فقط ثبت‌های همین نوزاد را می‌آورد", () => {
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(lines[0]).toContain("تاریخ شمسی");
    expect(lines).toHaveLength(4); // سرستون + ۳ ثبت (نوزاد دیگر حذف شد)
    expect(csv).not.toContain("999");
  });

  it("مرتب زمانی است و ویرگول/نقل‌قول یادداشت را فرار می‌کند", () => {
    expect(lines[1]).toContain("شیر مادر");
    expect(lines[1]).toContain(",10,5,"); // چپ ۱۰ دقیقه، راست ۵ دقیقه
    expect(lines[2]).toContain("شیرخشک");
    expect(lines[3]).toContain('"گفت ""خوب است""، فردا چک شود"');
  });
});
