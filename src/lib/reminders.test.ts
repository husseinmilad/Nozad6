import { describe, expect, it } from "vitest";
import { VISITS } from "@/data/schedule";
import { addDays, addJMonths } from "./jalali";
import { dueReminders, type ReminderInput } from "./reminders";
import type { Baby } from "./store";

const baby: Baby = { id: "b1", name: "سارا", sex: "girl", birthDate: "2026-01-01", gestWeeks: 39, feeding: "breast" };
const base = (p: Partial<ReminderInput>): ReminderInput => ({
  baby, today: "2026-01-11", now: new Date(2026, 0, 11, 10), checks: {}, daily: {}, appts: [], epds: [], ...p,
});
const ids = (list: ReturnType<typeof dueReminders>) => list.map((r) => r.id);

describe("dueReminders — واکسن و مراقبت", () => {
  const v2 = VISITS.find((v) => v.id === "v2")!;
  const d = v2.at(baby.birthDate);
  const until = (v2.until ?? v2.at)(baby.birthDate);

  it("فردای موعد «به‌زودی» و روز موعد «امروز» است", () => {
    const tomorrow = dueReminders(base({ today: addDays(d, -1), now: new Date(2026, 2, 1, 10) }));
    expect(tomorrow.find((r) => r.id === "visit:v2:tomorrow")?.urgency).toBe("soon");
    const due = dueReminders(base({ today: d, now: new Date(2026, 2, 3, 10) }));
    expect(due.find((r) => r.id === "visit:v2:due")?.urgency).toBe("due");
  });

  it("بعد از مهلت «عقب‌افتاده» می‌شود و ثبت انجام آن را خاموش می‌کند", () => {
    const late = dueReminders(base({ today: addDays(until, 1), now: new Date(2026, 2, 20, 10) }));
    expect(late.find((r) => r.id === "visit:v2:overdue")?.urgency).toBe("overdue");
    expect(late[0].id).toContain(":overdue");
    const done = dueReminders(base({ today: addDays(until, 1), now: new Date(2026, 2, 20, 10), checks: { "b1|visit:v2": d } }));
    expect(ids(done)).not.toContain("visit:v2:overdue");
  });
});

describe("dueReminders — نوبت، قطره، EPDS", () => {
  it("نوبت امروز و فردا را با ساعت و محل می‌آورد؛ انجام‌شده را نه", () => {
    const list = dueReminders(base({
      appts: [
        { id: "a1", babyId: "b1", title: "متخصص اطفال", date: "2026-01-11", time: "10:30", place: "کلینیک" },
        { id: "a2", babyId: "b1", title: "فردایی", date: "2026-01-12" },
        { id: "a3", babyId: "b1", title: "انجام‌شده", date: "2026-01-11", done: true },
      ],
    }));
    const a1 = list.find((r) => r.id === "appt:a1:today");
    expect(a1?.title).toBe("متخصص اطفال");
    expect(a1?.body).toContain("کلینیک");
    expect(list.find((r) => r.id === "appt:a2:tomorrow")?.urgency).toBe("soon");
    expect(ids(list)).not.toContain("appt:a3:today");
  });

  it("قطرهٔ روزانه از ساعت ۹ و اگر تیک نخورده باشد یادآوری می‌شود", () => {
    expect(ids(dueReminders(base({})))).toContain("vit:2026-01-11");
    expect(ids(dueReminders(base({ now: new Date(2026, 0, 11, 8) })))).not.toContain("vit:2026-01-11");
    expect(ids(dueReminders(base({ daily: { "b1|2026-01-11|t-vit": true } })))).not.toContain("vit:2026-01-11");
  });

  it("قطرهٔ آهن فقط از شش‌ماهگی", () => {
    const older: Baby = { ...baby, birthDate: "2025-07-01" };
    expect(ids(dueReminders(base({ baby: older })))).toContain("iron:2026-01-11");
    expect(ids(dueReminders(base({})))).not.toContain("iron:2026-01-11");
  });

  it("EPDS دو هفته‌ای؛ و اولین‌بار از شش‌هفتگی", () => {
    const old = [{ id: "e1", date: "2025-12-22", score: 4, selfHarm: false }];
    expect(dueReminders(base({ epds: old })).some((r) => r.id.startsWith("epds:"))).toBe(true);
    const recent = [{ id: "e1", date: "2026-01-08", score: 4, selfHarm: false }];
    expect(dueReminders(base({ epds: recent })).some((r) => r.id.startsWith("epds:"))).toBe(false);
    const sixWeeks: Baby = { ...baby, birthDate: "2025-11-25" };
    expect(dueReminders(base({ baby: sixWeeks })).some((r) => r.id === "epds:first")).toBe(true);
    expect(dueReminders(base({})).some((r) => r.id === "epds:first")).toBe(false);
  });

  it("تاریخِ روزِ موعد دوماهگی با تقویم شمسی حساب می‌شود", () => {
    expect(addJMonths("2026-01-01", 2)).toBe("2026-03-02");
  });
});

