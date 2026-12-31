'use strict';
/* ---------- the list of layers: groups, dragging, copying a look ----------
   A group is {id,name,open,vis} and its layers point to it with y.grp. They always sit together in the list,
   and a group with no layers left is gone. Lists on screen run top to bottom; l.layers runs bottom to top. */
const shown=y=>y.vis&&(!y.grp||y.grp.vis);
const newGroup=o=>({id:++uid,name:o.name||'Group',open:o.open!==false,vis:o.vis!==false});
const inGroup=(l,g)=>l.layers.filter(y=>y.grp===g), listed=l=>[...l.layers].reverse();
const findG=id=>{for(const l of L){const y=l.layers.find(y=>y.grp&&y.grp.id==id);if(y)return [l,y.grp]}return []};
function tidy(l){
  const out=[], done=new Set(); for(const y of l.layers) if(!y.grp) out.push(y); else if(!done.has(y.grp)){done.add(y.grp);out.push(...inGroup(l,y.grp))}
  l.layers.splice(0,Infinity,...out);
}
/* items go just above the layer "before" in the list, or to the bottom. grp: the group they join, null for none, undefined to keep theirs */
function moveTo(from,items,to,before,grp){
  from.layers.splice(0,Infinity,...from.layers.filter(y=>!items.includes(y))); if(grp!==undefined) items.forEach(y=>y.grp=grp);
  const list=listed(to), i=before?list.indexOf(before):-1; list.splice(i<0?list.length:i,0,...items); to.layers.splice(0,Infinity,...list.reverse()); tidy(to);
}
function relist(...ls){hidePoint();new Set(ls).forEach(draw);renderPanel();placeLabels();zoomButtons();credits();saveSoon()}
const snapshot=()=>{const was=L.map(l=>[l,l.layers.map(y=>[y,y.grp])]); return ()=>{const kept=was.filter(([l])=>L.includes(l)); kept.forEach(([l,ys])=>{l.layers.splice(0,Infinity,...ys.map(([y,g])=>{y.grp=g;return y}))}); relist(...kept.map(x=>x[0]))}};

/* one step up (1) or down (-1), also into and out of groups */
function stepLayer(l,y,by){
  const list=listed(l), i=list.indexOf(y), n=list[i-by]; if(!n&&!y.grp) return;
  if(y.grp&&(!n||n.grp!==y.grp)) y.grp=null; else if(n.grp!==y.grp){y.grp=n.grp;y.grp.open=true} else{list.splice(i,1);list.splice(i-by,0,y);l.layers.splice(0,Infinity,...list.reverse())} relist(l);
}
function stepGroup(l,g,by){
  const list=listed(l), own=list.filter(y=>y.grp===g), i=list.indexOf(own[0]), n=by>0?list[i-1]:list[i+own.length]; if(!n) return;
  const unit=n.grp?inGroup(l,n.grp):[n], rest=list.filter(y=>y.grp!==g), at=by>0?rest.indexOf(n)-unit.length+1:rest.indexOf(n)+unit.length; moveTo(l,own,l,rest[at]); relist(l);
}

