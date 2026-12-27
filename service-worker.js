
/* =================================
   GIDY AI — OFFLINE SERVICE WORKER
================================= */

const CACHE_NAME = "gidy-ai-v2";

const APP_FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./script.js",
    "./manifest.json",
    "./icons/icon-192.png",
    "./icons/icon-512.png"
];

// INSTALL
self.addEventListener("install", event => {
    event.waitUntil(
        (async () => {
            const cache = await caches.open(CACHE_NAME);

            // Cache files individually.
            // One missing optional file won't break installation.
            await Promise.all(
                APP_FILES.map(async file => {
                    try {
                        const response = await fetch(file);

                        if (response.ok) {
                            await cache.put(file, response);
                        }
                    } catch (error) {
                        // Continue if a file is unavailable.
                    }
                })
            );

            await self.skipWaiting();
        })()
    );
});

// ACTIVATE
self.addEventListener("activate", event => {
    event.waitUntil(
        (async () => {
            const keys = await caches.keys();

            await Promise.all(
                keys
                    .filter(key =>
                        key.startsWith("gidy-ai-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            );

            await self.clients.claim();
        })()
    );
});

// FETCH
self.addEventListener("fetch", event => {

    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    if (url.origin !== self.location.origin) return;

    event.respondWith(
        (async () => {

            try {

                // Try the internet first.
                const response = await fetch(request);

                if (response.ok) {
                    const cache = await caches.open(CACHE_NAME);

                    await cache.put(request, response.clone());
                }

                return response;

            } catch (error) {

                // Use previously cached files.
                const cached = await caches.match(request);

                if (cached) {
                    return cached;
                }

                // Always try to display the app itself
                // when a page is opened offline.
                if (request.mode === "navigate") {

                    const appUrl = new URL(
                        "./index.html",
                        self.registration.scope
                    );

                    const app = await caches.match(appUrl.href);

                    if (app) return app;
                }

                return new Response(
                    "Gidy AI is offline. Please reconnect to the internet.",
                    {
                        status: 503,
                        headers: {
                            "Content-Type": "text/plain"
                        }
                    }
                );

            }

        })()
    );

});
