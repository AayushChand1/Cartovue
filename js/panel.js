'use strict';
/* ---------- panel ---------- */
const ui={tab:'maps',y:null,base:null}, body=$('#body');
const findY=id=>{for(const l of L){const y=l.layers.find(x=>x.id==id);if(y)return [l,y]}return []};
const pct=v=>Math.round(v*100)+'%', same=v=>String(v), signed=v=>(v>0?'+':'')+Math.round(v*100);
const FMT={op:pct,so:pct,po:pct,mo:pct,br:signed,ct:signed,sa:signed,hu:v=>v+'°',sw:v=>v+' px',w:v=>v+1.5+' px',off:v=>v+' px',baseop:pct};
const rng=(k,lab,min,max,step,v,attr=`data-k="${k}"`)=>`<label class="f"><span>${lab}</span><input type="range" ${attr} data-f="${k}" min="${min}" max="${max}" step="${step}" value="${esc(v)}"><output>${(FMT[k]||same)(+v)}</output></label>`;
const col=(k,lab,v)=>`<label class="f"><span>${lab}</span><input type="color" data-k="${k}" data-f="${k}" value="${esc(v)}"></label>`;
const pick=(k,lab,opts,v,attr=`data-k="${k}"`)=>`<label class="f"><span>${lab}</span><select class="sel" ${attr} data-f="${k}">${opts.map(([a,b])=>`<option value="${esc(a)}"${String(a)===String(v??'')?' selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
const chk=(k,lab,on,attr=`data-k="${k}"`)=>`<label class="f"><span>${lab}</span><input type="checkbox" ${attr} data-f="${k}"${on?' checked':''}></label>`;
const txt=(k,lab,v,ph,attr)=>`<label class="f"><span>${lab}</span><input class="in" ${attr} data-f="${k}" value="${esc(v)}" placeholder="${esc(ph)}"></label>`;
const cardOf=(t,h)=>`<div class="card">${t?`<h3>${t}</h3>`:''}${h}</div>`;

function swatch(y){
  if(y.loading) return '<span class="sw" style="box-shadow:none"><span class="spin"></span></span>'; if(!y.item) return `<span class="sw" style="box-shadow:none;color:var(--err)">${icon('warn')}</span>`;
  const g=y.item.geom, f=y.sty.by&&y.item.fields&&y.item.fields[y.sty.by], c=esc(y.sty.color||'#59616b'), fill=f?(f.num?rampCss(numRamp(y)):`conic-gradient(${f.vals.slice(0,6).map((_,i,a)=>`${valCol(f,i)} ${i/a.length*100}% ${(i+1)/a.length*100}%`).join(',')})`):c;
  if(g==='raster') return `<span class="sw" style="${y.item.tiff&&y.item.tiff.nb<3&&y.sty.ramp!=='file'?`background:${rampCss(rampOf(y.sty))}`:'color:var(--mute)'}">${y.item.tiff&&y.item.tiff.nb<3&&y.sty.ramp!=='file'?'':icon('raster')}</span>`;
  if(g==='line') return `<span class="sw" style="box-shadow:none"><span style="width:22px;height:4px;border-radius:2px;background:${fill}"></span></span>`;
  if(g==='pt') return `<span class="sw" style="box-shadow:none"><span style="width:12px;height:12px;border-radius:50%;background:${fill}"></span></span>`;
  if(g==='vt'&&!y.sty.color) return `<span class="sw" style="color:var(--mute)">${icon('grid')}</span>`;
  return `<span class="sw" style="background:${fill}"></span>`;
}
function mapsHtml(){
  return L.map((l,i)=>`<section class="map" style="--c:${COLORS[i]}" data-map="${l.id}" aria-label="Map ${LETTERS[i]}">
    <div class="mh" data-row="m${l.id}">${badge(i)}<input value="${esc(l.name)}" placeholder="${esc(nameOf({...l,name:''}))}" data-name="${l.id}" data-f="n${l.id}" aria-label="Name of map ${LETTERS[i]}" title="Click to rename" maxlength="80" spellcheck="false"><button class="ib" popovertarget="mapmenu" data-menu="${l.id}" aria-label="More for map ${LETTERS[i]}" title="More">${icon('dots')}</button></div>
    ${l.tileErr?`<p class="warn">${icon('warn')}<span>Some map tiles didn’t load. Move the map to try again.</span></p>`:''}
    ${layerRows(l)}
    <div class="row${l.baseErr?' err':''}" data-row="b${l.id}"><button class="rowb" data-act="base" data-l="${l.id}" data-f="b${l.id}">${l.baseLoading?'<span class="sw" style="box-shadow:none"><span class="spin"></span></span>':mini(l.base.key)}<span><b>Basemap</b><small>${l.baseErr?esc(l.baseErr):esc(baseName(l.base))+(l.baseOp<1?`, ${pct(l.baseOp)}`:'')}</small></span></button><span class="ib" aria-hidden="true" style="pointer-events:none">${icon('next')}</span></div>
    ${edgeRow(l)}<div class="madd"><button class="btn quiet sm" data-act="add" data-l="${l.id}" data-f="a${l.id}">${icon('plus')}Add layer</button>${l.layers.length>1?`<button class="btn quiet sm" data-act="grouplayers" data-l="${l.id}" data-f="q${l.id}">${icon('folder')}Group layers</button>`:''}</div>
  </section>`).join('')+`<button class="btn newmap" data-act="add" data-f="new" ${L.length>=MAX?'disabled':''}>${icon('plus')}${L.length>=MAX?'Four maps is the most you can compare':'Add a map'}</button>`;
}
function layerHtml(l,y){
  const s=y.sty, g=y.item.geom, i=L.indexOf(l), at=l.layers.indexOf(y), dc=s.color||'#c2410c', f=s.by&&y.item.fields&&y.item.fields[s.by], fields=Object.keys(y.item.fields||{});
  const by=fields.length?pick('by','Colour by',[['','One colour'],...fields.map(k=>[k,k])],f?s.by:''):'';
  const key=!f?'':f.num?pick('nr','Colour range',NUMRAMPS.map(k=>[k,RAMPNAMES[k]]),s.nr||'viridis')+`<div class="key"><div class="ramp" style="background:${rampCss(numRamp(y))}"></div><div class="ends"><span>${+f.min.toPrecision(6)}</span><span>${+f.max.toPrecision(6)}</span></div></div>`:`<div class="key"><ul>${f.vals.map((v,j)=>`<li><i style="background:${valCol(f,j)}"></i>${esc(v)}</li>`).join('')}${f.cols?'<li><i style="background:#9aa0a6"></i>Not reviewed</li>':''}</ul></div>`;
  const main1=f?'':col('color','Colour',dc), LD=[['solid','Solid'],['dashed','Dashed'],['dotted','Dotted'],['dashdot','Dash and dot']];
  const line=(w)=>rng('sw','Width',0,8,.25,s.sw??w)+rng('so','Opacity',0,1,.05,s.so??1)+pick('ld','Pattern',LD,s.ld||'solid');
  let h='';
  if(g==='poly') h=cardOf('Fill',by+key+main1+rng('op','Opacity',0,1,.05,s.op??.35))+cardOf('Outline',(f&&!s.sc?'':'')+col('sc','Colour',s.sc||dc)+line(1.2));
  if(g==='line') h=cardOf('Line',by+key+main1+line(2));
  if(g==='pt') h=cardOf('Points',by+key+main1+rng('w','Size',.5,14,.5,s.w??1.5)+rng('po','Opacity',0,1,.05,s.po??1))+cardOf('Ring',col('sc','Colour',s.sc||'#ffffff')+rng('sw','Width',0,3,.25,s.sw??0));
  if(g==='vt') h=cardOf('Tiles',col('color','Colour',s.color||'#59616b')+rng('op','Fill opacity',0,1,.05,s.op??.35)+rng('sw','Line width',0,8,.25,s.sw??1.2)+rng('so','Line opacity',0,1,.05,s.so??1)+rng('w','Point size',.5,14,.5,s.w??1.5));
  if(g==='raster'){
    const t=y.item.tiff, one=t&&t.nb<3, r=s.ramp||(t&&t.pal?'file':'gray');
    h=(one?cardOf('Colours',pick('ramp','Range',[...(t.pal?[['file','Colours in the file']]:[]),...Object.entries(RAMPNAMES),['custom','Choose three colours']],r)+(r==='custom'?col('c0','Low',s.c0||'#1b2a41')+col('c1','Middle',s.c1||'#e07a10')+col('c2','High',s.c2||'#ffe9a8'):'')+(r==='file'?'':chk('inv','Reverse',s.inv)+`<div class="key"><div class="ramp" style="background:${rampCss(rampOf(s))}"></div><div class="ends"><span>${+t.R[0][0].toPrecision(6)}</span><span>${+t.R[0][1].toPrecision(6)}</span></div></div>`)):'')
     +cardOf('Image',rng('op','Opacity',0,1,.05,s.op??1)+rng('br','Brightness',-.5,.5,.05,s.br??0)+rng('ct','Contrast',-.5,.5,.05,s.ct??0)+rng('sa','Saturation',-1,1,.05,s.sa??0)+rng('hu','Hue',0,360,5,s.hu??0)+pick('rs','Pixels',[['nearest','Sharp'],['linear','Smooth']],s.rs||(t?'nearest':'linear')));
  }
  return `<button class="back" data-act="back">${icon('back')}All maps</button>
    <div class="ph">${badge(i)}<input class="in" value="${esc(y.title)}" data-title="${y.id}" data-f="t" aria-label="Layer name" maxlength="80" spellcheck="false"></div>
    <div class="tools"><button class="btn sm" data-act="vis" data-y="${y.id}" data-f="v">${icon(y.vis?'eye':'eyeoff')}${y.vis?'Hide':'Show'}</button>${y.item.bounds?`<button class="btn sm" data-act="zoomy" data-y="${y.id}">${icon('zoomto')}Zoom to</button>`:''}${l.layers.length>1?`<button class="btn sm" data-act="ymove" data-by="1" data-y="${y.id}" data-f="yu" ${at===l.layers.length-1&&!y.grp?'disabled':''} title="Draw above the next layer">${icon('up')}Up</button><button class="btn sm" data-act="ymove" data-by="-1" data-y="${y.id}" data-f="yd" ${at===0&&!y.grp?'disabled':''} title="Draw below the next layer">${icon('down')}Down</button>`:''}</div>
    ${y.grp?`<p class="fine" style="margin:-4px 0 12px">In the group ${esc(y.grp.name)}${y.grp.vis?'':', which is hidden'}</p>`:''}${reviewCard(l,y)}${h}${labelCard(l,y)}
    <div class="tools"><button class="btn sm" data-act="scopy" data-y="${y.id}" data-f="sc">${icon('copy')}Copy style</button><button class="btn sm" data-act="spaste" data-y="${y.id}" data-f="sp" ${pasteBlock(y)?'disabled':''} title="${esc(pasteBlock(y)||'From '+styleClip.title)}">${icon('paste')}Paste style</button></div>
    <div class="tools"><button class="btn sm quiet" data-act="yreset" data-y="${y.id}">${icon('new')}Reset look</button><button class="btn sm quiet danger" data-act="rmlayer" data-y="${y.id}">${icon('trash')}Remove layer</button></div>
    ${y.src.url?`<p class="fine" style="overflow-wrap:anywhere">From ${esc(y.src.url)}</p>`:''}`;
}
const galHtml=(on,act='pickbase')=>Object.entries(BASES).map(([k,b])=>`<button data-act="${act}" data-b="${k}" aria-pressed="${k===on}">${thumb(k)}<span>${b.name}<small>${b.by}</small></span></button>`).join('');
function baseHtml(l){
  const i=L.indexOf(l);
  return `<button class="back" data-act="back">${icon('back')}All maps</button>
    <div class="ph">${badge(i)}<h2>Basemap</h2></div>
    ${cardOf('',rng('baseop','Opacity',0,1,.05,l.baseOp,`data-baseop="${l.id}"`))}
    ${keyCard(l)}<div class="gal">${galHtml(l.base.key)}</div>
    <h2 class="h">Your own basemap</h2>
    <div class="card pad">${l.base.key?'':`<p>In use: <b>${esc(baseName(l.base))}</b></p>`}
      <form class="inrow" data-form="base"><input class="in" data-f="burl" placeholder="Paste a style or tiles link" aria-label="Link to a style or tiles" spellcheck="false" autocomplete="off"><button class="btn">Use</button></form>
      <button class="btn sm" data-act="basefile">${icon('upload')}Upload a style, GeoTIFF or PMTiles</button>
      ${l.baseErr||l.baseNote?`<p class="fine" style="color:var(--err)" role="alert">${esc(l.baseErr||l.baseNote)}</p>`:''}</div>
    ${L.length>1?`<button class="btn wide" data-act="baseall">${icon('copy')}Use this basemap on every map</button>`:''}`;
}
/* rebuilding keeps the cursor, focus and scroll position, and waits while a slider is being dragged */
let holding=false, pending=false;
body.addEventListener('pointerdown',e=>{if(e.target.matches('input[type=range],input[type=color]'))holding=true});
const letGo=()=>{holding=false;if(pending)renderPanel()}; ['pointerup','pointercancel','blur'].forEach(n=>addEventListener(n,letGo));
function renderPanel(){
  if(holding){pending=true;return} pending=false;
  const a=document.activeElement, f=body.contains(a)?a.dataset.f:null, sel=f&&a.matches('.in,input:not([type])')?[a.value,a.selectionStart,a.selectionEnd]:null, top=body.scrollTop;
  const [l,y]=ui.y?findY(ui.y):[], bl=ui.base&&L.find(x=>x.id===ui.base);
  const page=ui.tab==='present'?'present':y&&y.item?'y'+y.id:bl?'b'+bl.id:'maps'; if(page==='maps'){ui.y=ui.base=null}
  body.innerHTML=page==='present'?presentHtml():page[0]==='y'?layerHtml(l,y):page[0]==='b'?baseHtml(bl):mapsHtml();
  body.scrollTop=body.dataset.page===page?top:0; body.dataset.page=page;
  if(f){const e=$(`[data-f="${CSS.escape(f)}"]`,body);if(e){e.focus({preventScroll:true});if(sel){e.value=sel[0];try{e.setSelectionRange(sel[1],sel[2])}catch{}}}}
  $$('#tabs button').forEach(b=>{const on=b.dataset.tab===ui.tab;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1}); body.setAttribute('aria-labelledby','tab-'+ui.tab);
}
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(b){ui.tab=b.dataset.tab;ui.y=ui.base=null;renderPanel()}};
$('#tabs').onkeydown=e=>{if(/^Arrow(Left|Right)$/.test(e.key)){ui.tab=ui.tab==='maps'?'present':'maps';renderPanel();$('#tab-'+ui.tab).focus()}};
function openPage(p){ui.y=ui.base=null;Object.assign(ui,p);renderPanel();const b=$('.back',body);if(b)b.focus({preventScroll:true})}

