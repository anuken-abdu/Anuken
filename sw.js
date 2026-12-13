/* Anuken — служебный скрипт приложения.
   Страницы всегда берутся из сети: если интернет есть, человек видит свежую версию.
   Из памяти они достаются только когда сети нет.
   ВАЖНО: после каждого обновления сайта поменяйте номер версии строкой ниже. */
var VERSION = 'anuken-v10';
var SHELL = VERSION + '-shell';
var RUNTIME = VERSION + '-runtime';

/* то, что кладём в память сразу при установке */
var PRECACHE = [
  '/',
  '/index.html',
  '/offline.html',
  '/assets/style.css',
  '/assets/app.js',
  '/manifest.webmanifest',
  '/images/app/icon-192.png',
  '/images/app/icon-512.png',
  '/images/favicon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(SHELL).then(function (c) {
      return Promise.all(PRECACHE.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () { });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== SHELL && k !== RUNTIME) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function sameOrigin(url) {
  try { return new URL(url, self.location.origin).origin === self.location.origin; }
  catch (e) { return false; }
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || !sameOrigin(req.url)) return;

  /* звук и видео не трогаем: iPhone запрашивает их частями (Range), а ответ из памяти отдаётся целиком, и плеер не запускается */
  if (req.headers.has('range') || req.destination === 'audio' || req.destination === 'video' || /\.(mp3|m4a|mp4|ogg|wav|webm)(\?|$)/i.test(req.url)) return;

  /* страницы: сначала сеть, из памяти только когда её нет */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(RUNTIME).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match('/offline.html');
        });
      })
    );
    return;
  }

  /* картинки, стили, скрипты, звук: отдаём из памяти и тихо обновляем */
  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(RUNTIME).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});

/* чтобы можно было обновить вручную из страницы */
self.addEventListener('message', function (e) {
  if (e.data === 'skipWaiting') self.skipWaiting();
});
