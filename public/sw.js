const CACHE = "sgago-v1";

// Assets worth caching for offline shell
const PRECACHE = ["/", "/leaderboard", "/offline"];

// Install: precache the app shell
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

// Activate: clear old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

// Fetch: network-first for everything; fall back to cache for navigations
self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Skip non-GET, chrome-extension, and API calls (always need fresh data)
  if (
    request.method !== "GET" ||
    request.url.startsWith("chrome-extension") ||
    request.url.includes("/api/")
  ) {
    return;
  }

  if (request.mode === "navigate") {
    // Navigation: try network, fall back to cached version or offline page
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached ?? caches.match("/offline"))
        )
    );
    return;
  }

  // Static assets (_next/static, fonts, images): cache-first
  if (
    request.url.includes("/_next/static/") ||
    request.url.includes("/fonts/") ||
    request.url.match(/\.(png|jpg|svg|ico|woff2?)$/)
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((response) => {
            const clone = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, clone));
            return response;
          })
      )
    );
    return;
  }

  // Everything else: network only
  event.respondWith(fetch(request));
});
