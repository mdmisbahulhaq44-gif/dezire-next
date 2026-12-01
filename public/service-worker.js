const CACHE_NAME = "venom-cache-v4"

self.addEventListener("install", () => { self.skipWaiting() })

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(names =>
      Promise.all(names.map(n => caches.delete(n)))
    )
  )
  self.clients.claim()
})

// Do not intercept images; let the browser load them normally
self.addEventListener("fetch", () => {})
