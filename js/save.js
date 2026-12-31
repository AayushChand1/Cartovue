'use strict';
/* ---------- projects, links, autosave ---------- */
const goodMark=v=>!!v&&typeof v==='object'&&typeof v.name==='string'&&[v.lng,v.lat,v.z].every(Number.isFinite);
let views=[LS.get('views')].flat().filter(goodMark);
function renderMarks(){
  $('#bmform input').placeholder=`Name this view`; $('#bmlist').innerHTML=views.length?views.map((v,i)=>`<div class="bm"><button data-act="bmgo" data-i="${i}">${icon('bookmark')}<span>${esc(v.name)}</span></button><button class="ib" data-act="bmdel" data-i="${i}" aria-label="Delete bookmark ${esc(v.name)}" title="Delete">${icon('trash')}</button></div>`).join(''):'<p class="fine">Save a place and compare mode to come back to it later.</p>';
}
$('#bmform').onsubmit=e=>{e.preventDefault();const i=$('#bmform input'),c=viewNow();views.push({name:i.value.trim()||`View ${views.length+1}`,lng:c.center[0],lat:c.center[1],z:c.zoom,b:c.bearing,p:c.pitch,mode:st.mode});LS.set('views',views);i.value='';renderMarks();toast('Bookmark saved')};

