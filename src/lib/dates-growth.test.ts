import { describe, expect, it } from "vitest";
import { addDays, addJMonths, diffDays, fmtAge, fromJ, jAge, toJ } from "./jalali";
import { norm } from "./search";
import { percentile, pointStats, valueAtZ, zScore } from "./who";

describe("تاریخ شمسی", () => {
  it("رفت‌وبرگردان تاریخ درست است", () => {
    for (const iso of ["2025-03-21", "2024-02-29", "2026-12-31"]) {
      const j = toJ(iso);
      expect(fromJ(j.jy, j.jm, j.jd)).toBe(iso);
    }
    expect(toJ("2025-03-21")).toEqual({ jy: 1404, jm: 1, jd: 1 });
  });

  it("افزودن روز و ماه و فاصلهٔ روزها درست است", () => {
    expect(addDays("2025-03-20", 1)).toBe("2025-03-21");
    expect(diffDays("2025-03-21", "2025-04-20")).toBe(30);
    expect(addJMonths("2025-03-21", 2)).toBe("2025-05-22");
    expect(jAge("2025-03-21", "2025-09-23").months).toBe(6);
    expect(fmtAge("2025-03-21", "2025-03-22")).toContain("روز");
  });
});

describe("رشد WHO", () => {
  it("z و مقدار در هر سن به هم برمی‌گردند و صدکِ میانه ۵۰ است", () => {
    const v = valueAtZ("weight", "girl", 3, 0);
    expect(zScore("weight", "girl", 3, v)).toBeCloseTo(0, 5);
    expect(percentile(0)).toBeCloseTo(50, 3);
    expect(percentile(1.881)).toBeGreaterThan(96);
  });

  it("pointStats برای نقطهٔ لمس‌شده صدک درست می‌دهد", () => {
    const median = valueAtZ("length", "boy", 4, 0);
    expect(pointStats("length", "boy", 4, median).percentile).toBeCloseTo(50, 3);
    const heavy = valueAtZ("weight", "girl", 3, 1.881);
    expect(pointStats("weight", "girl", 3, heavy).percentile).toBeGreaterThan(96);
    expect(pointStats("weight", "girl", 3, heavy).z).toBeCloseTo(1.881, 3);
  });
});

describe("جست‌وجو", () => {
  it("حروف عربی و نیم‌فاصله نادیده گرفته می‌شوند", () => {
    expect(norm("يک‌روز كتابي")).toBe(norm("یک روز کتابی".replace(/ /g, "‌")));
    expect(norm("مي‌خورد")).toBe(norm("میخورد"));
  });
});
