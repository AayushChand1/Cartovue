'use strict';
/* ---------- projects, links, autosave ---------- */
let views=LS.get('views')||[];
function renderMarks(){
  $('#bmform input').placeholder=`Name this view`; $('#bmlist').innerHTML=views.length?views.map((v,i)=>`<div class="bm"><button data-act="bmgo" data-i="${i}">${icon('bookmark')}<span>${esc(v.name)}</span></button><button class="ib" data-act="bmdel" data-i="${i}" aria-label="Delete bookmark ${esc(v.name)}" title="Delete">${icon('trash')}</button></div>`).join(''):'<p class="fine">Save a place and compare mode to come back to it later.</p>';
}
$('#bmform').onsubmit=e=>{e.preventDefault();const i=$('#bmform input'),c=viewNow();views.push({name:i.value.trim()||`View ${views.length+1}`,lng:c.center[0],lat:c.center[1],z:c.zoom,b:c.bearing,p:c.pitch,mode:st.mode});LS.set('views',views);i.value='';renderMarks();toast('Bookmark saved')};

const cmpNow=()=>{const w=stage.clientWidth||1,h=stage.clientHeight||1,m=Math.min(w,h);return {sx:[...st.sx],sy:st.sy,fade:st.fade,lens:st.lens.map(c=>c?{x:c.x/w,y:c.y/h,r:c.r/m}:null),merged:[...st.merged]}};
const project=()=>({app:'CartoVue',v:2,mode:st.mode,linked:st.linked,view:viewNow(),cmp:cmpNow(),layout:{l:st.layout,o:structuredClone(st.lo)},maps:L.map(mapSpec)});
const starter=()=>({v:2,mode:'sbs',maps:[{base:{key:'lib'}},{base:{key:'dark'}}]});
function applyProject(p){
  hidePoint(); closeMenus(); ui.y=ui.base=null; while(L.length) dropMap(L[0]);
  startView={center:[10,30],zoom:1.6,bearing:0,pitch:0,...(p.view||{})}; st.linked=p.linked!==false; st.mode=['sbs','swipe','lens','fade'].includes(p.mode)?p.mode:'sbs';
  if(p.layout){st.layout=LAYS[p.layout.l]?p.layout.l:'standard';st.lo=structuredClone(DEFLO);for(const k in st.lo)Object.assign(st.lo[k],(p.layout.o||{})[k])}else{st.layout='standard';st.lo=structuredClone(DEFLO)}
  const maps=(p.maps||[]).slice(0,MAX); (maps.length?maps:starter().maps).forEach(m=>restoreMap({...m,base:m.base&&(BASES[m.base.key]||m.base.url||m.base.file)?m.base:{key:'lib'}}));
  const c=p.cmp||{}, n=L.length, w=stage.clientWidth, h=stage.clientHeight; st.n=n; st.sx=c.sx&&c.sx.length===(n===3?2:1)?c.sx:n===3?[1/3,2/3]:[.5]; st.sy=c.sy??.5; st.fade=c.fade??.5; st.merged=new Set(c.merged||[]); st.lens=(c.lens||[]).slice(0,n).map(z=>z&&{x:z.x*w,y:z.y*h,r:Math.max(50,z.r*Math.min(w,h))});
  applyMode(); applyLayout(); renderPanel(); readout(); saveSoon();
}
const legacyMap=(url,base,extra={})=>{const k=url&&keyForUrl(url);return k?{base:{key:k},...extra}:{base:{key:BASES[base]?base:'lib'},...extra,layers:[...(url?[{title:labelOf(url),src:{url},sty:extra.sty||{}}]:[]),...(extra.layers||[])]}};

