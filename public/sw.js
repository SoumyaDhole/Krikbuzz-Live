const bucket = "krik-live-v1";
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const store = await caches.open(bucket);
      const html = await fetch("/", { cache: "reload" });
      const text = await html.clone().text();
      await store.addAll(
        [...text.matchAll(/"(\/assets\/[^"]+)"/g)].map((m) => m[1]),
      );
      await store.put("/", html);
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (
    u.origin !== location.origin ||
    (u.pathname !== "/" && !u.pathname.startsWith("/assets/"))
  )
    return;
  e.respondWith(
    (async () => {
      const store = await caches.open(bucket);
      try {
        const r = await fetch(e.request);
        if (r.ok) await store.put(e.request, r.clone());
        return r;
      } catch {
        return (await store.match(e.request)) || Response.error();
      }
    })(),
  );
});
