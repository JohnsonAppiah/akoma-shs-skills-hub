const CACHE_NAME = "akoma-v1";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./admin.html",
  "./styles.css",
  "./app.js",
  "./admin.js",
  "./manifest.json",
  "./data/pillars.json",
  "./data/lessons/financial-literacy.json",
  "./data/lessons/career-future-planning.json",
  "./data/lessons/digital-citizenship.json",
  "./data/lessons/communication-soft-skills.json",
  "./data/lessons/entrepreneurship-basics.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return null;
        })
      )
    )
  );
  self.clients.claim();
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) {
    return cached;
  }
  try {
    const response = await fetch(request);
    const cache = await caches.open(CACHE_NAME);
    cache.put(request, response.clone());
    return response;
  } catch (error) {
    return new Response("Offline", { status: 503, statusText: "Offline" });
  }
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  const requestUrl = new URL(event.request.url);

  if (event.request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        if (requestUrl.pathname.endsWith("/admin")) {
          const cachedAdmin = await cache.match("./admin.html");
          return cachedAdmin || fetch(event.request);
        }
        const cachedHome = await cache.match("./index.html");
        return cachedHome || fetch(event.request);
      })()
    );
    return;
  }

  if (requestUrl.origin === location.origin) {
    event.respondWith(cacheFirst(event.request));
  }
});
