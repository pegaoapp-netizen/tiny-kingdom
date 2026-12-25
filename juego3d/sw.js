// Tiny Kingdom se juega solo con internet: no se guarda nada para jugar sin conexión.
// Cambia VERSION cada vez que publiques una versión nueva del juego.
var VERSION = 'tinykingdom-v15.14';

/* v12.91 (dueño: «cuando le doy a abrir se me demora mucho y se reinicia»):
   - Los archivos que llevan versión en la dirección (?v=1291, ?v=12.91) no cambian nunca: se guardan en el teléfono
     (caché FIJOS) y se abren al momento, sin preguntar al servidor. Una versión nueva usa otra dirección y se baja sola.
   - De cada archivo solo se guarda la última versión (las viejas se borran).
   - Lo demás (la página, archivos sin versión, Firebase) se pide a internet como siempre. */
var CACHE_NAME = VERSION;
var FIJOS = 'tk-fijos-1', DIBUJOS = 'tk-dibujos-1';
self.addEventListener('install', function () { self.skipWaiting(); });

// borra las cachés de versiones viejas (menos la de archivos fijos)
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (claves) { return Promise.all(claves.filter(function (k) { return k !== CACHE_NAME && k !== FIJOS && k !== DIBUJOS; }).map(function (k) { return caches.delete(k); })); }));
  self.clients.claim();
});

function esFijo(req, url) {
  if (url.origin !== location.origin || req.headers.has('range')) return false;
  var v = url.searchParams.get('v');
  return !!v && /^[0-9][0-9.]{0,7}$/.test(v) && url.search.indexOf('&') < 0; /* ?v=1291 o ?v=12.91 (no las comprobaciones con la hora) */
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (esFijo(req, url)) {
    e.respondWith(caches.open(FIJOS).then(function (c) {
      return c.match(req).then(function (ya) {
        if (ya) return ya;
        return fetch(req).then(function (r) {
          if (r && r.status === 200 && r.type === 'basic') {
            var copia = r.clone();
            c.put(req, copia).then(function () { return c.keys(); }).then(function (ks) { ks.forEach(function (k) { var u = new URL(k.url); if (u.pathname === url.pathname && u.search !== url.search) c.delete(k); }); }).catch(function () {});
          }
          return r;
        });
      });
    }).catch(function () { return fetch(req); }));
    return;
  }
  /* v15.14 (dueño: «al entrar es muy lento»): los dibujos sin versión (iconos/…webp, png, jpg) se enseñan al momento desde el teléfono y se
     comprueban detrás, sin hacer esperar: si cambió alguno, sale el nuevo en la siguiente entrada. Antes se preguntaba por cada uno en cada entrada. */
  if (url.origin === location.origin && !url.search && !req.headers.has('range') && /\/(iconos|texturas|mapa2d)\/.*\.(webp|png|jpe?g)$/.test(url.pathname)) {
    var red = caches.open(DIBUJOS).then(function (c) { return fetch(req, { cache: 'no-cache' }).then(function (r) { if (r && r.status === 200 && r.type === 'basic') return c.put(req, r.clone()).catch(function () {}).then(function () { return r; }); return r; }); });
    var vieja = caches.open(DIBUJOS).then(function (c) { return c.match(req); }).catch(function () {});
    e.respondWith(vieja.then(function (ya) { return ya || red.catch(function () { return fetch(req); }); }));
    e.waitUntil(red.catch(function () {}));
    return;
  }
  // todo lo demás se pide a internet; si no hay conexión, el juego muestra el aviso de Sin conexión
  e.respondWith(fetch(req, url.origin === location.origin ? { cache: 'no-cache' } : undefined));
});
/* v13.76: reintento 2 de publicación (Firebase Hosting falló dos veces) */
