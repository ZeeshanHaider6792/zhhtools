// ZHH Tools Service Worker — Network-First & Safe Cache Busting
const CACHE_NAME = "zhhtools-core-cache";
const CORE_ASSETS = ["/", "/index.html", "/styles.css", "/script.js", "/info.html", "/404.html", "/manifest.json", "/favicon.png", "/logo.png", "/owner.png"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(CORE_ASSETS)).catch(() => {}));
});

self.addEventListener("activate", e => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith("/shani")) return;

  e.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then(cached => cached || caches.match("/index.html")))
  );
});
