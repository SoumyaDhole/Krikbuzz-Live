const bucket = "krik-live-v3";
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const store = await caches.open(bucket);
      const html = await fetch("/", { cache: "reload" });
      const text = await html.clone().text();
      await store.addAll([
        "/manifest.webmanifest",
        "/icon192.png",
        "/icon512.png",
        ...[...text.matchAll(/"(\/assets\/[^"]+)"/g)].map((m) => m[1]),
      ]);
      await store.put("/", html);
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith("krik-live-") && key !== bucket)
          await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (
    u.origin !== location.origin ||
    (!["/", "/manifest.webmanifest", "/icon192.png", "/icon512.png"].includes(
      u.pathname,
    ) &&
      !u.pathname.startsWith("/assets/"))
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

self.addEventListener("push", (event) => {
  const ball = event.data.json();
  event.waitUntil(
    self.registration.showNotification("Wicket - " + ball.team, {
      body: ball.player + " out | " + ball.runs + "/" + ball.wickets,
      icon: "/icon192.png",
      tag: "wicket-" + ball.seq,
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window" });
      const match = windows.find((w) => new URL(w.url).pathname === "/");
      if (match) await match.focus();
      else await self.clients.openWindow("/");
    })(),
  );
});
