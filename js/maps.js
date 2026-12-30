'use strict';
/* ---------- maps and layers ---------- */
/* sw: water, land, green, road. Used for the little pictures in the basemap gallery */
const BASES={
  lib:{name:'Liberty',by:'OpenFreeMap',url:'https://tiles.openfreemap.org/styles/liberty',sw:['#a0c8f0','#f8f4f0','#cfe3bf','#fff','#fc8']},
  bright:{name:'Bright',by:'OpenFreeMap',url:'https://tiles.openfreemap.org/styles/bright',sw:['#a0c8f0','#f4f1ea','#d0e6b8','#fff','#fea']},
  positron:{name:'Positron',by:'Carto',url:'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',sw:['#d4dadc','#fafaf8','#eef0ea','#fff','#fff']},
  dark:{name:'Dark Matter',by:'Carto',url:'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',sw:['#2c353c','#0e0e0e','#141a16','#242424','#333'],dark:true},
  osm:{name:'OpenStreetMap',by:'Standard tiles',tiles:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',attr:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',sw:['#aad3df','#f2efe9','#c8facc','#fff','#f9b29c']},
  demo:{name:'World outlines',by:'MapLibre demo',url:'https://demotiles.maplibre.org/style.json',sw:['#d8f2ff','#eab38f','#f3c5a5','#fff','#fff']},
  none:{name:'Blank',by:'No basemap',sw:['#fff','#fff','#fff','#fff','#fff']}};
const thumb=k=>{const c=BASES[k].sw;return `<svg viewBox="0 0 120 58" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="120" height="58" fill="${c[1]}"/>${k==='none'?'':`<path d="M0 0h38c4 10-6 15-2 24s14 10 10 20-8 8-6 14H0z" fill="${c[0]}"/><path d="M84 0h36v22c-10 6-30 4-36-6z" fill="${c[2]}"/><path d="M40 58C58 40 96 44 120 30M66 0c2 20 12 34 14 58" stroke="${c[3]}" stroke-width="4" fill="none"/><path d="M36 26c26 2 50 0 84-14" stroke="${c[4]}" stroke-width="4" fill="none"/>`}</svg>`};
const mini=k=>{const c=BASES[k]?BASES[k].sw:['#cfd4d9','#f2f3f4','#e3e6e9','#fff','#fff'];return `<span class="sw"><svg viewBox="0 0 22 22" aria-hidden="true"><rect width="22" height="22" fill="${c[1]}"/>${k==='none'?'':`<path d="M0 0h9c2 6-3 9 0 22H0z" fill="${c[0]}"/><path d="M9 14C13 11 18 12 22 8" stroke="${c[4]}" stroke-width="2.500" fill="none"/>`}</svg></span>`};
const baseName=b=>b.key?BASES[b.key].name:(b.name||(b.url?labelOf(b.url):stem(b.file&&b.file.name)))||'Custom';
const keyForUrl=u=>Object.keys(BASES).find(k=>BASES[k].url===u||BASES[k].tiles===u);
const blank=()=>({version:8,sources:{},layers:[{id:'bg',type:'background',paint:{'background-color':'#ffffff'}}]});

const st={mode:'sbs',sx:[.5],sy:.5,fade:.5,lens:[],merged:new Set(),n:0,linked:true,tiles:false,layout:'standard',
  lo:{std:{names:true},cap:{pos:'bottom',align:'center',off:20,style:'tab',size:'m',dot:true},poster:{footnote:'',kicker:'',title:'',sub:'',pos:'top',align:'center',off:22,size:'m',font:'serif',bg:'banner'}}};
const DEFLO=structuredClone(st.lo);
const L=[], stage=$('#stage'), ov=$('#ov'), main=$('main');
const nameOf=l=>l.name||(l.layers.find(y=>y.item&&y.item.geom!=='raster')||l.layers[0]||{}).title||baseName(l.base);
const isLight=()=>document.documentElement.dataset.theme!=='dark';

