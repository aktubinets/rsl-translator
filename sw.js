// Кэш этого приложения отделён от других сайтов на том же домене GitHub Pages.
const SCOPE = self.registration.scope;
const PREFIX = "salem:" + SCOPE + ":";
const CACHE = PREFIX + "pilot-1";
const SHELL = ["./", "index.html", "rsl-baza.html", "rsl-phrases.html",
  "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png",
  "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", event => event.waitUntil((async()=>{
  const cache = await caches.open(CACHE);
  await cache.addAll(SHELL.map(file=>new Request(new URL(file,SCOPE),{cache:"reload"})));
  await self.skipWaiting();
})()));
self.addEventListener("activate", event => event.waitUntil((async()=>{
  const keys = await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener("fetch", event => {
  const req=event.request, url=new URL(req.url);
  if(req.method!=="GET" || !req.url.startsWith(SCOPE) || url.pathname.endsWith(".onnx") || req.headers.has("range"))return;
  const vendor=url.pathname.includes("/vendor/");
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(vendor){
      const saved=await cache.match(req);
      if(saved)return saved;
    }
    try{
      const res=await fetch(req);
      if(res.ok && res.status===200){
        try{await cache.put(req,res.clone());}catch{/* При переполнении хранилища всё равно показываем сетевой ответ. */}
      }
      return res;
    }catch{
      const saved=await cache.match(req,{ignoreSearch:true});
      if(saved)return saved;
      // Отсутствующая модель не должна получать HTML вместо бинарного файла.
      if(req.mode==="navigate")return (await cache.match(new URL("./",SCOPE)))||Response.error();
      return new Response("",{status:503});
    }
  })());
});
