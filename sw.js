// Service Worker：離線快取整個 App（頁面、樣式、程式、假名資料、筆順 SVG）
// 更新版本號（CACHE_VERSION）即可讓使用者下次開啟時抓到新版本並清掉舊快取。
const CACHE_VERSION = "kana-app-v3";

const APP_SHELL = [
  "./",
  "index.html",
  "manifest.json",
  "css/style.css",
  "js/app.js",
  "js/ui.js",
  "js/storage.js",
  "js/tts.js",
  "js/strokeData.js",
  "js/data/kanaData.js",
  "js/data/gojuonLayout.js",
  "js/data/hiragana.js",
  "js/data/katakana.js",
  "js/views/home.js",
  "js/views/detail.js",
  "js/views/write.js",
  "js/views/quiz.js",
  "js/views/progress.js",
  "assets/icons/icon-180.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-512-maskable.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_VERSION);
      await cache.addAll(APP_SHELL);
      for (const manifestUrl of ["assets/strokes/manifest.json", "assets/audio/manifest.json"]) {
        try {
          const manifestRes = await fetch(manifestUrl);
          const files = await manifestRes.json();
          await cache.addAll(files);
        } catch (e) {
          console.warn(`${manifestUrl} 預先快取失敗，將於使用時逐一快取`, e);
        }
      }
      self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok && new URL(request.url).origin === self.location.origin) {
          const cache = await caches.open(CACHE_VERSION);
          cache.put(request, response.clone());
        }
        return response;
      } catch (e) {
        if (request.mode === "navigate") {
          const fallback = await caches.match("index.html");
          if (fallback) return fallback;
        }
        throw e;
      }
    })()
  );
});
