// Service worker van de interne webapp: maakt hem installeerbaar en toont pushmeldingen.
// Bewust geen cache: klantgegevens horen niet offline op een telefoon te staan.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Avezaat & Evers', {
    body: d.body || '',
    icon: '/assets/img/app/intern-192.png',
    badge: '/assets/img/app/intern-badge-96.png',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    data: { url: d.url || '/intern/' }
  }));
});

// Klik op een melding: naar de pagina waar de melding over gaat.
// Dat gaat op drie manieren tegelijk, omdat telefoons verschillen:
// 1. het doel bewaren (alleen het adres, geen klantgegevens). Een webapp die helemaal dicht was, start op iPhone
//    altijd op de beginpagina; app.js ziet het bewaarde doel en gaat er alsnog heen.
// 2. een open venster een bericht sturen ("ga naar"), want navigate() werkt niet op elk toestel of elk venster.
// 3. geen venster open: een nieuw venster op het doel openen.
var MELD_CACHE = 'ae-melding', MELD_SLEUTEL = '/intern/__melding-doel';
function bewaarDoel(url) {
  if (!self.caches) return Promise.resolve();
  return caches.open(MELD_CACHE).then(function (c) {
    return c.put(MELD_SLEUTEL, new Response(JSON.stringify({ url: url, op: Date.now() }), { headers: { 'Content-Type': 'application/json' } }));
  }).catch(function () {});
}
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var doel = new URL((e.notification.data && e.notification.data.url) || '/intern/', self.location.origin);
  if (doel.origin !== self.location.origin) doel = new URL('/intern/', self.location.origin);
  var pad = doel.pathname + doel.search + doel.hash;
  e.waitUntil(bewaarDoel(pad).then(function () {
    return self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  }).then(function (lijst) {
    var c = null;
    for (var i = 0; i < lijst.length; i++) if (lijst[i].url.indexOf(self.location.origin + '/intern') === 0) { c = lijst[i]; break; }
    if (!c) return self.clients.openWindow(doel.href);
    try { c.postMessage({ type: 'ga-naar', url: pad }); } catch (x) {}
    return c.focus().catch(function () { return c; }).then(function (f) {
      var w = f || c;
      if ('navigate' in w) return w.navigate(doel.href).catch(function () {});
    });
  }));
});
