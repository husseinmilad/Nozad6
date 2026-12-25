// نسخه هنگام ساخت از روی محتوای خروجی پر می‌شود (vite.config.ts)؛ هر انتشار تازه، کش تازه می‌سازد.
const CACHE = "gahvareh-__BUILD__";
const FILES = ["./", "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-192.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"];
const HOME = new URL("./", self.location).pathname;

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith("gahvareh-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// کلیک روی اعلان یادآوری: پنجرهٔ بازِ گهواره را جلوی رو ببر و به همان صفحه برو
self.addEventListener("notificationclick", (e) => {
  const url = (e.notification.data && e.notification.data.url) || "./";
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
      for (const c of cs) {
        if ("focus" in c) {
          if ("navigate" in c) c.navigate(url).catch(() => undefined);
          return c.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  const isApp = e.request.mode === "navigate" && (url.pathname === HOME || url.pathname === `${HOME}index.html`);
  e.respondWith(
    caches.open(CACHE)
      .then((c) => (isApp ? c.match("./") : c.match(e.request, { ignoreSearch: true })))
      .then((hit) => hit ?? fetch(e.request)),
  );
});
