// Static, buildless offline cache. Bump this version whenever shipped assets change.
const CACHE = 'ritmo-static-prescription-2026-12-07-v4';
const FILES = [
  "./lib/training/prescription.js",
  "./docs/SERIES-AUDIT.md",
  "./docs/prescription-validation.json",
  "./lib/training/work-profile.js",
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./docs/FORECAST-VALIDATION.md",
  "./docs/forecast-validation.json",
  "./assets/prediction-view.js",
  "./assets/styles.css",
  "./assets/offline.js",
  "./assets/preferences.js",
  "./assets/activity.js",
  "./assets/backup.js",
  "./assets/icon-192.png",
  "./assets/plan-view.js",
  "./assets/training-log.js",
  "./assets/features.css",
  "./assets/predictor.js",
  "./assets/tabs.js",
  "./assets/volume-controls.js",
  "./assets/interval-timer.js",
  "./assets/plan-export.js",
  "./assets/research-tools.js",
  "./assets/fitness-input.js",
  "./assets/workspace.js",
  "./assets/method-view.js",
  "./assets/pace-view.js",
  "./assets/forecast-view.js",
  "./assets/history.js",
  "./assets/views.js",
  "./assets/goal-controls.js",
  "./assets/view-helpers.js",
  "./assets/app.js",
  "./assets/favicon.svg",
  "./assets/icon-512.png",
  "./lib/training/volume-levels.js",
  "./lib/training/format.js",
  "./lib/training/pace-guide.js",
  "./lib/training/predictions.js",
  "./lib/training/planner.js",
  "./lib/training/methods.js",
  "./lib/training/course.js",
  "./lib/training/forecast.js",
  "./lib/training/pacing.js",
  "./lib/training/preparation.js",
  "./lib/training/evidence.js",
  "./lib/training/forecast-evidence.js",
  "./lib/training/volume.js",
  "./lib/training/calculator.js",
  "./lib/training/vendor/vdot-runner.mjs"
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('ritmo-static-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        try {
          const cache = await caches.open(CACHE);
          await cache.put(request, response.clone());
        } catch { /* Storage failure must never discard a successful network response. */ }
      }
      return response;
    } catch {
      const cached = await caches.match(request);
      if (cached) return cached;
      if (request.mode === 'navigate') return (await caches.match(new URL('./index.html', self.registration.scope).href)) ?? Response.error();
      return Response.error();
    }
  })());
});