/* rows of the list */
const HOLD=`<span class="hold" aria-hidden="true">${icon('grip')}</span>`;
function layerRow(y){
  const off=!shown(y), t=esc(y.title);
  return `<div class="row${off?' off':''}${y.err?' err':''}${y.grp?' nested':''}" data-row="y${y.id}">${HOLD}<button class="rowb" data-act="${y.err?'retry':'layer'}" data-y="${y.id}" data-f="y${y.id}" ${y.loading?'disabled':''}>${swatch(y)}<span><b title="${t}">${t}</b><small>${y.loading?'Loading…':y.err?esc(y.err)+' <u>Try again</u>':esc([y.item.kind,y.item.note].filter(Boolean).join(', '))}</small></span></button>`
    +(y.err?`<button class="ib" data-act="rmlayer" data-y="${y.id}" aria-label="Remove ${t}" title="Remove">${icon('trash')}</button>`:`<button class="ib" data-act="vis" data-y="${y.id}" data-f="v${y.id}" aria-pressed="${y.vis}" aria-label="Show ${t}" title="${y.vis?'Hide':'Show'}">${icon(y.vis?'eye':'eyeoff')}</button><button class="ib" popovertarget="mapmenu" data-ymenu="${y.id}" data-f="m${y.id}" aria-label="More for ${t}" title="More" ${y.loading?'disabled':''}>${icon('dots')}</button>`)+'</div>';
}
function groupRow(l,g){
  const n=inGroup(l,g).length, t=esc(g.name);
  return `<div class="row grp${g.vis?'':' off'}" data-row="g${g.id}">${HOLD}<button class="rowb" data-act="gopen" data-g="${g.id}" data-f="g${g.id}" aria-expanded="${g.open}"><span class="sw tw">${icon('next')}</span><span><b title="${t}">${t}</b><small>${n} layer${n===1?'':'s'}</small></span></button><button class="ib" data-act="gvis" data-g="${g.id}" data-f="w${g.id}" aria-pressed="${g.vis}" aria-label="Show group ${t}" title="${g.vis?'Hide':'Show'} the whole group">${icon(g.vis?'eye':'eyeoff')}</button><button class="ib" popovertarget="mapmenu" data-gmenu="${g.id}" data-f="h${g.id}" aria-label="More for group ${t}" title="More">${icon('dots')}</button></div>`;
}
const layerRows=l=>{let last=null;return listed(l).map(y=>{const head=y.grp&&y.grp!==last?groupRow(l,y.grp):'';last=y.grp;return head+(y.grp&&!y.grp.open?'':layerRow(y))}).join('')};

/* menus of a layer and of a group; they share the popover of the map menu */
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-ymenu],[data-gmenu]'); if(!b) return;
  const it=(act,ic,t,{off,cls='',small=''}={})=>`<button data-act="${act}" data-${b.dataset.ymenu?`y="${b.dataset.ymenu}"`:`g="${b.dataset.gmenu}"`} class="${cls}" ${off?'disabled':''}>${icon(ic)}<span>${t}${small?`<small>${small}</small>`:''}</span></button>`;
  if(b.dataset.ymenu){
    const [l,y]=findY(b.dataset.ymenu), why=pasteBlock(y);
    $('#mapmenu').innerHTML=it('zoomy','zoomto','Zoom to layer',{off:!y.item.bounds})+'<hr>'+it('scopy','copy','Copy style')+it('spaste','paste','Paste style',{off:!!why,small:why||`From ${esc(styleClip.title)}`})+'<hr>'
      +it('ygroup','folder',y.grp?'Move to a new group…':'Group with…',{off:l.layers.length<2&&!y.grp})+(y.grp?it('ungrp','out','Take out of group'):'')+(y.item.fc?'<hr>'+it('geojson','save','Download GeoJSON')+(csvOk(y)?it('csv','save','Download CSV'):''):'')+'<hr>'+it('rmlayer','trash','Remove layer',{cls:'danger'});
  }else{
    const [l,g]=findG(b.dataset.gmenu), ys=inGroup(l,g), ok=ys.some(y=>!pasteBlock(y));
    $('#mapmenu').innerHTML=it('gname','edit','Rename')+it('gzoom','zoomto','Zoom to group',{off:!ys.some(y=>y.item&&y.item.bounds)})+it('gpaste','paste','Paste style to all',{off:!ok,small:ok?`From ${esc(styleClip.title)}`:styleClip?'Nothing here can use the copied style':'Copy a layer’s style first'})+'<hr>'+it('gsplit','out','Ungroup',{small:'Keeps the layers'})+it('grm','trash','Remove group and layers',{cls:'danger'});
  }
},true);
async function groupDialog(l,y){
  const names=new Set(L.flatMap(l=>l.layers.map(y=>y.grp&&y.grp.name))); let n=1; while(names.has('Group '+n)) n++; const list=listed(l);
  const a=await ask({title:'Group layers',ok:'Group',fields:[{k:'n',label:'Group name',value:'Group '+n},{k:'y',label:'Layers in this group',type:'checks',options:list.map(o=>[o.id,o.title,y?o===y:list.length<3])}]}); if(!a||!L.includes(l)) return;
  const own=listed(l).filter(o=>a.y.includes(String(o.id))); if(!own.length) return toast('Tick at least one layer to make a group.',{err:true});
  const undo=snapshot(), now=listed(l), before=now.slice(now.indexOf(own[0])).find(o=>!own.includes(o)), g=newGroup({name:a.n.slice(0,80)}); moveTo(l,own,l,before,g); relist(l); toast(`Grouped ${own.length} layer${own.length===1?'':'s'}. Drag more in at any time.`,{action:'Undo',run:undo});
}

