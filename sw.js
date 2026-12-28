// Tür-Service-Worker: ./app/* kommt aus dem Cache (vom privaten Repo geladen), die Tür selbst aus Netz/Cache.
const DOOR = 'an-door-6'; // 0.97: + install.js (Fenster „Установить на iPad / iPhone“)
const DOOR_FILES = ['./', 'index.html', 'door.js', 'channel.js', 'fflate.js', 'manifest.json', 'icon-512.png', 'install.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(DOOR).then(c => c.addAll(DOOR_FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('an-door-') && k !== DOOR).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const scope = new URL(self.registration.scope);
  if (u.pathname.startsWith(scope.pathname + 'app/')) {
    e.respondWith(caches.keys().then(async ks => {
      for (const k of ks.filter(k => k.startsWith('an-app-'))) { const r = await (await caches.open(k)).match(u.href, { ignoreSearch: true }); if (r) return r; }
      if (e.request.mode === 'navigate') return Response.redirect(scope.href, 302); // 0.41: Programm noch nicht auf dem Gerät (z. B. neues Symbol) -> zur Tür
      return new Response('Not loaded yet – open Azubi Notes from the start page.', { status: 404 });
    }));
    return;
  }
  const rel = u.pathname.slice(scope.pathname.length); if (rel && !DOOR_FILES.includes(rel) && rel !== 'icon.svg') return; // 0.41: news.json, invite.json … nicht cachen
  e.respondWith(fetch(u.href, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(DOOR).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
