import { useSyncExternalStore } from "react";

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
/** installed: از آیکون باز شده | done: همین حالا نصب شد | prompt: پنجرهٔ نصب مرورگر آماده است | ios / manual: نصب دستی */
export type InstallMode = "installed" | "done" | "prompt" | "ios" | "manual";

const ua = navigator.userAgent;
const isIOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

let deferred: InstallEvent | null = null;
let mode: InstallMode = standalone ? "installed" : isIOS ? "ios" : "manual";
const subs = new Set<() => void>();
const setMode = (m: InstallMode) => { mode = m; subs.forEach((f) => f()); };

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferred = e as InstallEvent;
  setMode("prompt");
});
window.addEventListener("appinstalled", () => { deferred = null; setMode("done"); });

export const useInstallMode = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => mode);

export const promptInstall = async () => {
  const e = deferred;
  if (!e) return;
  deferred = null; // هر رویداد فقط یک بار قابل استفاده است
  await e.prompt();
  const { outcome } = await e.userChoice;
  if (outcome === "dismissed" && mode === "prompt") setMode("manual");
};

export const startPWA = () => {
  if (standalone) void navigator.storage?.persist?.().catch(() => false);
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").then((reg) => {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") reg.update().catch(() => undefined);
      });
    }, () => undefined);
  });
};
