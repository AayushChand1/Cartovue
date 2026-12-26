/* CartoVue offline helper. The page itself always comes from the network when there is one, so updates show at once.
   Libraries and fonts have fixed versions, so they are kept. Map tiles and your data are never stored here. */
const C='cv-libs-2', SHELL=['./','index.html'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL).catch(()=>{})).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('cv-libs')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request, u=new URL(r.url); if(r.method!=='GET') return;
  const own=u.origin===location.origin, lib=/^(unpkg\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname);
  if(own&&/\/(index\.html)?$/.test(u.pathname)) e.respondWith(fetch(r).then(n=>{if(n.ok){const k=n.clone();caches.open(C).then(c=>c.put('./',k))}return n}).catch(()=>caches.match('./',{ignoreSearch:true}).then(h=>h||Response.error())));
  else if(lib) e.respondWith(caches.open(C).then(async c=>{
    const hit=await c.match(r,{ignoreVary:true}); if(hit&&(hit.type!=='opaque'||r.mode==='no-cors')) return hit;
    const n=await fetch(r); if(n.ok||n.type==='opaque') c.put(r,n.clone()); return n;
  }));
});