/* links hold everything except uploaded files */
const slim=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined&&v!==''&&v!==null&&!(typeof v==='object'&&!Array.isArray(v)&&!Object.keys(v).length)));
function makeHash(){
  const c=viewNow(), r=(v,n)=>+v.toFixed(n), cm=cmpNow();
  const s={m:L.map(l=>slim({n:l.name,b:l.base.key||(l.base.url?'='+l.base.url:'lib'),bo:l.base.opts,o:l.baseOp<1?l.baseOp:undefined,l:l.layers.filter(y=>y.src.url).map(y=>slim({u:y.src.url,t:y.title,p:y.item?y.item.part:y.part,s:y.sty,o:y.opts,h:y.vis?undefined:1}))})),
    c:slim({x:cm.sx.map(v=>r(v,3)),y:r(cm.sy,3),f:r(cm.fade,3),l:cm.lens.length?cm.lens.map(z=>z&&[r(z.x,3),r(z.y,3),r(z.r,3)]):undefined,g:cm.merged.length?cm.merged:undefined}),...(st.layout!=='standard'?{y:st.layout,q:st.lo}:{}),...(st.linked?{}:{u:1})};
  return new URLSearchParams({v:2,lat:r(c.center[1],5),lng:r(c.center[0],5),z:r(c.zoom,2),...(Math.abs(c.bearing)>.1?{b:r(c.bearing,1)}:{}),...(c.pitch>.5?{p:r(c.pitch,1)}:{}),m:st.mode,s:JSON.stringify(s)}).toString();
}
function readHash(h){
  const q=Object.fromEntries(new URLSearchParams(h)), num2=(v,d)=>isFinite(parseFloat(v))?parseFloat(v):d;
  if(q.v==='2'&&q.s){
    const s=JSON.parse(q.s), c=s.c||{};
    return {v:2,mode:q.m,linked:!s.u,view:{center:[num2(q.lng,10),clamp(num2(q.lat,30),-85,85)],zoom:num2(q.z,1.6),bearing:num2(q.b,0),pitch:num2(q.p,0)},cmp:{sx:c.x,sy:c.y,fade:c.f,lens:(c.l||[]).map(z=>z&&{x:z[0],y:z[1],r:z[2]}),merged:c.g},layout:s.y?{l:s.y,o:s.q}:null,
      maps:(s.m||[]).map(m=>({name:m.n,base:String(m.b||'').startsWith('=')?{url:m.b.slice(1),opts:m.bo}:{key:m.b},baseOp:m.o??1,layers:(m.l||[]).map(y=>({title:y.t,src:{url:y.u},part:y.p??'',sty:y.s||{},opts:y.o||{},vis:!y.h}))}))};
  }
  const urls=[0,1,2,3].map(i=>q['s'+i]).filter(Boolean); if(!urls.length&&!q.lng) return null;   /* links made before version 2 */
  return {v:2,mode:q.m,view:{center:[num2(q.lng,10),clamp(num2(q.lat,30),-85,85)],zoom:num2(q.z,1.6),bearing:0,pitch:0},maps:(urls.length?urls:[BASES.lib.url,BASES.dark.url]).map(u=>legacyMap(u,q.b))};
}

