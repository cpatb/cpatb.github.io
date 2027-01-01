// Change this version whenever any file changes.
const V = "guitar-2";
const F = ["./", "index.html", "style.css", "theory.js", "sound.js", "staff.js", "lessons.js", "app.js", "vt323.woff2", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
// Only this app's old caches are removed. The chess app keeps its own.
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("guitar-") && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// Saved copy first, so every file on screen comes from the same version. A new version installs in the background.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === "navigate" ? "index.html" : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
