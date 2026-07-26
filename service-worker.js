// Service Worker: estrategia cache-first para uso offline completo.
// Sube CACHE_VERSION cuando cambies archivos precacheados para forzar la actualización.
const CACHE_VERSION = "v1";
const CACHE_NAME = `ciclo-app-${CACHE_VERSION}`;

const PRECACHE_URLS = [
  "./",
  "index.html",
  "manifest.json",
  "css/base.css",
  "css/layout.css",
  "css/components.css",
  "css/calendar.css",
  "css/themes.css",
  "js/app.js",
  "js/core/dateUtils.js",
  "js/core/cycleCalculator.js",
  "js/core/lifeStage.js",
  "js/core/featureFlags.js",
  "js/core/symptoms.js",
  "js/storage/db.js",
  "js/storage/cycleRepository.js",
  "js/storage/settingsRepository.js",
  "js/ui/onboarding.js",
  "js/ui/calendarView.js",
  "js/ui/dayEditorModal.js",
  "js/ui/timelineView.js",
  "js/ui/remedyView.js",
  "js/ui/educationView.js",
  "js/ui/settingsView.js",
  "js/recommender/remedyEngine.js",
  "js/notifications/notificationManager.js",
  "data/remedies.json",
  "data/education.json",
  "data/lifeStages.json",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-192.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// Cache-first: responde desde caché si existe; si no, va a red y guarda copia para la próxima vez.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === "basic") {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => {
          if (event.request.mode === "navigate") return caches.match("index.html");
          return undefined;
        });
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((clientsArr) => {
      if (clientsArr.length > 0) return clientsArr[0].focus();
      return self.clients.openWindow("./");
    })
  );
});
