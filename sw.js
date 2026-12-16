/* Offline support — keeps the whole app on the device so it opens without internet.
   Online it always asks the network first, so a new version of the app is picked up
   on the next reload. Offline it serves the saved copy.
   Bump VERSION whenever the app files change. */
const VERSION = 'bill-app-v330';
const CORE = [
  './',
  './index.html',
  './styles.css',
  './redesign.css',
  './store.js',
  './app.js',
  './cloud-toast.js',
  './build-info.json',
  './react.production.min.js',
  './react-dom.production.min.js',
  './react-items.js',
  './react-invoices.js',
  './react-dashboard.js',
  './qrcode.min.js',
  './supabase.min.js',
  './jspdf.umd.min.js',
  './html2canvas.min.js',
  './manifest.json',
  './logo-icon-192.png',
  './logo-icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(VERSION).then(function (cache) {
      return Promise.all(CORE.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== VERSION && k.indexOf('bill-app-') === 0) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./index.html', { ignoreSearch: true });
        return Response.error();
      });
    })
  );
});

/* Web Push: a message from Supabase (sent by the notify-bills function).
   It shows a notification even when the app is closed. Tapping it opens the
   bill in the app. */
self.addEventListener('push', function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) {
    try { data = { body: event.data ? event.data.text() : '' }; } catch (e2) { data = {}; }
  }
  var title = data.title || 'New bill';
  var opts = {
    body: data.body || '',
    icon: './logo-icon-192.png',
    badge: './logo-icon-192.png',
    tag: 'bill-' + (data.invoiceId || Date.now()),
    renotify: true,
    data: { invoiceId: data.invoiceId || '' }
  };
  event.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var id = (event.notification.data && event.notification.data.invoiceId) || '';
  var target = './' + (id ? '?openBill=' + encodeURIComponent(id) : '');
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.url && c.url.indexOf(self.registration.scope) === 0 && 'focus' in c) {
        c.focus();
        try { c.postMessage({ type: 'open-bill', invoiceId: id }); } catch (e) {}
        return c;
      }
    }
    if (clients.openWindow) return clients.openWindow(target);
  }));
});

