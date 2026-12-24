/* CartoVue offline helper: keeps the page, fonts and converter libraries so formats and local files work without a connection */
const C='cv-libs', SHELL=['./','index.html'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL).catch(()=>{})).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET') return;
  const lib=/(unpkg\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname)||u.origin===location.origin;
  if(!lib) return;                      /* map tiles and data are never cached here */
  e.respondWith(caches.open(C).then(async c=>{
    const hit=await c.match(e.request); const net=fetch(e.request).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(e.request,r.clone());return r}).catch(()=>hit);
    return hit||net;
  }));
});
