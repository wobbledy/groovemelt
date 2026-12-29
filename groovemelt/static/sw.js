// Keeps the app's own files available so it opens instantly. Library data always comes fresh from the server.
const CACHE = "groovemelt-1";
const FILES = ["./", "style.css", "app.js", "deck.js", "timeline.js", "trip.js", "stage.js", "visuals.js", "sound.js", "scratch.js", "drip.js", "milkdrop.js", "archivo.woff2", "spicy-rice.woff2", "icon.svg", "manifest.webmanifest"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.includes("/api/")) return;
  // Always check with the server, so an update shows up right away even if something on the way asked for these to be kept.
  const ask = e.request.mode === "navigate" ? e.request : new Request(e.request.url, { cache: "no-cache", credentials: "same-origin" });
  e.respondWith(fetch(ask).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request).then((hit) => hit || Response.error())));
});
