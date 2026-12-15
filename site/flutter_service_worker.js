// Replace the old Flutter worker so returning visitors load the static site.
self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const flutterCaches = ['flutter-app-manifest', 'flutter-temp-cache', 'flutter-app-cache'];
    await Promise.all(flutterCaches.map(cacheName => caches.delete(cacheName)));
    await self.registration.unregister();
  })());
});
