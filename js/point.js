'use strict';
/* ---------- point card: what every map says about one place ---------- */
const pins=[]; let point=null, pointMap=null;
function hits(l,pt,quick=false){
  if(!l.ready) return []; const ids=l.layers.flatMap(y=>shown(y)&&y.item&&y.item.geom!=='raster'?[...y.item.layers.map(d=>y.pre+d.id),y.pre+'label']:[]).filter(id=>l.gl.getLayer(id)); if(!ids.length) return [];
  let r; try{r=l.gl.queryRenderedFeatures([[pt.x-4,pt.y-4],[pt.x+4,pt.y+4]],{layers:ids})}catch{return []} if(quick) return r;
  const seen=new Set(), out=[]; for(const f of r){const id=+f.layer.id.slice(1).split(':')[0], y=l.layers.find(y=>y.id===id), k=id+(y&&y.item.fc&&f.id!==undefined?':'+f.id:JSON.stringify(f.properties)+(f.sourceLayer||''));if(seen.has(k))continue;seen.add(k);out.push({y,f});if(out.length>=6)break} return out;
}
function seenAt(l,pt){   /* in lens and fade the first map takes every click, so work out which maps can be seen there */
  if(L.length<2) return [l]; if(st.mode==='fade'){const w=fadeWeights();return L.filter((_,i)=>w[i]>0)}
  if(st.mode==='lens'){const k=st.lens.map((c,i)=>i).filter(i=>i&&L[i]&&st.lens[i]&&Math.hypot(pt.x-st.lens[i].x,pt.y-st.lens[i].y)<=st.lens[i].r).sort((a,b)=>st.lens[a].r-st.lens[b].r)[0];return [L[k||0]]}
  return [l];
}
const dataAt=(l,pt)=>seenAt(l,pt).some(o=>hits(o,pt,true).length);
function clickMap(l,e){
  if(dataAt(l,e.point)) return showPoint(l,e,hits(l,e.point));
  if(!$('#point').hidden) return hidePoint();
  if(st.mode!=='swipe'||L.length<2) return;   /* a click on empty map moves the divider there */
  const r=stage.getBoundingClientRect(), n=L.length, x=clamp((e.originalEvent.clientX-r.left)/r.width,.05,.95), y=clamp((e.originalEvent.clientY-r.top)/r.height,.05,.95);
  if(n===4){st.sx[0]=x;st.sy=y}else{const k=n===3&&Math.abs(x-st.sx[1])<Math.abs(x-st.sx[0])?1:0;st.sx[k]=clamp(x,(st.sx[k-1]??0)+.05,(st.sx[k+1]??1)-.05)} paint(); saveSoon();
}
const PIN='<svg width="26" height="34" viewBox="0 0 26 34" aria-hidden="true"><path d="M13 33S2 20.500 2 12.500a11 11 0 0122 0C24 20.500 13 33 13 33Z" fill="#14171a" stroke="#fff" stroke-width="2"/><circle cx="13" cy="12.500" r="4" fill="#fff"/></svg>';
function showPoint(l,e,own){
  hidePoint(); const ll=e.lngLat.wrap(), c=$('#point'), txtLL=`${ll.lat.toFixed(5)}, ${ll.lng.toFixed(5)}`; point=txtLL;
  const per=L.map((o,i)=>({i,o,h:o===l?own:hits(o,o.gl.project(e.lngLat))})), any=per.some(p=>p.h.length), data=per.filter(p=>p.o.layers.some(y=>shown(y)&&y.item&&y.item.geom!=='raster'));
  c.innerHTML=`<div class="top"><div>${txtLL}<small>Latitude, longitude</small></div><button class="ib" data-act="copyll" title="Copy coordinates" aria-label="Copy coordinates">${icon('copy')}</button><button class="ib" data-act="closept" title="Close" aria-label="Close">${icon('x')}</button></div>`
    +(any?`<div class="fs" tabindex="0" role="region" aria-label="Details">${data.map(p=>p.h.length?p.h.map(({y,f})=>{const mine=y&&y.item.fc&&y.item.fc.features[f.id], rv=canReview(y,f), ps=Object.entries((mine||f).properties).filter(([k,v])=>v!==null&&v!==''&&v!==undefined&&!(rv&&k===RV));return `<section><h3>${badge(p.i)}${esc(y?y.title:'')}${f.sourceLayer?', '+esc(f.sourceLayer):''}</h3>${ps.length?`<table>${ps.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(typeof v==='object'?JSON.stringify(v):v)}</td></tr>`).join('')}</table>`:'<p class="fine">No attributes</p>'}${rv?reviewHtml(y,f.id):''}</section>`}).join(''):`<section><h3>${badge(p.i)}Nothing here on map ${LETTERS[p.i]}</h3></section>`).join('')}</div>`:'');
  c.hidden=false; const r=$('#card').getBoundingClientRect(), x=e.originalEvent.clientX-r.left, y=e.originalEvent.clientY-r.top, w=c.offsetWidth, h=c.offsetHeight;
  c.style.left=clamp(x+20+w>r.width?x-w-20:x+20,8,Math.max(8,r.width-w-8))+'px'; c.style.top=clamp(y-30,8,Math.max(8,r.height-h-8))+'px';
  L.forEach(o=>{const d=document.createElement('div');d.className='pin';d.innerHTML=PIN;pins.push(new maplibregl.Marker({element:d,anchor:'bottom'}).setLngLat(e.lngLat).addTo(o.gl))});
  pointMap=l.gl; pointMap.on('movestart',hidePoint);
}
function hidePoint(){if(pointMap){pointMap.off('movestart',hidePoint);pointMap=null}$('#point').hidden=true;point=null;pins.splice(0).forEach(p=>p.remove())}
