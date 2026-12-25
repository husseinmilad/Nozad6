import { describe, expect, it } from "vitest";
import { buildICS } from "./calendar";

describe("buildICS", () => {
  const ics = buildICS(
    [{ uid: "visit-b1-v2", title: "واکسن دو ماهگی — سارا", date: "2026-05-21", time: "10:30", description: "پنج‌گانه, فلج اطفال؛ با کارت واکسن بیایید", location: "مرکز بهداشت" }],
    new Date("2026-01-01T00:00:00Z"),
  );

  it("قاب و رویداد درست دارد", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR")).toBe(true);
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("UID:visit-b1-v2@gahvareh");
    expect(ics).toContain("DTSTART:20260521T103000");
    expect(ics).toContain("TRIGGER:-P1D");
    expect(ics.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
  });

  it("ویرگول و خط‌ها را فرار می‌کند و خطوط را می‌شکند", () => {
    expect(ics.replace(/\r\n /g, "")).toContain("پنج‌گانه\\, فلج اطفال");
    for (const line of ics.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(ics).toContain("\r\n");
  });

  it("بدون ساعت، ۱۰ صبح می‌گذارد", () => {
    const x = buildICS([{ uid: "a", title: "چکاپ", date: "2026-02-01" }], new Date());
    expect(x).toContain("DTSTART:20260201T100000");
  });
});
