const CACHE_NAME = 'consulta-rapida-udp-v7.1';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './styles.css',
  './ultra.css',
  './tema-calido.css',
  './data.js',
  './extras.js',
  './cdss.js',
  './session-map.js',
  './config.js',
  './app.js',
  './ultra.js',
  './icon-72.png',
  './icon-96.png',
  './icon-128.png',
  './icon-144.png',
  './icon-152.png',
  './icon-192.png',
  './icon-384.png',
  './icon-512.png',
  './antibioticos-slides.html',
  './cuid2-u1-humanizado-slides.html',
  './cuid2-u2-proceso-slides.html',
  './cuid2-u3-iaas-slides.html',
  './cuid2-u4-tmsv-slides.html',
  './cuid2-u5-calculo-slides.html',
  './cuid2-u6-hidratacion-slides.html',
  './cuid2-u7-eliminacion-slides.html',
  './cuid2-u8-nutricion-slides.html',
  './cuid2-u9-balance-slides.html',
  './cuid2-u10-inhalatoria-slides.html',
  './cuid2-u11-rcp-slides.html',
  './cuid2-u12-visita-slides.html',
  './cuid2-u13-postmortem-slides.html',
  './fisio-u1-celular-slides.html',
  './fisio-u2-respiratoria-slides.html',
  './fisio-u3-cardiovascular-slides.html',
  './fisio-u4-endocrina-slides.html',
  './fisio-u5-renal-slides.html',
  './fisio-u6-neuro-slides.html',
  './fisio-u7-hematologia-slides.html',
  './unidad1-bases-slides.html',
  './unidad2-antiinfecciosos-slides.html',
  './unidad3-cardiovascular-slides.html',
  './unidad4-endocrina-slides.html',
  './unidad5-snc-slides.html',
  './unidad6-digestivo-slides.html',
  './guias-clinicas-2024-2025.md'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(k => k !== CACHE_NAME);
    await Promise.all(old.map(k => caches.delete(k)));
    await self.clients.claim();
    // Si había una versión anterior, recarga las pestañas abiertas para que muestren la nueva.
    if (old.length) {
      const tabs = await self.clients.matchAll({ type: 'window' });
      tabs.forEach(tab => tab.navigate(tab.url).catch(() => {}));
    }
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  // Primero la red, para que las correcciones se vean al recargar; la copia guardada sirve sin conexión.
  const sameOrigin = new URL(event.request.url).origin === self.location.origin;
  if (!sameOrigin) return;
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' }).then(response => {
      if (response && response.ok) {
        const clone = response.clone();
        event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone)));
      }
      return response;
    }).catch(async () => {
      const cached = await caches.match(event.request);
      if (cached) return cached;
      if (event.request.mode === 'navigate') return caches.match('./index.html');
      return Response.error();
    })
  );
});
