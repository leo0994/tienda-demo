/*
 * Service worker de la tienda (PWA). Estrategia sencilla:
 * - Archivos de /_astro/ (nombres con hash, nunca cambian): primero la caché.
 * - Páginas: primero la red, para ver siempre lo último; sin conexión,
 *   la última copia guardada.
 * - Todo lo demás (Firebase, mapas): pasa directo, sin tocar.
 */
const VERSION = 'v1';
const CACHE = `tienda-${VERSION}`;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((claves) => Promise.all(claves.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;

  if (url.pathname.startsWith('/_astro/') || url.pathname.startsWith('/iconos/')) {
    evento.respondWith(
      caches.match(request).then(
        (guardada) =>
          guardada ??
          fetch(request).then((respuesta) => {
            const copia = respuesta.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copia));
            return respuesta;
          }),
      ),
    );
    return;
  }

  if (request.mode === 'navigate') {
    evento.respondWith(
      fetch(request)
        .then((respuesta) => {
          const copia = respuesta.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copia));
          return respuesta;
        })
        .catch(() =>
          caches
            .match(request)
            .then((guardada) => guardada ?? caches.match('/es/tienda/'))
            .then((r) => r ?? new Response('Sin conexión', { status: 503 })),
        ),
    );
  }
});
