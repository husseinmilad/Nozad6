/**
 * ذخیره‌سازی روی IndexedDB؛ جایگزینِ localStorage قدیمی تا سقف ~۵ مگابایت
 * و بازنویسیِ کل JSON در هر تغییر، گلوگاهِ دادهٔ کاربر نباشد.
 * API عمداً مینیمال است: خواندن/نوشتنِ یک رکوردِ State.
 */
const DB_NAME = "gahvareh";
const STORE = "state";
const KEY = "current";
const OPEN_TIMEOUT = 3000;

const openDB = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") { reject(new Error("idb-unavailable")); return; }
    const timer = globalThis.setTimeout(() => reject(new Error("idb-timeout")), OPEN_TIMEOUT);
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => { globalThis.clearTimeout(timer); resolve(req.result); };
    req.onerror = () => { globalThis.clearTimeout(timer); reject(req.error ?? new Error("idb-open")); };
    req.onblocked = () => { globalThis.clearTimeout(timer); reject(new Error("idb-blocked")); };
  });

const txDone = (tx: IDBTransaction): Promise<void> =>
  new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("idb-tx"));
    tx.onabort = () => reject(tx.error ?? new Error("idb-abort"));
  });

/** State ذخیره‌شده یا null اگر چیزی نبوده/دسترسی ممکن نیست */
export const getStoredState = async (): Promise<unknown | null> => {
  const db = await openDB();
  try {
    return await new Promise<unknown | null>((resolve, reject) => {
      const req = db.transaction(STORE, "readonly").objectStore(STORE).get(KEY);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error ?? new Error("idb-get"));
    });
  } finally {
    db.close();
  }
};

/** نوشتنِ اتمیکِ یک رکورد و انتظار برای تکمیل تراکنش */
export const putStoredState = async (value: unknown): Promise<void> => {
  const db = await openDB();
  try {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, KEY);
    await txDone(tx);
  } finally {
    db.close();
  }
};