/* dragging. With a mouse a row can be grabbed anywhere; with a finger by its handle, so the list still scrolls */
let lift=null;
body.addEventListener('pointerdown',e=>{
  const r=!e.button&&!lift&&!rec&&e.target.closest('[data-row]'); if(!r||!$('.hold',r)||e.target.closest('.ib')||(e.pointerType==='touch'&&!e.target.closest('.hold'))) return;
  const id=r.dataset.row.slice(1), isG=r.dataset.row[0]==='g', [l,o]=isG?findG(id):findY(id), items=!o?[]:isG?listed(l).filter(y=>y.grp===o):[o]; if(!items.length||items.some(y=>y.loading)) return;
  lift={r,l,items,g:isG?o:null,id:e.pointerId,x:e.clientX,y:e.clientY,on:false,to:null};
});
function dropSpot(x,y){   /* where the layers would land, and where to draw the line that shows it */
  const maps=$$('.map',body); let m=maps[0]; for(const s of maps) if(y>=s.getBoundingClientRect().top-5) m=s; if(!m) return null;
  const l=L.find(l=>l.id==m.dataset.map), list=listed(l), rows=$$('[data-row]',m), box=m.getBoundingClientRect(); let r=rows[0]; for(const o of rows) if(y>=o.getBoundingClientRect().top) r=o;
  const q=r.getBoundingClientRect(), up=y<q.top+q.height/2, id=r.dataset.row.slice(1), spot=(i,grp,py)=>({l,before:list.slice(i).find(o=>!lift.items.includes(o)),grp,py,left:box.left+(grp?30:8),right:box.right-6});
  if(r.dataset.row[0]==='m') return spot(0,null,q.bottom);
  if(r.dataset.row[0]==='b') return spot(list.length,null,q.top);
  const g=r.dataset.row[0]==='g'?findG(id)[1]:null, o=g?null:findY(id)[1], at=g?list.findIndex(y=>y.grp===g):list.indexOf(o);
  if(lift.g){   /* a group can't go inside a group, so it lands above or below the whole one */
    const h=g||o.grp; if(!h) return spot(at+(up?0:1),undefined,up?q.top:q.bottom); const n=inGroup(l,h).length, first=list.findIndex(y=>y.grp===h), rs=rows.filter(e=>e.dataset.row==='g'+h.id||(e.dataset.row[0]==='y'&&findY(e.dataset.row.slice(1))[1].grp===h)), a=rs[0].getBoundingClientRect().top, b=rs[rs.length-1].getBoundingClientRect().bottom;
    return y<(a+b)/2?spot(first,undefined,a):spot(first+n,undefined,b);
  }
  if(g) return y<q.top+q.height*.3?spot(at,null,q.top):spot(at,g,q.bottom);
  return spot(at+(up?0:1),o.grp||null,up?q.top:q.bottom);
}
function liftMove(){
  if(!lift||!lift.on) return; const b=body.getBoundingClientRect(), {px,py}=lift, near=py<b.top+36?py-b.top-36:py>b.bottom-36?py-b.bottom+36:0;
  if(near&&px<b.right+40) body.scrollTop+=clamp(near/3,-12,12);   /* near an edge the list scrolls along */
  lift.ghost.style.transform=`translate(${px-lift.x}px,${py-lift.y}px)`; const s=px<b.right+60?dropSpot(px,clamp(py,b.top,b.bottom)):null; lift.to=s; lift.line.hidden=!s; if(s) Object.assign(lift.line.style,{left:s.left+'px',width:s.right-s.left+'px',top:clamp(s.py,b.top,b.bottom)-1.5+'px'});
  lift.raf=requestAnimationFrame(liftMove);
}
addEventListener('pointermove',e=>{
  if(!lift||e.pointerId!==lift.id) return; lift.px=e.clientX; lift.py=e.clientY; if(lift.on||Math.hypot(e.clientX-lift.x,e.clientY-lift.y)<5) return;
  if(!lift.r.isConnected){lift=null;return}
  const q=lift.r.getBoundingClientRect(), g=lift.ghost=lift.r.cloneNode(true), n=lift.line=document.createElement('div'); lift.on=holding=true; g.classList.add('ghost'); Object.assign(g.style,{left:q.left+'px',top:q.top+'px',width:q.width+'px',height:q.height+'px'}); n.className='dropline'; document.body.append(g,n);
  document.body.classList.add('lifting'); lift.items.forEach(y=>$$(`[data-row="y${y.id}"]`,body).forEach(r=>r.classList.add('gone'))); lift.r.classList.add('gone'); liftMove();
});
function liftEnd(drop){
  const d=lift; if(!d) return; lift=null; if(!d.on) return; cancelAnimationFrame(d.raf); d.ghost.remove(); d.line.remove(); document.body.classList.remove('lifting'); $$('.gone',body).forEach(r=>r.classList.remove('gone')); holding=false;
  const stop=e=>{e.stopPropagation();e.preventDefault()}; addEventListener('click',stop,{capture:true,once:true}); setTimeout(()=>removeEventListener('click',stop,true),0);   /* letting go isn't a click */
  const t=drop&&d.to, state=()=>JSON.stringify(L.map(l=>l.layers.map(y=>[y.id,y.grp&&y.grp.id]))); if(!t||!L.includes(t.l)||!L.includes(d.l)||d.items.some(y=>!d.l.layers.includes(y))){if(pending)renderPanel();return}
  const was=state(), undo=snapshot(); moveTo(d.l,d.items,t.l,t.before,d.g?undefined:t.grp); if(was===state()){if(pending)renderPanel();return}
  relist(d.l,t.l); if(d.l!==t.l) toast(`Moved ${d.g?d.g.name:d.items[0].title} to map ${LETTERS[L.indexOf(t.l)]}`,{action:'Undo',run:undo});
}
addEventListener('pointerup',e=>{if(lift&&e.pointerId===lift.id)liftEnd(true)}); addEventListener('pointercancel',()=>liftEnd(false)); addEventListener('blur',()=>liftEnd(false));
addEventListener('keydown',e=>{if(e.key==='Escape'&&lift&&lift.on){e.stopImmediatePropagation();liftEnd(false)}},true);
body.addEventListener('keydown',e=>{
  if(!e.altKey||!/^Arrow(Up|Down)$/.test(e.key)) return; const r=e.target.closest('[data-row]'), k=r&&r.dataset.row; if(!k||!/^[yg]/.test(k)) return; e.preventDefault(); const by=e.key==='ArrowUp'?1:-1;
  if(k[0]==='g') stepGroup(...findG(k.slice(1)),by); else{const [l,y]=findY(k.slice(1));if(y&&!y.loading)stepLayer(l,y,by)}
});