import { occurrencesBetween } from "./reminders";
import type { CustomReminder } from "./store";

describe("یادآور هوشمند — تکرار و ساعت", () => {
  const mk = (p: Partial<CustomReminder>): CustomReminder => ({ id: "r1", babyId: "b1", title: "قطرهٔ آهن", kind: "drop", date: "2026-01-01", repeat: "daily", doneDates: [], ...p });

  it("تکرار روزانه، هفتگی و ماهانه را ایستارِ شمسی بسط می‌دهد و تاریخ پایان را رعایت می‌کند", () => {
    expect(occurrencesBetween(mk({}), "2026-01-01", "2026-01-03")).toEqual(["2026-01-01", "2026-01-02", "2026-01-03"]);
    expect(occurrencesBetween(mk({ repeat: "weekly" }), "2026-01-01", "2026-01-20")).toEqual(["2026-01-01", "2026-01-08", "2026-01-15"]);
    expect(occurrencesBetween(mk({ repeat: "monthly" }), "2026-01-01", "2026-03-05")).toEqual(["2026-01-01", "2026-01-31", "2026-03-02"]);
    expect(occurrencesBetween(mk({ endDate: "2026-01-02" }), "2026-01-01", "2026-01-10")).toEqual(["2026-01-01", "2026-01-02"]);
    expect(occurrencesBetween(mk({ repeat: "none" }), "2026-01-02", "2026-01-10")).toEqual([]);
  });

  it("امروز را بر حسب ساعت، فردا را «به‌زودی» و یک‌بارهٔ انجام‌نشده را عقب‌افتاده نشان می‌دهد", () => {
    const dueToday = dueReminders(base({ custom: [mk({ date: "2026-01-11", time: "09:00" })] }));
    expect(dueToday.find((r) => r.id.startsWith("custom:"))?.urgency).toBe("due");
    const notYet = dueReminders(base({ custom: [mk({ date: "2026-01-11", time: "18:00" })] }));
    expect(notYet.find((r) => r.id.startsWith("custom:"))?.urgency).toBe("soon");
    const doneToday = dueReminders(base({ custom: [mk({ date: "2026-01-11", time: "09:00", doneDates: ["2026-01-11"] })] }));
    expect(ids(doneToday)).not.toContain("custom:r1:2026-01-11");
    expect(ids(doneToday)).toContain("custom:r1:2026-01-12"); // نوبت فردای تکرار روزانه سر جایش است
    const late = dueReminders(base({ custom: [mk({ repeat: "none", date: "2026-01-09" })] }));
    expect(late.find((r) => r.id.startsWith("custom:"))?.urgency).toBe("overdue");
    const tomorrow = dueReminders(base({ custom: [mk({ date: "2026-01-12" })] }));
    expect(tomorrow.find((r) => r.id.startsWith("custom:"))?.urgency).toBe("soon");
  });

  it("ساعت روزانهٔ سفارشی برای قطره‌ها جای ساعت ۹ را می‌گیرد", () => {
    const list = dueReminders(base({ now: new Date(2026, 0, 11, 7, 30), reminderHour: "07:00" }));
    expect(ids(list)).toContain("vit:2026-01-11");
  });
});
