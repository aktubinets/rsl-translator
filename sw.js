// Работа без сети. Страница: сначала сеть (чтобы обновления приходили сразу), без сети — сохранённая копия.
// Библиотеки из vendor/ не меняются: берём сохранённые, а в первый раз скачиваем и запоминаем.
const CACHE = "rsl-v2";
self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(["./", "rsl-baza.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"])).catch(() => {}).then(() => self.skipWaiting())
));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;       // облако и чужие сайты не трогаем
  if (url.pathname.endsWith(".onnx")) return;                                     // большие файлы моделей не кэшируем
  const put = res => { if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; };
  if (url.pathname.includes("/vendor/")) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(put)));
  } else {
    e.respondWith(fetch(req).then(put).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match("./"))));
  }
});
