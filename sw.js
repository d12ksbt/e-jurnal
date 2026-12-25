const CACHE_NAME = "ejurnal-ios-pwa-v1";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./styles/app.css",
  "./assets/logo-smkn1.png",
  "./assets/logo-jateng.png",
  "./assets/apple-touch-icon.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./js/config.js",
  "./js/device-guard.js",
  "./js/utils.js",
  "./js/store.js",
  "./js/api.js",
  "./js/auth.js",
  "./js/export-xlsx.js",
  "./js/export-pdf.js",
  "./js/install-banner.js",
  "./js/views/dashboard.js",
  "./js/views/journal.js",
  "./js/views/schedule.js",
  "./js/views/penilaian.js",
  "./js/views/notes.js",
  "./js/views/guru-wali.js",
  "./js/views/wali-kelas.js",
  "./js/views/guru-piket.js",
  "./js/views/utilitas.js",
  "./js/views/admin.js",
  "./js/app.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Jangan cache API backend atau Google Sign-In
  if (
    url.hostname.includes("script.google.com") ||
    url.hostname.includes("script.googleusercontent.com") ||
    url.hostname.includes("accounts.google.com") ||
    url.hostname.includes("googleapis.com")
  ) {
    return;
  }
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match("./index.html")))
  );
});