const styleCache=new Map();
async function resolveBase(b){
  if(b.key==='none') return blank();
  if(b.key==='osm') return {version:8,sources:{osm:{type:'raster',tiles:[BASES.osm.tiles],tileSize:256,maxzoom:19,attribution:BASES.osm.attr}},layers:[{id:'osm',type:'raster',source:'osm'}]};
  const id=b.key?BASES[b.key].url:b.url||b.file; if(!id) return blank();
  if(!styleCache.has(id)){
    const p=(async()=>{
      const r=await read(id,b.opts||(b.opts={}));
      if(r.style){if(!b.key&&!b.name)b.name=r.name;return r.style}
      const it=r.items[0]; if(it.geom!=='raster'&&it.geom!=='vt') throw Error('A basemap has to be a map style, map tiles or a GeoTIFF. Add this file as a layer instead.');
      if(it.tiff) await paintTiff(it,{}); if(!b.name)b.name=it.title;
      const s=blank(); Object.assign(s.sources,it.sources); s.layers.push(...it.layers.map(({tint,...d})=>({...d,...(tint?{paint:{[({fill:'fill-color',line:'line-color',circle:'circle-color'})[d.type]]:tint,...(d.type==='fill'?{'fill-opacity':.35}:{})}}:{})}))); s._bounds=it.bounds; return s;
    })(); styleCache.set(id,p); p.catch(()=>styleCache.delete(id));
  }
  return structuredClone(await styleCache.get(id));
}

let startView={center:[10,30],zoom:1.6,bearing:0,pitch:0};
const viewOf=m=>{const c=m.getCenter();return {center:[c.lng,c.lat],zoom:m.getZoom(),bearing:m.getBearing(),pitch:m.getPitch()}}, viewNow=()=>L[0]?viewOf(L[0].gl):startView;
const apart=()=>!st.linked&&st.mode==='sbs';   /* each map has its own view */
/* a thin moving line while map tiles are on their way, so an empty map is never a puzzle */
const slowMaps=new Map();
function waiting(l,on){
  if(on===slowMaps.has(l)) return; if(on) slowMaps.set(l,setTimeout(()=>{slowMaps.set(l,0);showWait()},700)); else{clearTimeout(slowMaps.get(l));slowMaps.delete(l);showWait()}
}
const showWait=()=>{$('#wait').hidden=![...slowMaps.values()].includes(0)};
let syncing=false;
function follow(from){   /* every linked map takes the camera of the one that moved */
  if(syncing||!(st.linked||st.mode!=='sbs')) return;
  syncing=true; const c={center:from.getCenter(),zoom:from.getZoom(),bearing:from.getBearing(),pitch:from.getPitch()};
  L.forEach(o=>{if(o.gl!==from)o.gl.jumpTo(c)}); syncing=false;
}
function addMap(spec={},at=L.length){
  const l={id:++uid,name:spec.name||'',base:spec.base||{key:'lib'},baseOp:spec.baseOp??1,layers:[],ready:false,tok:0,baseErr:'',tileErr:false,drawn:new Map()};
  l.pane=document.createElement('div'); l.pane.className='pane'; l.pane.innerHTML='<div class="gl"></div>';
  stage.insertBefore(l.pane,L[at]?L[at].pane:ov);
  l.gl=new maplibregl.Map({container:l.pane.firstChild,...(spec.view||viewNow()),attributionControl:false,preserveDrawingBuffer:true,maxCanvasSize:[8192,8192]});
  l.gl.showTileBoundaries=st.tiles;
  l.gl.on('error',e=>{const m=(e.error&&e.error.message)||'',code=e.error&&e.error.status; if(!L.includes(l)||/glyph|abort|sprite|image/i.test(m)||code===404||code===204) return; console.warn('Map '+LETTERS[L.indexOf(l)]+':',m); if(!l.tileErr){l.tileErr=true;renderPanel()}});
  l.gl.on('movestart',()=>{if(l.tileErr){l.tileErr=false;renderPanel()}});
  l.gl.on('move',()=>{follow(l.gl);if(l===L[0])readout()});
  l.gl.on('moveend',saveSoon);
  l.gl.on('sourcedata',e=>{if(e.sourceDataType==='metadata')credits()});
  l.gl.on('idle',()=>{credits();waiting(l,false)}); l.gl.on('dataloading',()=>waiting(l,true));
  l.gl.on('styleimagemissing',e=>missingPic(l,e.id));
  l.gl.on('click',e=>clickMap(l,e));
  l.gl.on('contextmenu',e=>{e.preventDefault();showPoint(l,e,hits(l,e.point))});
  let hov=0; l.gl.on('mousemove',e=>{if(e.originalEvent.buttons)return;cancelAnimationFrame(hov);hov=requestAnimationFrame(()=>{if(L.includes(l))l.gl.getCanvas().style.cursor=dataAt(l,e.point)?'pointer':''})});
  L.splice(at,0,l); loadBase(l);
  return l;
}
function refresh(){renderPanel();applyMode();saveSoon()}

