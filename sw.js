/* SalmanPDF service worker: halaman dan aset sendiri disimpan di perangkat
   supaya aplikasi bisa dibuka dan dipakai tanpa internet setelah kunjungan pertama.
   File pengguna tidak pernah melewati service worker ini untuk diunggah;
   pemrosesan tetap 100% di browser. */
var CACHE = "salmanpdf-v1";
var CORE = ["/", "/manifest.webmanifest", "/icon.svg", "/icon-maskable.svg", "/favicon.svg"];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(CORE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* CDN dan analitik: langsung ke jaringan */

  if (req.mode === "navigate") {
    /* Halaman: jaringan dulu supaya versi terbaru, cache saat offline. */
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put("/", copy); });
        return res;
      }).catch(function () {
        return caches.match("/").then(function (hit) { return hit || caches.match(req); });
      })
    );
    return;
  }

  /* Aset sendiri: cache dulu, perbarui di belakang. */
  event.respondWith(
    caches.match(req).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || network;
    })
  );
});