const TIFFKEYS=['ramp','inv','c0','c1','c2'], REDRAW=['lf','lb','lp','la','by','nr','ramp','inv','c0','c1','c2'];
const paintNow=async(l,y)=>{await paintTiff(y.item,y.sty);if(!l.ready||!L.includes(l))return;const s=l.gl.getSource(y.pre+'img');if(s)s.updateImage(y.item.sources.img)}, repaintTiff=debounce(paintNow,60);
function restyle(l,y){
  if(!l.ready||!y.item||!L.includes(l)) return;
  y.item.layers.forEach(d=>{const id=y.pre+d.id; if(!l.gl.getLayer(id)) return; const {p,layout}=look(y,d); for(const k in p)l.gl.setPaintProperty(id,k,p[k]); for(const k in layout)l.gl.setLayoutProperty(id,k,layout[k])});
  label(l,y);
}
body.addEventListener('input',e=>{
  const t=e.target, d=t.dataset, v=t.type==='range'?+t.value:t.type==='checkbox'?t.checked:t.value;
  if(t.type==='range'){const o=t.parentNode.querySelector('output');if(o)o.textContent=(FMT[d.f]||same)(v)}
  if(d.k){const [l,y]=findY(ui.y);if(!y)return;y.sty[d.k]=v;if(d.k==='ld'&&v==='solid')delete y.sty.ld;TIFFKEYS.includes(d.k)?repaintTiff(l,y):restyle(l,y);if(REDRAW.includes(d.k)&&t.type!=='color')renderPanel()}
  else if(d.name){const l=L.find(x=>x.id==d.name);l.name=v.trim();placeLabels()}
  else if(d.title){const [l,y]=findY(d.title);y.title=v.trim()||'Layer';placeLabels()}
  else if(d.baseop){const l=L.find(x=>x.id==d.baseop);l.baseOp=v;if(l.ready)l.gl.setPaintProperty('cv-veil','background-opacity',1-v)}
  else if(d.g){st.lo[d.g][d.o]=v;applyLayout()}
  else return;
  saveSoon();
});
body.addEventListener('change',e=>{const d=e.target.dataset;if(d.k||(d.g&&e.target.type!=='text'))renderPanel()});
body.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.target.dataset.name||e.target.dataset.title))e.target.blur()});
body.addEventListener('submit',e=>{e.preventDefault();const l=L.find(x=>x.id===ui.base), v=$('input',e.target).value.trim(); if(e.target.dataset.form==='mapkey') return keyForm(e.target,v); if(!l||!v)return; useBase(l,v)});
async function keyForm(f,v){
  const k=f.dataset.k, b=BASES[k]; if(!v){if(mapKey(k)){LS.set('key-'+k,null);renderPanel();toast(`${b.locked} key removed from this browser`)}return}
  const btn=$('button',f); btn.disabled=true; const err=await saveKey(k,v); btn.disabled=false; if(err) toast(err,{err:true}); else{renderPanel();toast(`${b.locked} key saved in this browser`)}
}
const keyCard=l=>{const b=BASES[l.base.key]; return b&&b.locked?`<div class="card pad"><h3 style="padding:0">${b.locked} key</h3><form class="inrow" data-form="mapkey" data-k="${l.base.key}"><input class="in" data-f="mapkey" value="${esc(mapKey(l.base.key))}" placeholder="Paste your key" aria-label="${b.locked} key" spellcheck="false" autocomplete="off"><button class="btn">Save</button></form><p class="fine">Kept in this browser only. It isn’t put in links or project files. <a href="${b.site}" target="_blank" rel="noopener">Get a key</a></p></div>`:''};
async function useBase(l,input){
  const f=input instanceof File, key=!f&&keyForUrl(input), done=busy('Loading basemap…');
  if(!f&&!key&&!/^https?:\/\//i.test(input)) input='https://'+input;
  try{if(key&&!await unlock(key,input))return; const b=await setBase(l,key?{key}:f?{file:input,name:stem(input.name)}:{url:input}); if(b)fit(l,b)}finally{done()}
}

/* the menu on each map card */
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-menu]'); if(!b) return; const l=L.find(x=>x.id==b.dataset.menu), i=L.indexOf(l), it=(act,ic,t,dis,cls='')=>`<button data-act="${act}" data-l="${l.id}" class="${cls}" ${dis?'disabled':''}>${icon(ic)}${t}</button>`;
  $('#mapmenu').innerHTML=it('zooml','zoomto','Zoom to its data',!dataBounds([l]))+it('dup','copy','Duplicate map',L.length>=MAX)+it('mapup','up',i?`Swap with map ${LETTERS[i-1]}`:'Move up',!i)+it('mapdown','down',i<L.length-1?`Swap with map ${LETTERS[i+1]}`:'Move down',i===L.length-1)+'<hr>'+it('rmmap','trash','Remove map',L.length<2,'danger');
},true);
/* menus open next to the button that called them */
let menuBtn=null; document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[popovertarget]');if(b)menuBtn=b},true);
$$('.menu').forEach(m=>m.addEventListener('toggle',e=>{
  if(e.newState!=='open'){return} if(m.id==='bmmenu')renderMarks(); if(m.id==='moremenu')moreState();
  const r=(menuBtn&&menuBtn.isConnected?menuBtn:$('#sharebtn')).getBoundingClientRect(), w=m.offsetWidth, h=m.offsetHeight;
  m.style.left=clamp(r.right-w,8,Math.max(8,innerWidth-w-8))+'px'; m.style.top=(r.bottom+6+h>innerHeight&&r.top-h-6>0?r.top-h-6:Math.min(r.bottom+6,Math.max(8,innerHeight-h-8)))+'px';
  const first=$('input,button:not(:disabled)',m); if(first)first.focus({preventScroll:true});
}));
$$('.menu').forEach(m=>m.addEventListener('keydown',e=>{if(!/^Arrow(Up|Down)$/.test(e.key))return;e.preventDefault();const b=$$('button:not(:disabled),input',m),i=b.indexOf(document.activeElement);b[(i+(e.key==='ArrowDown'?1:-1)+b.length)%b.length].focus()}));
const closeMenus=()=>$$('.menu').forEach(m=>{try{m.hidePopover()}catch{}});
function moreState(){const c=(a,on)=>{const b=$(`#moremenu [data-act=${a}]`);b.setAttribute('aria-pressed',on);$('.chk',b).style.visibility=on?'':'hidden'};c('tiles',st.tiles)}

