// Guarda apenas os arquivos do aplicativo, para ele abrir mais rápido.
// Dados e login (Supabase) nunca passam por aqui nem ficam salvos.
const CACHE = "maximizze-app-v10";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./maskable-512.png", "./apple-touch-icon.png", "./favicon.svg"];
const CDN_HOSTS = ["cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Avisos no celular: o texto chega criptografado e só este aparelho consegue ler.
self.addEventListener("push", (e) => {
  let a = {};
  try { a = e.data.json(); } catch (err) { /* sem texto: usa o padrão */ }
  e.waitUntil(self.registration.showNotification(a.titulo || "Maximizze Manager", {
    body: a.texto || "Há posts esperando por você.", icon: "./icon-192.png", badge: "./icon-192.png", tag: "maximizze-posts", renotify: true,
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((abas) => {
    const aba = abas.find((c) => c.url.startsWith(self.registration.scope));
    if (aba) { aba.postMessage("abrir-aprovar"); return aba.focus(); }
    return self.clients.openWindow("./index.html?abrir=aprovar");
  }));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && !CDN_HOSTS.includes(url.hostname)) return;
  // Sempre tenta a versão mais nova; sem internet, usa a guardada.
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then((hit) => hit || (e.request.mode === "navigate" ? caches.match("./index.html") : Response.error())))
  );
});