const cmpNow=()=>{const w=stage.clientWidth||1,h=stage.clientHeight||1,m=Math.min(w,h);return {sx:[...st.sx],sy:st.sy,fade:st.fade,lens:st.lens.map(c=>c?{x:c.x/w,y:c.y/h,r:c.r/m}:null),merged:[...st.merged]}};
const project=()=>({app:'CartoVue',v:2,mode:st.mode,linked:st.linked,view:viewNow(),cmp:cmpNow(),layout:{l:st.layout,o:structuredClone(st.lo)},maps:L.map(mapSpec)});
const starter=()=>({v:2,mode:'sbs',maps:[{base:{key:'lib'}},{base:{key:'dark'}}]});
/* projects and links can come from anyone, so only values CartoVue itself could have written get through */
const isObj=o=>!!o&&typeof o==='object'&&!Array.isArray(o), numIn=(v,a,b)=>v!==null&&v!==''&&typeof v!=='boolean'&&Number.isFinite(+v)?clamp(+v,a,b):undefined, oneOf=(v,list)=>list.includes(v)?v:undefined, text=(v,n)=>typeof v==='string'?v.slice(0,n):undefined;
const STY={...Object.fromEntries(['color','sc','c0','c1','c2','lc','lh'].map(k=>[k,v=>/^#[0-9a-f]{6}$/i.test(v)?v:undefined])),...Object.fromEntries(['op','so','po','mo'].map(k=>[k,v=>numIn(v,0,1)])),...Object.fromEntries(['br','ct','sa'].map(k=>[k,v=>numIn(v,-1,1)])),
  hu:v=>numIn(v,0,360),sw:v=>numIn(v,0,8),w:v=>numIn(v,.5,14),ld:v=>oneOf(v,['solid','dashed','dotted','dashdot']),rs:v=>oneOf(v,['nearest','linear']),ramp:v=>oneOf(v,[...Object.keys(RAMPS),'file','custom']),nr:v=>oneOf(v,NUMRAMPS),inv:v=>!!v,lf:v=>text(v,200),ls:v=>numIn(v,8,32),lw:v=>numIn(v,0,3),lz:v=>numIn(v,0,18),lt:v=>oneOf(v,['sans','serif']),ly:v=>oneOf(v,['regular','bold','italic','bolditalic']),lb:v=>oneOf(v,['outline','box','none']),lp:v=>oneOf(v,['above','below','left','right','center','along','level']),lu:v=>!!v,la:v=>!!v,by:v=>text(v,200)};
const POS=v=>oneOf(v,['top','bottom']), ALI=v=>oneOf(v,['left','center','right']), SIZ=v=>oneOf(v,['s','m','l']), OFF=v=>numIn(v,4,160), YES=v=>typeof v==='boolean'?v:undefined, LINE=v=>text(v,300);
const LO={std:{names:YES},cap:{pos:POS,align:ALI,off:OFF,style:v=>oneOf(v,['tab','pill','light','text']),size:SIZ,dot:YES},poster:{footnote:LINE,kicker:LINE,title:LINE,sub:LINE,pos:POS,align:ALI,off:OFF,size:SIZ,font:v=>oneOf(v,['serif','sans']),bg:v=>oneOf(v,['banner','glass','solid','none'])}};
const only=(o,rules)=>{const out={};if(isObj(o))for(const k in rules)if(Object.hasOwn(o,k)){const v=rules[k](o[k]);if(v!==undefined)out[k]=v}return out};
const cleanView=v=>{if(!isObj(v)||!Array.isArray(v.center))return null;const x=numIn(v.center[0],-1e4,1e4),y=numIn(v.center[1],-85,85);return x===undefined||y===undefined?null:{center:[x,y],zoom:numIn(v.zoom,0,22)??1.6,bearing:numIn(v.bearing,-360,360)??0,pitch:numIn(v.pitch,0,85)??0}};
const cleanSrc=s=>isObj(s)?{...(typeof s.url==='string'?{url:s.url}:{}),...(isObj(s.fc)?{fc:s.fc}:{}),...(s.file instanceof File?{file:s.file}:{})}:{};
const cleanBase=b=>isObj(b)?Object.hasOwn(BASES,String(b.key))?{key:b.key}:typeof b.url==='string'||b.file instanceof File?{...cleanSrc(b),name:text(b.name,80),opts:isObj(b.opts)?b.opts:{}}:{key:'lib'}:{key:'lib'};
const cleanMaps=ms=>(Array.isArray(ms)?ms:[]).filter(isObj).slice(0,MAX).map(m=>({name:text(m.name,80)||'',base:cleanBase(m.base),baseOp:numIn(m.baseOp,0,1)??1,view:cleanView(m.view),groups:(Array.isArray(m.groups)?m.groups:[]).map(g=>isObj(g)?{name:text(g.name,80)||'Group',open:g.open!==false,vis:g.vis!==false}:{}),
  layers:(Array.isArray(m.layers)?m.layers:[]).filter(isObj).map(y=>({title:text(y.title,200)||'Layer',src:cleanSrc(y.src),opts:isObj(y.opts)?y.opts:{},part:text(y.part,400),sty:only(y.sty,STY),vis:y.vis!==false,grp:Number.isInteger(y.grp)?y.grp:undefined,rev:(Array.isArray(y.rev)?y.rev:[]).filter(r=>isObj(r)&&Number.isInteger(r.i)&&r.i>=0&&typeof r.h==='string'&&typeof r.v==='string').map(r=>({i:r.i,h:r.h.slice(0,40),v:r.v.slice(0,500)}))}))}));
function cleanCmp(c,n){
  c=isObj(c)?c:{}; const arr=a=>Array.isArray(a)?a:[], sx=arr(c.sx).map(v=>numIn(v,.05,.95)), good=sx.length===(n===3?2:1)&&!sx.includes(undefined)&&(n!==3||sx[0]<sx[1]);
  return {sx:good?sx:n===3?[1/3,2/3]:[.5],sy:numIn(c.sy,.05,.95)??.5,fade:numIn(c.fade,0,1)??.5,merged:arr(c.merged).filter(g=>{const [,a,b]=String(g).match(/^(\d)-(\d)$/)||[];return a>0&&a<b&&b<n}),
    lens:arr(c.lens).slice(0,n).map(z=>{if(!isObj(z))return null;const x=numIn(z.x,0,1),y=numIn(z.y,0,1),r=numIn(z.r,.01,.48);return [x,y,r].includes(undefined)?null:{x,y,r}})};
}
function applyProject(p){
  const maps=cleanMaps(p.maps); if(!maps.length) maps.push(...starter().maps); const lay=isObj(p.layout)?p.layout:null;   /* read first, so a damaged file can't leave the page half built */
  hidePoint(); closeMenus(); ui.y=ui.base=null; while(L.length) dropMap(L[0]);
  startView={center:[10,30],zoom:1.6,bearing:0,pitch:0,...(cleanView(p.view)||{})}; st.linked=p.linked!==false; st.mode=['sbs','swipe','lens','fade'].includes(p.mode)?p.mode:'sbs';
  st.layout=lay&&Object.hasOwn(LAYS,String(lay.l))?lay.l:'standard'; st.lo=structuredClone(DEFLO); if(lay&&isObj(lay.o)) for(const k in LO) Object.assign(st.lo[k],only(lay.o[k],LO[k]));
  maps.forEach(m=>restoreMap(m));
  const n=L.length, c=cleanCmp(p.cmp,n), w=stage.clientWidth, h=stage.clientHeight; st.n=n; st.sx=c.sx; st.sy=c.sy; st.fade=c.fade; st.merged=new Set(c.merged); st.lens=c.lens.map(z=>z&&{x:z.x*w,y:z.y*h,r:Math.max(50,z.r*Math.min(w,h))});
  applyMode(); applyLayout(); renderPanel(); readout(); saveSoon();
}
const legacyMap=(url,base,extra={})=>{const k=url&&keyForUrl(url);return k?{base:{key:k},...extra}:{base:{key:BASES[base]?base:'lib'},...extra,layers:[...(url?[{title:labelOf(url),src:{url},sty:extra.sty||{}}]:[]),...(extra.layers||[])]}};

/* links hold everything except uploaded files */
const slim=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined&&v!==''&&v!==null&&!(typeof v==='object'&&!Array.isArray(v)&&!Object.keys(v).length)));
function makeHash(){
  const c=viewNow(), r=(v,n)=>+v.toFixed(n), cm=cmpNow();
  const s={m:L.map(l=>slim({n:l.name,b:l.base.key||(l.base.url?'='+l.base.url:'lib'),bo:l.base.opts,o:l.baseOp<1?l.baseOp:undefined,v:apart()?(v=>[r(v.center[0],5),r(v.center[1],5),r(v.zoom,2),r(v.bearing,1),r(v.pitch,1)])(viewOf(l.gl)):undefined,l:l.layers.filter(y=>y.src.url).map(y=>slim({u:y.src.url,t:y.title,p:y.item?y.item.part:y.part,s:y.sty,o:y.opts,h:y.vis?undefined:1,g:y.grp?groupsOf(l).indexOf(y.grp):undefined})),g:l.layers.some(y=>y.grp&&y.src.url)?groupsOf(l).map(g=>[g.name,+g.open,+g.vis]):undefined})),
    c:slim({x:cm.sx.map(v=>r(v,3)),y:r(cm.sy,3),f:r(cm.fade,3),l:cm.lens.length?cm.lens.map(z=>z&&[r(z.x,3),r(z.y,3),r(z.r,3)]):undefined,g:cm.merged.length?cm.merged:undefined}),...(st.layout!=='standard'?{y:st.layout,q:st.lo}:{}),...(st.linked?{}:{u:1})};
  return new URLSearchParams({v:2,lat:r(c.center[1],5),lng:r(c.center[0],5),z:r(c.zoom,2),...(Math.abs(c.bearing)>.1?{b:r(c.bearing,1)}:{}),...(c.pitch>.5?{p:r(c.pitch,1)}:{}),m:st.mode,s:JSON.stringify(s)}).toString();
}
function readHash(h){
  const q=Object.fromEntries(new URLSearchParams(h)), num2=(v,d)=>isFinite(parseFloat(v))?parseFloat(v):d;
  if(q.v==='2'&&q.s){
    const s=JSON.parse(q.s), c=s.c||{};
    return {v:2,mode:q.m,linked:!s.u,view:{center:[num2(q.lng,10),clamp(num2(q.lat,30),-85,85)],zoom:num2(q.z,1.6),bearing:num2(q.b,0),pitch:num2(q.p,0)},cmp:{sx:c.x,sy:c.y,fade:c.f,lens:(Array.isArray(c.l)?c.l:[]).map(z=>z&&{x:z[0],y:z[1],r:z[2]}),merged:c.g},layout:s.y?{l:s.y,o:s.q}:null,
      maps:(s.m||[]).filter(isObj).map(m=>({name:m.n,base:String(m.b||'').startsWith('=')?{url:m.b.slice(1),opts:m.bo}:{key:m.b},baseOp:m.o??1,view:Array.isArray(m.v)?{center:[m.v[0],m.v[1]],zoom:m.v[2],bearing:m.v[3],pitch:m.v[4]}:null,groups:(Array.isArray(m.g)?m.g:[]).map(g=>Array.isArray(g)?{name:g[0],open:g[1]!==0,vis:g[2]!==0}:{}),layers:(m.l||[]).map(y=>({title:y.t,grp:y.g,src:{url:y.u},part:y.p??'',sty:y.s||{},opts:y.o||{},vis:!y.h}))}))};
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
    let p=d; if(d.v!==2) p=fromV1(d); else for(const m of d.maps||[]){if(m&&m.base&&m.base.file)m.base.file=fromB64(m.base.file);for(const y of m&&m.layers||[])if(y&&y.src&&y.src.file)y.src.file=fromB64(y.src.file)}
    if(!cleanMaps(p.maps).length) throw Error('This project file is damaged. It has no maps in it.');
    const before=project(), marks=Array.isArray(p.bookmarks)?p.bookmarks.filter(goodMark):[]; if(marks.length){const have=new Set(views.map(v=>v.name+v.lng+v.lat));views.push(...marks.filter(v=>!have.has(v.name+v.lng+v.lat)));LS.set('views',views)}
    applyProject(p); toast('Project opened',{action:'Go back',run:()=>applyProject(before)});
  }catch(e){toast(`${f.name}: ${friendly(e)}`,{err:true})}finally{done()}
}
$('#projfile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)openProject(f)};

/* autosave: the workspace, with uploaded data, is kept in this browser only. Big data is written once, not on every change */
const DB={open(){return this.p||=new Promise((ok,no)=>{const r=indexedDB.open('cartovue',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})},
  async run(mode,fn){const db=await this.open();return new Promise((ok,no)=>{const t=db.transaction('kv',mode),q=fn(t.objectStore('kv'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error||Error('Storage is full'))})},
  get(k){return this.run('readonly',s=>s.get(k))},set(k,v){return this.run('readwrite',s=>s.put(v,k))},keys(){return this.run('readonly',s=>s.getAllKeys())},del(ks){return this.run('readwrite',s=>{ks.forEach(k=>s.delete(k))})}};
const heavy=new WeakMap(); let embed=false, lastHash='', warnedBig=false, saving=Promise.resolve(), booted=false;
const keep=o=>{const src=o&&(o.fc||o.file);if(!src)return o;if(!heavy.has(src))heavy.set(src,'h:'+Date.now().toString(36)+Math.random().toString(36).slice(2));const {fc,file,...rest}=o;return {...rest,ref:heavy.get(src),kind:fc?'fc':'file',_src:src}};
/* a comparison opened from a link counts as someone else's until its maps or layers change */
let sharedAs=''; const shape=p=>JSON.stringify(cleanMaps(p.maps).map(m=>[m.base.key||m.base.url||'file',m.layers.map(y=>y.src&&y.src.url||'file')]));
async function autosave(){
  if(!L.length||!booted) return; const h=makeHash(); if(h!==lastHash){lastHash=h;try{history.replaceState(null,'','#'+h+(embed?'&embed=1':''))}catch{}} if(embed||rec) return;
  const p=project(), big=[]; const strip=o=>{const k=keep(o);if(k&&k._src){big.push([k.ref,k._src]);delete k._src}return k}; p.maps.forEach(m=>{m.base=strip(m.base);m.layers.forEach(y=>y.src=strip(y.src))});
  const now={hash:h,project:p,shared:!!sharedAs&&sharedAs===shape(p),at:Date.now()};
  try{const have=new Set(big.length?await DB.keys():[]); for(const [k,v] of big) if(!have.has(k)){await DB.set(k,v);have.add(k)} await DB.set('last',now); await DB.set(tabKey,now); await sweep()}
  catch(e){console.warn('Autosave',e); if(big.length&&!warnedBig){warnedBig=true;toast('Your browser can’t keep this data after a reload. Save a project file to be safe.',{action:'Save',run:saveProject})}}
}
/* every tab keeps its own copy too, so two open tabs don't undo each other. Copies from old tabs and data nobody uses are cleared out */
const tabKey=(()=>{const mk=()=>'tab:'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);try{let k=sessionStorage.getItem('cv-tab');if(!k)sessionStorage.setItem('cv-tab',k=mk());return k}catch{return mk()}})();
async function sweep(){
  const all=(await DB.keys()).map(String), used=new Set(), tabs=[]; for(const k of all.filter(k=>k.startsWith('tab:'))){const v=await DB.get(k);if(v)tabs.push([k,v])}
  tabs.sort((a,b)=>b[1].at-a[1].at); const old=tabs.filter(([k,v],i)=>k!==tabKey&&(i>=6||Date.now()-v.at>3*864e5)), kept=tabs.filter(x=>!old.includes(x)).map(x=>x[1]);
  for(const s of [await DB.get('last'),await DB.get('prev'),...kept]) if(s) s.project.maps.forEach(m=>[m.base,...m.layers.map(y=>y.src)].forEach(o=>o&&o.ref&&used.add(o.ref)));
  const gone=[...old.map(x=>x[0]),...all.filter(k=>k.startsWith('h:')&&!used.has(k))]; if(gone.length) await DB.del(gone);
}
const saveSoon=debounce(()=>{saving=saving.then(autosave,autosave)},500);
async function wake(p){for(const m of p.maps){const get=async o=>{if(!o||!o.ref)return o;const v=await DB.get(o.ref);if(!v)return {};heavy.set(v,o.ref);const {ref,kind,...rest}=o;return {...rest,[kind]:v}};m.base=await get(m.base);for(const y of m.layers)y.src=await get(y.src)}return p}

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
