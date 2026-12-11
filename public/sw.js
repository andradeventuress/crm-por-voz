// Service worker do CRM.
// REGRA DE PRIVACIDADE: nunca guardar páginas ou dados de clientes no
// aparelho. Só ficam em cache os arquivos estáticos do app (JS/CSS com hash,
// ícones) e a tela "sem conexão".
const VERSAO = "crm-v1";
const CACHE = `estatico-${VERSAO}`;
const PAGINA_OFFLINE = "/offline";
const PRE_CACHE = [PAGINA_OFFLINE, "/icones/192.png", "/icones/512.png"];

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRE_CACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (evento) => {
  const req = evento.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // Outros domínios (Supabase, IA etc.): o navegador cuida, sem cache.
  if (url.origin !== self.location.origin) return;

  // Navegação (abrir páginas): sempre pela rede. Sem internet → tela offline.
  if (req.mode === "navigate") {
    evento.respondWith(
      fetch(req).catch(() => caches.match(PAGINA_OFFLINE).then((r) => r || Response.error())),
    );
    return;
  }

  // Arquivos estáticos com hash no nome (nunca mudam) e ícones: cache primeiro.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icones/")) {
    evento.respondWith(
      caches.match(req).then(
        (salvo) =>
          salvo ||
          fetch(req).then((resp) => {
            if (resp.ok) {
              const copia = resp.clone();
              caches.open(CACHE).then((cache) => cache.put(req, copia));
            }
            return resp;
          }),
      ),
    );
  }
  // Todo o resto (dados, ações do servidor): rede, sem cache.
});