/* the add dialog, dropping files, pasting links */
let addTo='new';
function openAdd(target='new',url='',err=''){
  addTo=target!=='new'&&L.includes(target)?target:L.length>=MAX?L[0]:'new'; paintAdd(); $('#addurl').value=url; $('#adderr').hidden=!err; $('#adderr').textContent=err;
  const d=$('#add'); if(!d.open)d.showModal(); if(url||err)$('#addurl').focus();
}
function paintAdd(){
  $('#addto').innerHTML=`<button data-t="new" aria-pressed="${addTo==='new'}" ${L.length>=MAX?'disabled title="Four maps is the most you can compare"':''}>${icon('plus')}New map</button>`+L.map((l,i)=>`<button data-t="${l.id}" aria-pressed="${addTo===l}">${badge(i)}Map ${LETTERS[i]}</button>`).join('');
  $('#addgl').textContent=addTo==='new'?'Or start from a basemap':`Or change the basemap of map ${LETTERS[L.indexOf(addTo)]}`;
  $('#addgal').innerHTML=galHtml(addTo==='new'?null:addTo.base.key,'addbase');
}
$('#addto').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;addTo=b.dataset.t==='new'?'new':L.find(l=>l.id==b.dataset.t);paintAdd()};
$('#addform').onsubmit=e=>{e.preventDefault();const v=$('#addurl').value.trim();if(!v){$('#adderr').textContent='Paste a link first.';$('#adderr').hidden=false;$('#addurl').focus();return}$('#add').close();addSource(v,addTo)};
let fileFor=null; const pickFiles=(fn,accept=ACCEPT,many=true)=>{fileFor=fn;const f=$('#file');f.accept=accept;f.multiple=many;f.click()};
$('#file').onchange=e=>{const fs=[...e.target.files];e.target.value='';if(fs.length&&fileFor)fileFor(fs)};
async function addFiles(files,target){   /* the parts of one Shapefile count as one file. Several files become several maps while there is room */
  const main1=[], side={}; files.forEach(f=>{if(['dbf','prj','cpg','shx'].includes(extOf(f.name)))(side[stem(f.name).toLowerCase()]||={})[extOf(f.name)]=f;else main1.push(f)});
  if(!main1.length) main1.push(...files.slice(0,1));
  if(main1.length===1&&/\.json$/i.test(main1[0].name)){try{const j=JSON.parse(await main1[0].text());if(j&&j.app==='CartoVue')return openProject(main1[0])}catch{}}
  let last=target;
  for(const f of main1){const t=target==='new'&&L.length>=MAX?(L.includes(last)?last:L[L.length-1]):target, opts={}, s=side[stem(f.name).toLowerCase()]; if(s&&extOf(f.name)==='shp')opts.side=s; const ok=await addSource(f,t,opts); if(ok&&t==='new')last=L[L.length-1]}
}
let dragDepth=0, own=false; addEventListener('dragstart',()=>{own=true}); addEventListener('dragend',()=>{own=false});   /* a link dragged from this page isn't new data */
const underDialog=()=>rec||$('dialog[open]:not(#add)'), hasFiles=e=>!own&&e.dataTransfer&&[...e.dataTransfer.types].some(t=>t==='Files'||t==='text/uri-list'), dropEl=$('#drop');
const endDrop=()=>{dragDepth=0;dropEl.hidden=true};
addEventListener('dragenter',e=>{if(!hasFiles(e)||underDialog())return;e.preventDefault();dragDepth++;if(!dropEl.hidden)return;if($('#add').open)$('#add').close();
  dropEl.innerHTML=L.map((l,i)=>`<div data-t="${l.id}">${badge(i)}<span>Add to map ${LETTERS[i]}</span></div>`).join('')+(L.length<MAX?`<div data-t="new"><span style="font-size:32px;line-height:40px" aria-hidden="true">+</span><span>New map</span></div>`:''); dropEl.hidden=false});
