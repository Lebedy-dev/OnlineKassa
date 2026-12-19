// Network first, cache as fallback: updates arrive on their own, the app also opens offline.
const V = "kassa-v1";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener("fetch", e => {
  const r = e.request;
  const u = new URL(r.url), font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (r.method !== "GET" || (u.origin !== location.origin && !font)) return;
  // Fonts: cache first, so Inter keeps working offline after the first online visit.
  if (font) return e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { const copy = res.clone(); caches.open(V).then(c => c.put(r, copy)); return res; })));
  e.respondWith(
    fetch(r).then(res => { const copy = res.clone(); caches.open(V).then(c => c.put(r, copy)); return res; })
      .catch(() => caches.match(r).then(hit => hit || caches.match("index.html")))
  );
});