/* project files */
const toB64=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.slice(r.result.indexOf(',')+1));r.onerror=()=>no(r.error);r.readAsDataURL(f)});
const fromB64=o=>new File([Uint8Array.from(atob(o.b64),c=>c.charCodeAt(0))],o.name||'data');
async function saveProject(){
  const done=busy('Saving project…');
  try{const p=project(), pack=async s=>s&&s.file instanceof File?{...s,file:{name:s.file.name,b64:await toB64(s.file)}}:s;
    for(const m of p.maps){m.base=await pack(m.base);for(const y of m.layers)y.src=await pack(y.src)} p.bookmarks=views;
    download(new Blob([JSON.stringify(p)],{type:'application/json'}),fileName()+'.cartovue.json'); toast('Project saved, including uploaded data')}catch(e){toast(friendly(e),{err:true})}finally{done()}
}
function fromV1(d){   /* session files from the first version */
  const src=s=>s.file?{file:fromB64(s.file)}:s.raw?{url:s.raw}:null, base=d.custom&&d.base==='custom'&&d.custom.styleObj?{file:new File([JSON.stringify(d.custom.styleObj)],'basemap.json'),name:String(d.custom.name||'').replace(/^Custom: /,'')}:{key:BASES[d.base]?d.base:'lib'};
  return {v:2,mode:d.mode,view:d.view?{center:[d.view.lng,d.view.lat],zoom:d.view.z,bearing:d.view.b||0,pitch:d.view.p||0}:undefined,layout:d.layout,bookmarks:d.views,
    maps:(d.sources||[]).map(s=>{const k=!s.file&&s.raw&&keyForUrl(s.raw), own=k||s.baseOnly?null:src(s), lay=(o,t)=>({title:o.label||t,src:src(o)||{},sty:o.sty||{},vis:o.vis!==false});
      return {name:s.custom||'',base:k?{key:k}:base,baseOp:k&&s.sty?s.sty.mo??1:1,layers:[...(own?[{title:stem(s.label||(s.file&&s.file.name)||s.title||(s.raw?labelOf(s.raw):'Layer')),src:own,sty:s.sty||{},vis:true}]:[]),...(s.ovs||[]).filter(o=>o.file||o.raw).map(o=>lay(o,'Layer'))]}})};
}
async function openProject(f){
  const done=busy(`Opening ${f.name}…`);
  try{
    let d; try{d=JSON.parse(await f.text())}catch{throw Error('This file isn’t a CartoVue project.')} if(!d||d.app!=='CartoVue') throw Error('This file isn’t a CartoVue project.');
    let p=d; if(d.v!==2) p=fromV1(d); else for(const m of d.maps||[]){if(m.base&&m.base.file)m.base.file=fromB64(m.base.file);for(const y of m.layers||[])if(y.src&&y.src.file)y.src.file=fromB64(y.src.file)}
    const before=project(), marks=p.bookmarks; if(Array.isArray(marks)&&marks.length){const have=new Set(views.map(v=>v.name+v.lng+v.lat));views.push(...marks.filter(v=>!have.has(v.name+v.lng+v.lat)));LS.set('views',views)}
    applyProject(p); toast('Project opened',{action:'Go back',run:()=>applyProject(before)});
  }catch(e){toast(`${f.name}: ${friendly(e)}`,{err:true})}finally{done()}
}
$('#projfile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)openProject(f)};

/* autosave: the workspace, with uploaded data, is kept in this browser only. Big data is written once, not on every change */
const DB={open(){return this.p||=new Promise((ok,no)=>{const r=indexedDB.open('cartovue',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})},
  async run(mode,fn){const db=await this.open();return new Promise((ok,no)=>{const t=db.transaction('kv',mode),q=fn(t.objectStore('kv'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error||Error('Storage is full'))})},
  get(k){return this.run('readonly',s=>s.get(k))},set(k,v){return this.run('readwrite',s=>s.put(v,k))},keys(){return this.run('readonly',s=>s.getAllKeys())},del(ks){return this.run('readwrite',s=>{ks.forEach(k=>s.delete(k))})}};
const heavy=new WeakMap(), stored=new Set(); let embed=false, lastHash='', warnedBig=false, saving=Promise.resolve(), booted=false;
const keep=o=>{const src=o&&(o.fc||o.file);if(!src)return o;if(!heavy.has(src))heavy.set(src,'h:'+Date.now().toString(36)+Math.random().toString(36).slice(2));const {fc,file,...rest}=o;return {...rest,ref:heavy.get(src),kind:fc?'fc':'file',_src:src}};
/* a comparison opened from a link counts as someone else's until its maps or layers change */
let sharedAs=''; const shape=p=>JSON.stringify(p.maps.map(m=>[m.base.key||m.base.url||'file',m.layers.map(y=>y.src&&y.src.url||'file')]));
async function autosave(){
  if(!L.length||!booted) return; const h=makeHash(); if(h!==lastHash){lastHash=h;try{history.replaceState(null,'','#'+h+(embed?'&embed=1':''))}catch{}} if(embed||rec) return;
  const p=project(), big=[]; const strip=o=>{const k=keep(o);if(k&&k._src){big.push([k.ref,k._src]);delete k._src}return k}; p.maps.forEach(m=>{m.base=strip(m.base);m.layers.forEach(y=>y.src=strip(y.src))});
  try{for(const [k,v] of big) if(!stored.has(k)){await DB.set(k,v);stored.add(k)} await DB.set('last',{hash:h,project:p,shared:!!sharedAs&&sharedAs===shape(p)}); await sweep()}
  catch(e){console.warn('Autosave',e); if(big.length&&!warnedBig){warnedBig=true;toast('Your browser can’t keep this data after a reload. Save a project file to be safe.',{action:'Save',run:saveProject})}}
}
async function sweep(){const used=new Set(), scan=s=>s&&s.project.maps.forEach(m=>[m.base,...m.layers.map(y=>y.src)].forEach(o=>o&&o.ref&&used.add(o.ref))), all=await DB.keys(), hs=all.filter(k=>String(k).startsWith('h:')); if(!hs.length)return; scan(await DB.get('last')); scan(await DB.get('prev')); const gone=hs.filter(k=>!used.has(k)); if(gone.length){await DB.del(gone);gone.forEach(k=>stored.delete(k))}}
const saveSoon=debounce(()=>{saving=saving.then(autosave,autosave)},500);
async function wake(p){for(const m of p.maps){const get=async o=>{if(!o||!o.ref)return o;const v=await DB.get(o.ref);if(!v)return {};heavy.set(v,o.ref);stored.add(o.ref);const {ref,kind,...rest}=o;return {...rest,[kind]:v}};m.base=await get(m.base);for(const y of m.layers)y.src=await get(y.src)}return p}

const uploads=()=>L.reduce((n,l)=>n+(l.base.file?1:0)+l.layers.filter(y=>!y.src.url).length,0), local=()=>/^file:|^https?:\/\/(localhost|127\.|\[::1\])/.test(location.href);
const pageUrl=()=>location.href.split('#')[0]+'#'+makeHash();
const copyText=async(t,ok)=>{try{await navigator.clipboard.writeText(t);toast(ok);return true}catch{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';(document.querySelector('dialog[open]')||document.body).append(a);a.select();const did=document.execCommand('copy');a.remove();toast(did?ok:'Your browser blocked copying.',{err:!did});return did}};
async function offline(){
  if(!('serviceWorker' in navigator)||!/^https?:/.test(location.protocol)) return toast('Offline use needs CartoVue to be opened from a web address, not as a file. The README explains how.',{err:true});
  const done=busy('Saving the converters…');
  try{
    if(!await navigator.serviceWorker.getRegistration()) await navigator.serviceWorker.register('sw.js'); const c=await caches.open('cv-libs-2'), urls=[...Object.values(CDN).filter(u=>/\.js$/.test(u)),CDN.sql+'sql-wasm.js',CDN.sql+'sql-wasm.wasm',...$$('script[src],link[rel=stylesheet]').map(e=>e.src||e.href)]; let bad=0;
    const put=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u);await c.put(u,r.clone());return r}; await Promise.all(urls.map(async u=>{try{const r=await put(u);if(/fonts\.googleapis/.test(u))await Promise.all([...(await r.text()).matchAll(/url\((https:[^)]+)\)/g)].map(m=>put(m[1]).catch(()=>{})))}catch{bad++}}));
    if(bad) throw Error('Some converters couldn’t be saved. Check your connection and try again.'); toast('Ready. CartoVue and your own files now open without a connection. Online basemaps still need one.');
  }catch(e){toast(friendly(e),{err:true})}finally{done()}
}
