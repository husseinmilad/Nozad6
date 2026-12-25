import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { getStoredState, putStoredState } from "./db";
import { resolveInitialState } from "./store";

const wipe = () =>
  new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase("gahvareh");
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });

beforeEach(async () => { await wipe(); });

describe("IndexedDB", () => {
  it("وقتی چیزی ذخیره نشده null برمی‌گرداند", async () => {
    expect(await getStoredState()).toBeNull();
  });

  it("State را می‌نویسد و همان را برمی‌گرداند (با عکس)", async () => {
    const state = { v: 1, babies: [{ id: "b1", name: "سارا" }], memories: [{ id: "m1", photo: "data:image/jpeg;base64,x" }] };
    await putStoredState(state);
    expect(await getStoredState()).toEqual(state);
    // نوشتنِ بعدی جای قبلی را می‌گیرد
    await putStoredState({ v: 1, babies: [] });
    expect(await getStoredState()).toEqual({ v: 1, babies: [] });
  });
});

describe("resolveInitialState (مهاجرت)", () => {
  const legacy = JSON.stringify({
    babies: [{ id: "b1", name: "سارا", sex: "girl", birthDate: "2026-01-01", gestWeeks: 39, feeding: "breast" }],
    logs: [{ id: "l1", babyId: "b1", type: "bottle", at: 123, ml: 90 }],
    growth: "خراب",
    settings: { theme: "dark" },
  });

  it("دادهٔ قدیمیِ localStorage را سالم می‌خواند و خرابی‌ها را ترمیم می‌کند", () => {
    const s = resolveInitialState(null, legacy);
    expect(s?.babies).toHaveLength(1);
    expect(s?.logs[0].ml).toBe(90);
    expect(s?.growth).toEqual([]);
    expect(s?.settings.theme).toBe("dark");
    expect(s?.activeId).toBe("b1");
  });

  it("IndexedDB بر دادهٔ قدیمی مقدم است و نبودِ هر دو null می‌دهد", () => {
    expect(resolveInitialState({ babies: [], logs: [] }, legacy)?.babies).toHaveLength(0);
    expect(resolveInitialState(null, null)).toBeNull();
    expect(resolveInitialState(null, "{خراب")).toBeNull();
  });
});
