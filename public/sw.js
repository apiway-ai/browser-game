// Keeps the game on the phone after the first visit, so it opens without the internet.
// Pages and the API go to the network first; the game's code and pictures are served from the cache.
const CACHE = "game-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) return;
  const asset = url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/game/");
  if (asset) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => (res.ok && caches.open(CACHE).then((c) => c.put(req, res.clone())), res))),
    );
    return;
  }
  e.respondWith(
    fetch(req)
      .then((res) => (res.ok && caches.open(CACHE).then((c) => c.put(req, res.clone())), res))
      .catch(() => caches.match(req).then((hit) => hit || Response.error())),
  );
});
