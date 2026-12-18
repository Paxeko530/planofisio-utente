/* Guarda a aplicação no telemóvel para funcionar sem rede. Muda VERSAO quando publicar ficheiros novos. */
const VERSAO = "respirar-v6";
const FICHEIROS = ["./", "index.html", "instalar.html", "estilo.css", "logica.js", "plano.js", "app.js", "figura.js", "figuras-dados.js", "qrcode.js", "manual.html", "manual-conteudo.js",
  "manifest.webmanifest", "icones/icone.svg", "icones/icone-192.png", "icones/icone-512.png", "icones/apple-touch-icon.png"];

self.addEventListener("install", e => { e.waitUntil(caches.open(VERSAO).then(c => c.addAll(FICHEIROS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* Rede primeiro (para receber atualizações); sem rede, usa a cópia guardada. */
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(VERSAO).then(c => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
});