function applyStyle(l,style){
  const n=l.styleNo=(l.styleNo||0)+1; l.ready=false;
  l.gl.once('style.load',()=>{
    if(n!==l.styleNo||!L.includes(l)) return;
    l.ready=true; l.drawn=new Map(); ownFonts(l.gl);
    l.gl.addLayer({id:'cv-veil',type:'background',paint:{'background-color':BASES[l.base.key]?.dark?'#000000':'#ffffff','background-opacity':1-l.baseOp}});
    draw(l); credits();
  });
  if(!style.glyphs) style.glyphs='cv://{fontstack}/{range}';   /* never fetched, but the map won't accept text without an address */
  l.gl.setStyle(style,{diff:false});
}
async function loadBase(l){
  const tok=++l.tok; l.baseLoading=true; l.baseNote=''; let s, err='';
  const slow=l.shown||l.styleNo?0:setTimeout(()=>{if(tok===l.tok&&L.includes(l))applyStyle(l,blank())},700);   /* a slow basemap doesn't hold back the layers */
  try{s=await resolveBase(l.base)}catch(e){s=blank(); err=friendly(e)}
  clearTimeout(slow); if(tok!==l.tok||!L.includes(l)) return;
  if(err&&l.shown){   /* a new basemap that fails leaves the working one in place */
    l.base=l.shown; l.baseLoading=false; l.baseNote=err; renderPanel(); placeLabels(); toast(`Map ${LETTERS[L.indexOf(l)]} kept its basemap. ${err}`,{err:true}); return;
  }
  l.baseErr=err; l.baseLoading=false; if(!err)l.shown=l.base; const b=s._bounds; delete s._bounds;
  applyStyle(l,s); renderPanel(); placeLabels();
  return b;
}
async function setBase(l,base){if($('#toast').classList.contains('err'))hideToast();l.base=base;l.tileErr=false;const b=await loadBase(l);renderPanel();placeLabels();saveSoon();return b}

