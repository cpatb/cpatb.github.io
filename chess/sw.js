// Change this version whenever any file changes.
const V="chess-1";
const F=["./","index.html","chess.js","openings.json","outfit.woff2","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("chess-")&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  // Page: newest version when online, saved copy when offline. Other files: saved copy first.
  if(e.request.mode==="navigate")e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put("index.html",c))}return r}).catch(()=>caches.match("index.html")));
  else e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