/* copy and paste a look. It is kept in this browser, so it also works between tabs */
const readClip=()=>(c=>isObj(c)&&typeof c.kind==='string'&&isObj(c.sty)?{kind:c.kind,title:String(c.title||'a layer'),sty:c.sty}:null)(LS.get('style'));
let styleClip=readClip();
addEventListener('storage',e=>{if(e.key!=='cv-style'&&e.key!==null)return;styleClip=readClip();try{$('#mapmenu').hidePopover()}catch{}renderPanel()});   /* copied in another tab. An open menu would still name the old style */
const lookKind=y=>y.item.geom!=='raster'?y.item.geom:y.item.tiff&&y.item.tiff.nb<3?'values':'raster', isImg=k=>k==='raster'||k==='values';
const pasteBlock=y=>!styleClip?'Copy another layer’s style first':!y.item?'This layer isn’t loaded':isImg(styleClip.kind)!==isImg(lookKind(y))?isImg(styleClip.kind)?'The copied style is for images':'The copied style isn’t for images':'';
function pastedLook(y){   /* everything between layers of one kind, otherwise what both kinds have */
  const from=styleClip.kind, to=lookKind(y), s=only(styleClip.sty,STY), out=from===to?s:{...y.sty}, notes=[];
  if(from!==to){
    const keys=isImg(to)?['op','br','ct','sa','hu','rs']:['color','by','nr','so','ld',...(to==='vt'||from==='vt'?[]:['lf','ls','lt','ly','lc','lh','lb','lw','lu','la','lz']),...(to==='pt'||from==='pt'?[]:['sw','op'])]; keys.forEach(k=>{if(s[k]===undefined)delete out[k];else out[k]=s[k]});
  }
  if(out.ramp==='file'&&!(y.item.tiff&&y.item.tiff.pal)) out.ramp='viridis';
  if(out.by&&!(y.item.fields||{})[out.by]){notes.push(`can’t be coloured by “${out.by}”`);delete out.by} if(out.lf&&!(y.item.names||[]).includes(out.lf)){notes.push(`has no “${out.lf}” to label`);delete out.lf}
  if(!out.color&&!isImg(to)&&to!=='vt') out.color=y.sty.color; return [out,notes];
}
function pasteStyle(ys){
  const jobs=ys.map(([l,y])=>[l,y,y.sty,...pastedLook(y)]), set=(k)=>{jobs.forEach(j=>{j[1].sty={...j[k]};if(j[1].item.tiff)paintNow(j[0],j[1]);restyle(j[0],j[1])});renderPanel();saveSoon()}; set(3);
  const n=jobs.length, note=n===1&&jobs[0][4].length?`. This layer ${jobs[0][4].join(' and ')}`:''; toast((n===1?`Style pasted onto ${jobs[0][1].title}`:`Style pasted onto ${n} layers`)+note,{action:'Undo',run:()=>set(2)});
}
const eachIn=(b,fn)=>{const [l,g]=findG(b.dataset.g);if(g)fn(l,g,inGroup(l,g))};
const LAYACT={
  scopy:b=>{const [,y]=findY(b.dataset.y);styleClip={kind:lookKind(y),title:y.title,sty:{...y.sty}};LS.set('style',styleClip);renderPanel();toast('Style copied. Paste it onto another layer from its menu.')},
  spaste:b=>{const [l,y]=findY(b.dataset.y);if(y&&!pasteBlock(y))pasteStyle([[l,y]])},
  gpaste:b=>eachIn(b,(l,g,ys)=>pasteStyle(ys.filter(y=>!pasteBlock(y)).map(y=>[l,y]))),
  ygroup:b=>groupDialog(...findY(b.dataset.y)), grouplayers:b=>groupDialog(byL(b)),
  ungrp:b=>{const [l,y]=findY(b.dataset.y),undo=snapshot(),ys=listed(l).filter(o=>o.grp===y.grp),rest=listed(l).filter(o=>o!==y),next=rest[rest.indexOf(ys.filter(o=>o!==y).pop())+1];if(ys.length>1)moveTo(l,[y],l,next,null);else y.grp=null;relist(l);toast(`Took ${y.title} out of the group`,{action:'Undo',run:undo})},
  gopen:b=>eachIn(b,(l,g)=>{g.open=!g.open;renderPanel();saveSoon()}),
  gvis:b=>eachIn(b,(l,g,ys)=>{g.vis=!g.vis;ys.forEach(y=>restyle(l,y));hidePoint();renderPanel();saveSoon()}),
  gname:b=>eachIn(b,async(l,g)=>{const a=await ask({title:'Rename group',ok:'Rename',fields:[{k:'n',label:'Group name',value:g.name}]});if(a&&a.n){g.name=a.n.slice(0,80);renderPanel();saveSoon()}}),
  gzoom:b=>eachIn(b,(l,g,ys)=>fit(l,union(ys.map(y=>y.item&&y.item.bounds)),500)),
  gsplit:b=>eachIn(b,(l,g,ys)=>{const undo=snapshot(), vis=ys.map(y=>y.vis);ys.forEach(y=>{y.grp=null;y.vis=y.vis&&g.vis});relist(l);toast(`Ungrouped ${g.name}`,{action:'Undo',run:()=>{ys.forEach((y,i)=>y.vis=vis[i]);undo()}})}),
  grm:b=>eachIn(b,(l,g,ys)=>{const undo=snapshot();l.layers.splice(0,Infinity,...l.layers.filter(y=>!ys.includes(y)));relist(l);refresh();toast(`Removed ${g.name}`,{action:'Undo',run:()=>{undo();refresh()}})})
};