/* a layer's look: the values people set, turned into map paint */
const PAL=['#4263eb','#f76707','#0ca678','#d6336c','#7048e8','#f59f00','#1098ad','#74b816','#e64980','#495057','#c92a2a','#2b8a3e'];
const FRESH=['#7048e8','#0c8599','#c2255c','#5c940d','#a5491d','#495057'];   /* none of these look like a map's own colour */
const NUMRAMPS=['viridis','magma','plasma','blues','rdbu','terrain'];
const numRamp=y=>RAMPS[y.sty.nr]||RAMPS.viridis;
function colorOf(y){
  const s=y.sty, f=s.by&&y.item&&y.item.fields&&y.item.fields[s.by]; if(!f) return s.color||null;
  if(f.num){const r=numRamp(y);return ['interpolate',['linear'],['to-number',['get',s.by],f.min],...r.flatMap((c,i)=>[f.min+(f.max-f.min)*i/(r.length-1),rgb(c)])]}
  return ['match',['to-string',['get',s.by]],...f.vals.flatMap((v,i)=>[v,PAL[i%PAL.length]]),'#9aa0a6'];
}
const DASH={dashed:[3,2],dotted:[.01,2],dashdot:[4,2,.01,2]};
function look(y,d){
  const s=y.sty, c=colorOf(y)||d.tint||'#c2410c', g=y.item.geom, layout={visibility:y.vis?'visible':'none'}, p={};
  if(d.type==='fill'){p['fill-color']=c;p['fill-opacity']=s.op??.35}
  if(d.type==='line'){p['line-color']=g==='line'?c:(s.sc||c);p['line-width']=s.sw??(g==='line'?2:1.2);p['line-opacity']=s.so??1;p['line-dasharray']=DASH[s.ld];layout['line-cap']=s.ld==='dotted'||s.ld==='dashdot'?'round':'butt'}
  if(d.type==='circle'){p['circle-color']=c;p['circle-radius']=(s.w??1.5)+1.5;p['circle-opacity']=s.po??1;p['circle-stroke-color']=s.sc||'#ffffff';p['circle-stroke-width']=g==='vt'?0:Math.min(s.sw??0,3);p['circle-stroke-opacity']=s.po??1}
  if(d.type==='raster'){p['raster-opacity']=s.op??1;p['raster-brightness-min']=Math.max(0,s.br??0);p['raster-brightness-max']=1+Math.min(0,s.br??0);p['raster-hue-rotate']=s.hu??0;p['raster-contrast']=s.ct??0;p['raster-saturation']=s.sa??0;p['raster-resampling']=s.rs||(y.item.tiff?'nearest':'linear')}
  return {p,layout};
}
function draw(l){   /* make the map show exactly the layers in the list, in order. Never waits for tiles */
  if(!l.ready) return; const g=l.gl, want=new Set();
  l.layers.forEach(y=>{if(y.item)y.item.layers.forEach(d=>want.add(y.pre+d.id));if(labelField(y))want.add(y.pre+'label')});
  for(const [id] of l.drawn) if(!want.has(id)){if(g.getLayer(id))g.removeLayer(id);l.drawn.delete(id)}
  Object.keys(g.style.sourceCaches||{}).forEach(k=>{if(/^d\d+:/.test(k)&&!l.layers.some(y=>y.item&&k.startsWith(y.pre)))g.removeSource(k)});
  l.layers.forEach(y=>{ if(!y.item) return;
    for(const k in y.item.sources) if(!g.getSource(y.pre+k)) g.addSource(y.pre+k,y.item.sources[k]);
    y.item.layers.forEach(({tint,...d})=>{const id=y.pre+d.id, {p,layout}=look(y,{...d,tint});
      if(g.getLayer(id)){for(const k in p)g.setPaintProperty(id,k,p[k]);for(const k in layout)g.setLayoutProperty(id,k,layout[k]);g.moveLayer(id)}
      else{if(!p['line-dasharray'])delete p['line-dasharray'];g.addLayer({...d,id,source:y.pre+d.source,paint:p,layout});l.drawn.set(id,1)}
    })});
  l.layers.forEach(y=>{const id=y.pre+'label';if(g.getLayer(id))g.moveLayer(id);label(l,y)});   /* labels sit above all data */
}
function newLayer(item,o={}){
  const y={id:++uid,title:o.title||item.title,src:o.src,opts:o.opts||{},part:item.part,item:{...item,sources:structuredCloneShallow(item.sources)},sty:o.sty||{},vis:o.vis!==false};
  y.pre=`d${y.id}:`; return y;
}
const structuredCloneShallow=s=>Object.fromEntries(Object.entries(s).map(([k,v])=>[k,{...v}]));
const freshLook=(item,l)=>{
  const c=FRESH[l.layers.length%FRESH.length];
  return item.geom==='pt'?{color:c,w:2.5,sc:'#ffffff',sw:1}:item.geom==='line'||item.geom==='poly'?{color:c}:item.tiff?{ramp:item.tiff.pal?'file':'viridis'}:{};
};
/* new images go under the points, lines and areas already there */
const place=(l,y)=>{const i=y.item.geom==='raster'?l.layers.findIndex(o=>o.item&&o.item.geom!=='raster'):-1;l.layers.splice(i<0?l.layers.length:i,0,y)};
const union=bs=>bs.filter(Boolean).reduce((a,b)=>a?[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]:b,null);
const dataBounds=(ls=L)=>union(ls.flatMap(l=>l.layers.map(y=>y.item&&y.item.bounds)));
function fit(l,b,ms=0){
  if(!b) return; const lat=v=>clamp(v,-85,85), box=l.pane.getBoundingClientRect();
  l.gl.fitBounds([[b[0],lat(b[1])],[b[2],lat(b[3])]],{padding:Math.min(56,box.width*.12,box.height*.12),duration:matchMedia('(prefers-reduced-motion:reduce)').matches?0:ms,maxZoom:15});
}

