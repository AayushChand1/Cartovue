'use strict';
/* every button names its action in data-act */
const byL=b=>L.find(l=>l.id==b.dataset.l), zoomAll=d=>(st.linked||st.mode!=='sbs'?L.slice(0,1):L).forEach(l=>l.gl.zoomTo(l.gl.getZoom()+d,{duration:200}));
const setPanel=on=>{document.body.classList.toggle('nopanel',!on);$('#ptoggle').setAttribute('aria-expanded',on);if(innerWidth>820)LS.set('panel',on)};
const fullOn=()=>document.fullscreenElement||document.webkitFullscreenElement;
const copyName=t=>{const b=t.replace(/ copy( \d+)?$/,''), used=new Set(L.map(nameOf)); let n=1, c; do c=`${b} copy${n>1?' '+n:''}`; while(used.has(c)&&++n); return c};
/* 48.8584, 2.2945 and the other ways people write it: 48.8584° N 2.2945° E, or 48,8584; 2,2945 */
function placeOf(s){
  s=s.trim().replace(/[−–]/g,'-').replace(/^([+-]?\d+),(\d+)(\s*[;,\s]\s*[+-]?\d+),(\d+)$/,'$1.$2$3.$4');
  const m=s.match(/^([+-]?\d+(?:\.\d+)?)\s*°?\s*([NSEW])?\s*[,;\s]\s*([+-]?\d+(?:\.\d+)?)\s*°?\s*([NSEW])?$/i); if(!m) return null;
  const p=(v,d)=>/[SW]/i.test(d||'')?-Math.abs(v):+v, a=p(m[1],m[2]), b=p(m[3],m[4]), swap=/[EW]/i.test(m[2]||'')||/[NS]/i.test(m[4]||''), r=swap?[b,a]:[a,b];
  return Math.abs(r[0])<=90&&Math.abs(r[1])<=360?r:null;
}
const themeName=()=>{const b=$('#themebtn'),t=`Switch to ${isLight()?'dark':'light'} mode`;b.title=t+' (D)';b.setAttribute('aria-label',t)}; themeName();
const lockedBase=()=>{const l=L.find(l=>BASES[l.base.key]?.locked);return l?BASES[l.base.key].locked:''};
const ACT={
  panel:()=>setPanel(document.body.classList.contains('nopanel')),
  add:b=>openAdd(b.dataset.l?byL(b):'new'), pick:()=>pickFiles(fs=>{$('#add').close();addFiles(fs,addTo)}),
  addbase:async b=>{const t=addTo;$('#add').close();if(!await unlock(b.dataset.b))return;if(t==='new'){if(L.length<MAX){addMap({base:{key:b.dataset.b}});refresh()}}else setBase(t,{key:b.dataset.b})},
  layer:b=>openPage({y:+b.dataset.y}), base:b=>openPage({base:+b.dataset.l}), back:()=>{const f=ui.y?'y'+ui.y:'b'+ui.base;openPage({});const e=$(`[data-f="${f}"]`,body);if(e)e.focus()},
  retry:b=>{const [l,y]=findY(b.dataset.y);y.sty=y.sty||{};restoreLayer(l,y);renderPanel()},
  vis:b=>{const [l,y]=findY(b.dataset.y);y.vis=!y.vis;restyle(l,y);hidePoint();renderPanel();saveSoon()},
  zoomy:b=>{const [l,y]=findY(b.dataset.y);fit(l,y.item.bounds,500)},
  ymove:b=>stepLayer(...findY(b.dataset.y),+b.dataset.by),
  yreset:b=>{const [l,y]=findY(b.dataset.y),was=y.sty;y.sty=freshLook(y.item,{layers:l.layers.slice(0,l.layers.indexOf(y))});const go=()=>{if(y.item.tiff)repaintTiff(l,y);restyle(l,y);renderPanel();saveSoon()};go();toast('Look reset',{action:'Undo',run:()=>{y.sty=was;go()}})},
  rmlayer:b=>removeLayer(...findY(b.dataset.y)),
  pickbase:async b=>{const l=L.find(x=>x.id===ui.base);if(l&&await unlock(b.dataset.b)&&L.includes(l))setBase(l,{key:b.dataset.b})}, basefile:()=>{const l=L.find(x=>x.id===ui.base);pickFiles(fs=>useBase(l,fs[0]),'.json,.tif,.tiff,.pmtiles',false)},
  baseall:()=>{const l=L.find(x=>x.id===ui.base);L.forEach(o=>{if(o!==l){o.baseOp=l.baseOp;setBase(o,{...l.base})}});toast('Every map now uses this basemap')},
  zooml:b=>fit(byL(b),dataBounds([byL(b)]),500), dup:b=>{const l=byL(b);if(L.length<MAX){const s=mapSpec(l);restoreMap({...s,name:copyName(nameOf(l))},L.indexOf(l)+1);refresh()}},
  mapup:b=>moveMap(byL(b),-1), mapdown:b=>moveMap(byL(b),1), rmmap:b=>removeMap(byL(b)),
  zin:()=>zoomAll(1), zout:()=>zoomAll(-1), north:()=>L.forEach(l=>l.gl.easeTo({bearing:0,pitch:0,duration:300})), fitall:()=>{if(st.linked||st.mode!=='sbs')fit(L[0],dataBounds(),500);else L.forEach(l=>fit(l,dataBounds([l]),500))},
  linkviews:()=>{st.linked=!st.linked;if(st.linked)follow(L[0].gl);buildBar();saveSoon();const b=$('#ctl [data-act=linkviews]');if(b)b.focus()},
  even:()=>{st.sx=L.length===3?[1/3,2/3]:[.5];st.sy=.5;paint();saveSoon()}, lensreset:()=>{st.lens=[];st.merged=new Set();buildOverlay();paint();saveSoon()}, fadeto:b=>{setFade(+b.dataset.i/(L.length-1));saveSoon()},
  goto:async()=>{const c=viewNow(),a=await ask({title:'Go to a place',ok:'Go',fields:[{k:'c',label:'Latitude, longitude',value:`${c.center[1].toFixed(4)}, ${c.center[0].toFixed(4)}`,help:'For example 48.8584, 2.2945'},{k:'z',label:'Zoom (0 is the whole world, 18 is a street)',value:c.zoom.toFixed(1)}]});if(!a)return;const m=placeOf(a.c);if(!m)return toast('Write the place as latitude, longitude, for example 48.8584, 2.2945',{err:true});L.forEach(l=>l.gl.jumpTo({center:[m[1],clamp(m[0],-85,85)],zoom:clamp(parseFloat(a.z)||c.zoom,0,22)}))},
  full:()=>{if(fullOn())(document.exitFullscreen||document.webkitExitFullscreen).call(document);else{const f=main.requestFullscreen||main.webkitRequestFullscreen;if(f)Promise.resolve(f.call(main)).catch(()=>toast('Full screen isn’t available here.'));else toast('Full screen isn’t available in this browser.')}},
  lay:b=>{st.layout=b.dataset.v;applyLayout();renderPanel();saveSoon()},
  png:openImage, video:openVideo, save:saveProject, open:()=>$('#projfile').click(),
  link:async()=>{const n=uploads(),notes=[];if(n)notes.push(`${n} uploaded layer${n>1?'s are':' is'} not in it`);if(lockedBase())notes.push(`others need their own ${lockedBase()} key to see that basemap`);if(L.some(l=>l.layers.some(y=>y.src.url&&reviewSpec(y).length)))notes.push('reviews are not in it');if(local())notes.push('it only opens on this computer until CartoVue is hosted online');copyText(pageUrl(),'Link copied'+(notes.length?'. Note: '+notes.join(', and '):''))},
  embed:()=>{const n=uploads();$('#emb textarea').value=`<iframe src="${esc(pageUrl()+'&embed=1')}" title="Map comparison" width="100%" height="520" style="border:0" loading="lazy" allowfullscreen></iframe>`;$('#emb .fine').textContent=[local()?'CartoVue is running on your own computer, so this code will only work for others once it’s hosted online.':'Paste this into the HTML of your web page.',n?'Uploaded files can’t travel in embed code. Put them online and add them by link instead.':'',lockedBase()?`The ${lockedBase()} basemap won’t show in an embed, because each visitor needs their own key.`:''].filter(Boolean).join(' ');$('#emb').showModal();$('#emb textarea').select()},
  embcopy:()=>copyText($('#emb textarea').value,'Embed code copied'),
  pngsave:async()=>{$('#img').close();try{download(await picture(imgScale),fileName()+'.png');toast('Image saved')}catch(e){toast(friendly(e),{err:true})}},
  pngcopy:async()=>{$('#img').close();try{if(!window.ClipboardItem)throw Error('This browser can’t copy images. Download it instead.');await navigator.clipboard.write([new ClipboardItem({'image/png':picture(imgScale)})]);toast('Image copied')}catch(e){toast(/denied|not allowed/i.test(e.message)?'Your browser blocked copying. Download the image instead.':friendly(e),{err:true})}},
  recstart:()=>{$('#vid').close();record()}, reccancel:()=>{if(rec){rec.stop=true;rec.halt();$('#rec').hidden=true}},
  theme:()=>{const t=isLight()?'dark':'light';document.documentElement.dataset.theme=t;try{localStorage.setItem('mc-theme',t)}catch{}themeName();renderPanel()},
  tiles:()=>{st.tiles=!st.tiles;L.forEach(l=>l.gl.showTileBoundaries=st.tiles);moreState();renderPanel()}, offline, keys:()=>{if(!$('dialog[open]'))$('#keys').showModal()},
  reset:async()=>{const a=await ask({title:'Start over?',text:'This closes every map and layer and returns to the two starting maps. Bookmarks are kept.',ok:'Start over'});if(a){const p=project();applyProject(starter());toast('Started over',{action:'Undo',run:()=>applyProject(p)})}},
  bmgo:b=>{const v=views[+b.dataset.i];if(!v)return;if(v.mode&&v.mode!==st.mode)setMode(v.mode);L.forEach(l=>l.gl.jumpTo({center:[v.lng,v.lat],zoom:v.z,bearing:v.b||0,pitch:v.p||0}))},
  bmdel:b=>{const i=+b.dataset.i,[v]=views.splice(i,1);LS.set('views',views);renderMarks();toast(`Deleted ${v.name}`,{action:'Undo',run:()=>{views.splice(i,0,v);LS.set('views',views);renderMarks()}})},
  copyll:async()=>{if(point)copyText(point,'Coordinates copied')}, closept:hidePoint, toastx:hideToast, ...LAYACT
};
const STAY=new Set(['tiles','bmdel','toastx']);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act]');if(!b||b.disabled)return;const fn=ACT[b.dataset.act];if(!fn)return;if(b.closest('.menu')&&!STAY.has(b.dataset.act))closeMenus();fn(b)});
$('#modes').onclick=e=>{const b=e.target.closest('button');if(b)setMode(b.dataset.m)};
$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target.closest('[data-close]'))d.close();else if(e.target===d&&d.id!=='ask'){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}));
['fullscreenchange','webkitfullscreenchange'].forEach(v=>document.addEventListener(v,()=>{const on=!!fullOn(),b=$('#fullbtn');b.innerHTML=icon(on?'unfull':'full');b.title=on?'Leave full screen (F)':'Full screen (F)';b.setAttribute('aria-label',on?'Leave full screen':'Full screen')}));
const KEYS=[['1  2  3  4','Side by side, swipe, lens, fade'],['A','Add a map or data'],['M','Show or hide the panel'],['E','Export image'],['B','Bookmarks'],['F','Full screen'],['D','Light or dark mode'],['Arrows','Move a focused divider, lens or slider'],['Alt + arrows','Move a focused layer up or down'],['Right-click','Coordinates and data at a point'],['?','This list']];
$('#keys .db').innerHTML=KEYS.map(([k,t])=>`<div><span>${t}</span><span>${k.split(/\s{2,}/).map(x=>`<kbd>${x}</kbd>`).join(' ')}</span></div>`).join('');
addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(!$('dialog[open]')){hidePoint();hideToast();if(rec)ACT.reccancel()}return}
  if(typing(e.target)||e.metaKey||e.ctrlKey||e.altKey||embed||rec||$('dialog[open]')||$('.menu:popover-open')) return;
  const m=['sbs','swipe','lens','fade'][+e.key-1]; if(m) return setMode(m);
  const k={a:()=>openAdd(),m:ACT.panel,e:openImage,b:()=>$('#bmbtn').click(),f:ACT.full,d:ACT.theme,'?':ACT.keys}[e.key.toLowerCase()]; if(k){e.preventDefault();k()}
});
