/* Ana Beatriz Cabral — Anotações
   Service worker para publicar na raiz do GitHub Pages, ao lado do index.html.
   - Guarda o aplicativo para abrir mesmo sem internet.
   - Recebe o Web Push do servidor de avisos e mostra a notificação
     mesmo com o aplicativo fechado. */
const CACHE = 'anotacoes-grupo-cabral-v2'; /* v2: logo rosa nova + tema rosa principal */
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html')))
  );
});

/* Aviso vindo do servidor de avisos (Web Push).
   Payload esperado em JSON: { "title": "...", "body": "...", "id": "...", "url": "./index.html" } */
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) {
    data = { body: event.data ? event.data.text() : '' };
  }
  const title = data.title || 'Ana Beatriz Cabral — Anotações';
  const options = {
    body: data.body || 'Você tem um lembrete.',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: data.id ? 'lembrete-' + data.id : 'lembrete-grupo-cabral',
    renotify: true,
    vibrate: [200, 100, 200],
    data: { url: data.url || './index.html', id: data.id || null }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || './index.html';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(url).catch(() => {});
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});

/* Se o navegador trocar a inscrição push, avisa as janelas abertas para
   reenviarem a inscrição nova ao servidor de avisos. */
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      clients.forEach((client) => client.postMessage({ type: 'pushsubscriptionchange' }));
    })
  );
});