/* add anything: a file, a link or pasted JSON. The data is read first, so a bad file never leaves an empty map behind */
async function addSource(input,target,opts={}){
  const isF=input instanceof File, label=isF?input.name:/^\s*[\[{]/.test(input)?"Pasted data":labelOf(input), done=busy(`Loading ${label}…`);
  try{
    const key=!isF&&keyForUrl(input.trim()), r=key?{style:true}:await read(input,opts);
    const isNew=target==='new'||!L.includes(target); if(isNew&&L.length>=MAX) throw Error('There are already four maps. Add this to one of them, or remove a map first.');
    if(r.style){
      const base=key?{key}:isF?{file:input,name:r.name}:/^\s*\{/.test(input)?{file:new File([input],'style.json'),name:r.name||'Pasted style'}:{url:input.trim(),name:r.name};
      if(!key) styleCache.set(base.url||base.file,Promise.resolve(r.style));
      if(isNew) addMap({base}); else{setBase(target,base);toast(`Map ${LETTERS[L.indexOf(target)]} now uses the basemap ${baseName(base)}`)}
      refresh(); return true;
    }
    const {side,...kept}=opts, l=isNew?addMap({base:L[0]?{...L[0].base}:{key:'positron'}}):target, multi=r.items.length>1;
    for(const it of r.items){const sty=freshLook(it,l); if(it.tiff) await paintTiff(it,sty);
      place(l,newLayer(it,{src:!isF&&/^\s*[\[{]/.test(input)||it.fc&&isF?{fc:it.fc}:isF?{file:input}:{url:input.trim()},opts:kept,sty}))}
    draw(l); applyMode(); const b=union(r.items.map(i=>i.bounds)); if(b&&b[2]-b[0]<350) fit(l,b);
    refresh(); if(multi) toast(`${label} was added as ${r.items.length} layers`); return true;
  }catch(e){ if(e.cancelled) return false; console.warn(e); return addFailed(label,friendly(e),input,target) }
  finally{done()}
}
function addFailed(label,msg,input,target){toast(`${label}: ${msg}`,{err:true,action:'Try another',run:()=>openAdd(target,input instanceof File?'':input,msg)});return false}

/* bring back a saved layer; it shows as loading, or keeps its error with a retry button */
const reads=new Map();
async function restoreLayer(l,y){
  y.err=''; y.loading=true;
  try{
    let r; const {fc,url,file}=y.src;
    if(fc) r={items:vecItems(fc,y.title)};
    else{const id=url||file; if(!reads.has(id)){const p=read(id,y.opts);reads.set(id,p);const drop=()=>setTimeout(()=>reads.delete(id),20000);p.then(drop,()=>reads.delete(id))} r=await reads.get(id)}
    if(!L.includes(l)||!l.layers.includes(y)) return;
    if(r.style){   /* an old project or link: this source was really a basemap */
      l.layers.splice(l.layers.indexOf(y),1); const base=url?(keyForUrl(url)?{key:keyForUrl(url)}:{url,name:r.name}):{file,name:r.name}; if(!base.key)styleCache.set(url||file,Promise.resolve(r.style)); l.baseOp=y.sty.mo??1; await setBase(l,base); return}
    const items=y.part!=null&&r.items.some(i=>i.part===y.part)?r.items.filter(i=>i.part===y.part):r.items, at=l.layers.indexOf(y);
    const made=[]; for(const it of items){const n=newLayer(it,{src:it.fc&&!url?{fc:it.fc}:y.src,opts:y.opts,title:items.length>1?it.title:y.title,sty:{...(items.length>1||!Object.keys(y.sty||{}).length?freshLook(it,{layers:l.layers.slice(0,at+made.length)}):{}),...y.sty},vis:y.vis}); if(it.tiff){n.item.tiff=it.tiff;await paintTiff(n.item,n.sty)} made.push(n)}
    if(!l.layers.includes(y)) return; l.layers.splice(at,1,...made); if(ui.y===y.id) ui.y=made[0].id; draw(l);
  }catch(e){if(e.cancelled)e=Error('This layer needs an answer before it can be shown.');y.err=friendly(e)}
  y.loading=false; renderPanel(); placeLabels(); zoomButtons();
}
const mapSpec=l=>({name:l.name,base:l.base,baseOp:l.baseOp,...(apart()?{view:viewOf(l.gl)}:{}),layers:l.layers.map(y=>({title:y.title,src:y.src,opts:y.opts,part:y.item?y.item.part:y.part,sty:{...y.sty},vis:y.vis}))});
function restoreMap(spec,at){
  const l=addMap(spec,at); (spec.layers||[]).forEach(s=>{const y={id:++uid,title:s.title||'Layer',src:s.src||{},opts:s.opts||{},part:s.part,sty:{...s.sty},vis:s.vis!==false,loading:true};l.layers.push(y)});
  [...l.layers].forEach(y=>restoreLayer(l,y)); return l;
}
function dropMap(l){l.tok++;waiting(l,false);L.splice(L.indexOf(l),1);l.layers.forEach(y=>{const u=y.item&&y.item.tiff&&y.item.sources.img.url;if(u)URL.revokeObjectURL(u)});l.gl.remove();l.pane.remove()}
function removeMap(l){
  if(L.length<2) return; const i=L.indexOf(l), spec=mapSpec(l), nm=nameOf(l); hidePoint(); dropMap(l); ui.y=ui.base=null; refresh(); credits();
  toast(`Removed ${nm}`,{action:'Undo',run:()=>{if(L.length<MAX){restoreMap(spec,Math.min(i,L.length));refresh()}else toast('There are already four maps, so it can’t be brought back.',{err:true})}});
}
function removeLayer(l,y){
  const i=l.layers.indexOf(y); if(i<0) return; l.layers.splice(i,1); if(ui.y===y.id)ui.y=null; hidePoint(); draw(l); refresh(); credits();
  toast(`Removed ${y.title}`,{action:'Undo',run:()=>{if(!L.includes(l))return;l.layers.splice(Math.min(i,l.layers.length),0,y);draw(l);refresh();credits()}});
}
function moveMap(l,by){
  const i=L.indexOf(l), j=i+by; if(j<0||j>=L.length) return; L.splice(i,1); L.splice(j,0,l);
  L.forEach(o=>stage.insertBefore(o.pane,ov)); hidePoint(); refresh();
}
