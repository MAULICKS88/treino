// Service worker: guarda os jogos no celular para funcionarem sem internet.
// Estratégia "rede primeiro": com internet, sempre confere no site se há versão nova
// (sem aceitar a cópia que o navegador guardou por conta própria) e atualiza o cache.
// Sem internet, usa a cópia guardada.
const CACHE = 'treino-v8';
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
  // 'reload': cada arquivo vem do site, e não da memória do navegador, para a cópia guardada ser a mais nova
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ARQUIVOS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// resposta que veio de um redirecionamento não pode abrir uma página: vira uma cópia limpa
const limpa = (r) => (r.redirected ? r.blob().then((b) => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : r);

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const mesmoSite = url.origin === self.location.origin;
  const fonte = url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com');
  if (!mesmoSite && !fonte) return;

  // 'no-cache': o navegador pergunta ao site se o arquivo mudou antes de usar a cópia dele
  const rede = mesmoSite ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(limpa) : fetch(req);
  e.respondWith(
    rede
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
