/* CartoVue offline helper. The page and its own files always come from the network when there is one, so updates show at once.
   Libraries and fonts have fixed versions, so they are kept. Map tiles and your data are never stored here.
   A new file in css/ or js/ must be added to OWN as well, or it will be missing offline. */
const C='cv-libs-2';
const OWN=['./','favicon.svg',
  ...['base','panel','map','dialogs','screens'].map(n=>`css/${n}.css`),
  ...['theme','basics','read','maps','compare','panel','labels','present','point','export','save','layers','review','borders','actions','start'].map(n=>`js/${n}.js`)];
const at=u=>new URL(u,self.registration.scope).href, own=new Set(OWN.map(at));
const LIB=/^(unpkg\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/;

/* always asks the server whether a file changed, so the page and its scripts never come from different versions */
const fresh=u=>fetch(u,{cache:'no-cache'});

self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>Promise.all(OWN.map(async u=>{
  const r=await fresh(at(u)); if(r.ok) await c.put(at(u),r);
}))).catch(()=>{}).then(()=>self.skipWaiting())));

self.addEventListener('activate',e=>e.waitUntil(caches.keys()
  .then(ks=>Promise.all(ks.filter(k=>k.startsWith('cv-libs')&&k!==C).map(k=>caches.delete(k))))
  .then(()=>self.clients.claim())));

async function ownFile(key){
  const c=await caches.open(C);
  try{const n=await fresh(key); if(n.ok) await c.put(key,n.clone()); return n}
  catch{return await c.match(key)||Response.error()}
}
async function library(r){
  const c=await caches.open(C), hit=await c.match(r,{ignoreVary:true});
  if(hit&&(hit.type!=='opaque'||r.mode==='no-cors')) return hit;
  const n=await fetch(r); if(n.ok||n.type==='opaque') c.put(r,n.clone()); return n;
}
self.addEventListener('fetch',e=>{
  const r=e.request, u=new URL(r.url); if(r.method!=='GET') return;
  const key=(u.origin+u.pathname).replace(/\/index\.html$/,'/');
  if(own.has(key)) e.respondWith(ownFile(key));
  else if(LIB.test(u.hostname)) e.respondWith(library(r));
});