addEventListener('dragleave',e=>{if(!hasFiles(e))return;if(--dragDepth<=0)endDrop()});
addEventListener('dragover',e=>{if(!hasFiles(e))return;e.preventDefault();const z=e.target.closest&&e.target.closest('#drop>div');$$('#drop>div').forEach(x=>x.classList.toggle('over',x===z))});
addEventListener('drop',e=>{if(!hasFiles(e))return;e.preventDefault();const z=e.target.closest&&e.target.closest('#drop>div'), t=z?(z.dataset.t==='new'?'new':L.find(l=>l.id==z.dataset.t)):L.length<MAX?'new':L[0], fs=[...e.dataTransfer.files], u=(e.dataTransfer.getData('text/uri-list').split(/\r?\n/).find(x=>x.trim()&&!x.startsWith('#'))||'').trim();endDrop();if(underDialog())return;if($('#add').open)$('#add').close();if(fs.length)addFiles(fs,t);else if(u)addSource(u,t)});
const typing=t=>t&&t.closest&&t.closest('input:not([type=range]):not([type=checkbox]):not([type=color]),textarea,select');
addEventListener('paste',e=>{if(typing(e.target)||rec||$('dialog[open]'))return;const fs=[...e.clipboardData.files], t=e.clipboardData.getData('text').trim();if(fs.length)addFiles(fs,'new');else if(/^https?:\/\/\S+$/.test(t))openAdd('new',t)});
