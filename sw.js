// Service worker: guarda os jogos no celular para funcionarem sem internet.
// Estratégia "rede primeiro": com internet, sempre pega a versão mais nova
// (e atualiza o cache); sem internet, usa a cópia guardada.
const CACHE = 'treino-v1';
const ARQUIVOS = [
  './',
  './index.html',
  './jogo_de_acordes_violao.html',
  './jogo_campo_harmonico_violao.html',
  './jogo_de_acordes_piano.html',
  './jogo_campo_harmonico_piano.html',
  './manifest.webmanifest',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const mesmoSite = url.origin === self.location.origin;
  const fonte = url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com');
  if (!mesmoSite && !fonte) return;

  e.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp && (resp.ok || resp.type === 'opaque')) {
          const copia = resp.clone();
          caches.open(CACHE).then((c) => c.put(req, copia));
        }
        return resp;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html')))
  );
});
