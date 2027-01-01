'use strict';
/* ---------- compare modes ---------- */
const drag=(e,fn)=>{e.addEventListener('pointerdown',ev=>{ev.preventDefault();e.focus({preventScroll:true});e.setPointerCapture(ev.pointerId)});e.addEventListener('pointermove',ev=>{if(e.hasPointerCapture(ev.pointerId)){const r=stage.getBoundingClientRect();fn(ev.clientX-r.left,ev.clientY-r.top)}});e.addEventListener('pointerup',saveSoon)};
const make=(cls,html='')=>{const e=document.createElement('div');e.className=cls;e.innerHTML=html;ov.append(e);return e};
const keyStep=(e,ev,fn)=>{const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key];if(!k)return;ev.preventDefault();ev.stopPropagation();fn(k[0]*(ev.shiftKey?5:1),k[1]*(ev.shiftKey?5:1));saveSoon()};
let sizeWas=[0,0];
const cols=()=>{const n=L.length;if(n===4)return 2;const w=stage.clientWidth,h=stage.clientHeight;return w<h*(n===3?1.1:.95)?1:n};

function applyMode(){
  const m=st.mode, n=L.length; hidePoint();
  if(st.n!==n){st.n=n;st.lens=[];st.merged=new Set();if(st.sx.length!==(n===3?2:1))st.sx=n===3?[1/3,2/3]:[.5]}
  stage.className=m; main.dataset.mode=m; main.dataset.lay=st.layout;
  const c=cols(); stage.style.setProperty('--cols',c); stage.style.setProperty('--rows',Math.ceil(n/c));
  L.forEach(l=>Object.assign(l.pane.style,{clipPath:'',opacity:'',zIndex:''}));
  if(n>1&&(m!=='sbs')&&L[0]) follow(L[0].gl);
  press($$('#modes button'),b=>b.dataset.m===m);
  buildOverlay(); buildBar(); paint(); credits(); zoomButtons();
  requestAnimationFrame(()=>L.forEach(l=>l.gl.resize())); dots();
}
/* side by side, the place under the mouse is marked on every other map */
let over=null, dotting=0;
function dots(){cancelAnimationFrame(dotting);dotting=requestAnimationFrame(()=>{
  if(over&&!L.includes(over.l)) over=null; const at=over&&st.mode==='sbs'&&!rec?over.l.gl.unproject([over.x,over.y]):null, i=over?L.indexOf(over.l):0;
  L.forEach(o=>{const d=$('.twin',o.pane); if(!at||o===over.l){d.hidden=true;return}
    const mid=o.gl.getCenter().lng, p=o.gl.project([at.lng+Math.round((mid-at.lng)/360)*360,at.lat]); d.hidden=!(p.x>=0&&p.y>=0&&p.x<=o.pane.clientWidth&&p.y<=o.pane.clientHeight); d.style.setProperty('--c',COLORS[i]); d.style.transform=`translate(${p.x}px,${p.y}px)`});
})}
function watchCursor(l){
  l.pane.onpointermove=e=>{if(e.pointerType!=='mouse')return;const r=l.pane.getBoundingClientRect();over={l,x:e.clientX-r.left,y:e.clientY-r.top};dots()};
  l.pane.onpointerleave=()=>{if(over&&over.l===l){over=null;dots()}};
}
function buildOverlay(){
  ov.innerHTML=''; const n=L.length; if(n<2) return;
  if(st.mode==='swipe'){
    if(n<4) st.sx.forEach((_,k)=>{
      const d=make('dv',`<div class="hd">${badge(k)}${icon('lr')}${badge(k+1)}</div>`); d.dataset.k=k; d.tabIndex=0; d.setAttribute('role','slider'); d.setAttribute('aria-label',`Divider between ${LETTERS[k]} and ${LETTERS[k+1]}`); d.setAttribute('aria-valuemin',5); d.setAttribute('aria-valuemax',95);
      const set=v=>{st.sx[k]=clamp(v,(st.sx[k-1]??0)+.05,(st.sx[k+1]??1)-.05);paint()};
      drag(d,x=>set(x/stage.clientWidth)); d.onkeydown=e=>keyStep(d,e,dx=>set(st.sx[k]+dx/100)); d.ondblclick=()=>{set(n===3?(k+1)/3:.5);saveSoon()};
    });
    if(n===3){
      const lk=make('lk',`<button class="lkn" title="Move both dividers" aria-label="Move both dividers">${icon('lr')}</button>`), kn=lk.firstChild; let o;
      const shift=(a,b,d)=>{d=clamp(d,.05-a,.95-b);st.sx=[a+d,b+d];paint()};
      kn.onpointerdown=e=>{kn.setPointerCapture(e.pointerId);o={x:e.clientX,a:st.sx[0],b:st.sx[1]}};
      kn.onpointermove=e=>{if(kn.hasPointerCapture(e.pointerId))shift(o.a,o.b,(e.clientX-o.x)/stage.clientWidth)}; kn.onpointerup=saveSoon;
      kn.onkeydown=e=>keyStep(kn,e,dx=>shift(st.sx[0],st.sx[1],dx/100));
    }
    if(n===4){make('dv x');make('hz');const k=make('knob',icon('move')); k.tabIndex=0; k.setAttribute('role','application'); k.setAttribute('aria-label','Crossing point of the four maps. Use the arrow keys to move it');
      const set=(x,y)=>{st.sx[0]=clamp(x,.05,.95);st.sy=clamp(y,.05,.95);paint()}; drag(k,(x,y)=>set(x/stage.clientWidth,y/stage.clientHeight)); k.onkeydown=e=>keyStep(k,e,(dx,dy)=>set(st.sx[0]+dx/100,st.sy+dy/100))}
  }
  if(st.mode==='lens') for(let k=1;k<n;k++){
    st.lens[k]=st.lens[k]||homeLens(k);
    const e=make('lens',`<i class="ring"></i><button class="grip" title="Drag to move. Arrow keys also work" aria-label="Move lens ${LETTERS[k]}">${LETTERS[k]}</button><button class="size" title="Drag to resize. Arrow keys also work" aria-label="Resize lens ${LETTERS[k]}">${icon('size')}</button><button class="unm" hidden>Move out</button>`);
    e._k=k; e.style.setProperty('--c',COLORS[k]); e.style.setProperty('--on',ON[k]); moveLens(e.querySelector('.grip'),k); sizeLens(e.querySelector('.size'),k); e.querySelector('.unm').onclick=()=>{unmerge(k);saveSoon()};
  }
}
const homeLens=k=>{const m=L.length-1,W=stage.clientWidth,H=stage.clientHeight,tall=H>W&&m>1,p=k/(m+1);return {x:tall?W/2:W*p,y:tall?H*p:H/2,r:Math.max(50,Math.min(W,H)*(m>1?Math.min(.2,Math.max(W,H)/Math.min(W,H)*(tall?.34:.4)/(m+1)):.28))}};
/* lenses can sit inside one another; those move together until "Move out" is pressed */
const pk=(a,b)=>Math.min(a,b)+'-'+Math.max(a,b);
function group(k){const g=new Set([k]);let ch=1;while(ch){ch=0;st.merged.forEach(p=>{const[a,b]=p.split('-').map(Number);if(g.has(a)&&!g.has(b)){g.add(b);ch=1}if(g.has(b)&&!g.has(a)){g.add(a);ch=1}})}return g}
function moveLens(b,k){
  let g,base,p0; const W=()=>stage.clientWidth, H=()=>stage.clientHeight;
  const start=(x,y)=>{g=group(k);base={};g.forEach(j=>base[j]={...st.lens[j]});p0={x,y}};
  const apply=(dx,dy)=>{g.forEach(j=>{st.lens[j].x=base[j].x+dx;st.lens[j].y=base[j].y+dy});paint()};
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);start(e.clientX,e.clientY)}; b.onpointerup=saveSoon;
  b.onpointermove=e=>{
    if(!b.hasPointerCapture(e.pointerId)) return;
    let tx=base[k].x+e.clientX-p0.x, ty=base[k].y+e.clientY-p0.y; const r=st.lens[k].r;
    for(let o=1;o<L.length;o++){
      if(g.has(o)) continue;
      const c=st.lens[o],dx=tx-c.x,dy=ty-c.y,d=Math.hypot(dx,dy),minD=r+c.r;
      if(d<c.r*.35){   /* near the centre of another lens: join it, at a clearly different size */
        st.merged.add(pk(k,o)); const me=st.lens[k],r0=me.r,mates=[...group(k)].filter(j=>j!==k); let t=1;
        while(mates.some(j=>Math.abs(st.lens[j].r-me.r)<8)&&t<12){me.r=r0-12*t>=50?r0-12*t:r0+12*t;t++}
        apply(c.x-base[k].x,c.y-base[k].y); start(e.clientX,e.clientY); return}
      if(d<minD&&d>0){const f=(minD-(minD-d)*.2)/d;tx=c.x+dx*f;ty=c.y+dy*f}   /* otherwise lenses push back a little */
    }
    apply(clamp(tx,0,W())-base[k].x,clamp(ty,0,H())-base[k].y);
  };
  b.onkeydown=e=>keyStep(b,e,(dx,dy)=>{start(0,0);apply(clamp(base[k].x+dx*8,0,W())-base[k].x,clamp(base[k].y+dy*8,0,H())-base[k].y)});
}
function resizeLens(k,r){
  const c=st.lens[k],g=group(k); r=Math.min(r,Math.min(stage.clientWidth,stage.clientHeight)*.48);
  for(let o=1;o<L.length;o++) if(!g.has(o)){const q=st.lens[o];r=Math.min(r,Math.hypot(c.x-q.x,c.y-q.y)-q.r)}
  c.r=Math.max(50,r); paint();
}
function sizeLens(b,k){drag(b,(x,y)=>{const c=st.lens[k];resizeLens(k,Math.hypot(x-c.x,y-c.y))}); b.onkeydown=e=>keyStep(b,e,(dx,dy)=>resizeLens(k,st.lens[k].r+(dx-dy)*6))}
function unmerge(k){
  const c=st.lens[k], rest=[...group(k)].filter(j=>j!==k); if(!rest.length) return;
  [...st.merged].forEach(p=>{const[a,b]=p.split('-').map(Number);if(a===k||b===k)st.merged.delete(p)});
  rest.slice(1).forEach(j=>st.merged.add(pk(j,rest[0])));
  const q=st.lens[rest[0]], gap=c.r+Math.max(...rest.map(j=>st.lens[j].r))+14, W=stage.clientWidth, H=stage.clientHeight;
  const at=[[q.x+gap,q.y],[q.x-gap,q.y],[q.x,q.y+gap],[q.x,q.y-gap]], ok=at.find(([x,y])=>x-c.r>=0&&x+c.r<=W&&y-c.r>=0&&y+c.r<=H)||at[0];
  c.x=clamp(ok[0],0,W); c.y=clamp(ok[1],0,H); paint();
}
const swipeRects=()=>{const s=st.sx,y=st.sy,n=L.length;return n===1?[[0,0,1,1]]:n===2?[[0,0,s[0],1],[s[0],0,1,1]]:n===3?[[0,0,s[0],1],[s[0],0,s[1],1],[s[1],0,1,1]]:[[0,0,s[0],y],[s[0],0,1,y],[0,y,s[0],1],[s[0],y,1,1]]};
const fadeWeights=()=>{const n=L.length;return L.map((_,i)=>n<2?1:Math.max(0,1-Math.abs(st.fade*(n-1)-i)))};
function paint(){   /* positions only: cheap enough to run on every pointer move */
  const m=st.mode, n=L.length;
  if(n>1&&m==='swipe'){
    const R=swipeRects(), s=st.sx;
    L.forEach((l,i)=>{const[a,b,c,d]=R[i];l.pane.style.clipPath=`inset(${b*100}% ${(1-c)*100}% ${(1-d)*100}% ${a*100}%)`});
    $$('.dv',ov).forEach(d=>{const v=s[d.dataset.k||0]*100;d.style.left=v+'%';if(d.tabIndex===0){d.setAttribute('aria-valuenow',Math.round(v))}});
    const lk=$('.lk',ov); if(lk){lk.style.left=s[0]*100+'%';lk.style.width=(s[1]-s[0])*100+'%'}
    const h=$('.hz',ov), k=$('.knob',ov); if(h){h.style.top=st.sy*100+'%';k.style.left=s[0]*100+'%';k.style.top=st.sy*100+'%'}
  }
  if(n>1&&m==='lens'){
    const z=(c,k)=>100000-Math.round(c.r*100)-k;   /* a smaller lens sits above a bigger one */
    L.forEach((l,i)=>{if(!i)return;const c=st.lens[i];l.pane.style.clipPath=`circle(${c.r}px at ${c.x}px ${c.y}px)`;l.pane.style.zIndex=z(c,i)}); ov.style.zIndex=200000;
    $$('.lens',ov).forEach(e=>{const k=e._k,c=st.lens[k]; Object.assign(e.style,{left:c.x-c.r+'px',top:c.y-c.r+'px',width:2*c.r+'px',height:2*c.r+'px',zIndex:z(c,k)});
      const sz=$('.size',e); sz.style.left=sz.style.top=c.r*1.7071+'px';
      $('.unm',e).hidden=![...group(k)].some(o=>o!==k&&(st.lens[o].r>c.r||(st.lens[o].r===c.r&&o<k)))});
  } else ov.style.zIndex='';
  if(n>1&&m==='fade'){let sum=0;fadeWeights().forEach((w,i)=>{sum+=w;L[i].pane.style.opacity=i?(sum?w/sum:0):1})}
  placeLabels(); updateBar();
}
const setMode=m=>{st.mode=m;applyMode();saveSoon()};
const setFade=v=>{st.fade=clamp(v,0,1);paint()};
new ResizeObserver(()=>{   /* lenses keep their relative place when the window changes */
  const w=stage.clientWidth,h=stage.clientHeight,[pw,ph]=sizeWas; if(!w||!h) return;
  if(pw&&ph&&(pw!==w||ph!==h)){const k=Math.min(w,h)/Math.min(pw,ph);st.lens.forEach(c=>{if(c){c.x*=w/pw;c.y*=h/ph;c.r=Math.max(50,c.r*k)}})}
  sizeWas=[w,h]; if(!L.length) return; const c=cols(); stage.style.setProperty('--cols',c); stage.style.setProperty('--rows',Math.ceil(L.length/c)); hidePoint(); paint();
}).observe(stage);

/* the bar under the map holds the controls of the current mode */
function buildBar(){
  const m=st.mode, n=L.length, c=$('#ctl'), hint=$('#hint span');
  if(n<2){c.innerHTML=`<button class="btn sm" data-act="add">${icon('plus')}Add a second map to compare</button>`;hint.textContent='';return}
  if(m==='sbs') c.innerHTML=`<button class="tgl" data-act="linkviews" aria-pressed="${st.linked}">${icon('link')}<span>${st.linked?'Views linked':'Views not linked'}</span></button>`;
  if(m==='swipe') c.innerHTML=`<div class="pct">${L.map((_,i)=>`<span>${badge(i)}<b></b></span>`).join('')}</div><button class="btn sm" data-act="even">Even split</button>`;
  if(m==='lens') c.innerHTML=(n===2?`<label>Lens size<input type="range" id="lensr" min="50" max="100" aria-label="Lens size"></label>`:'')+`<button class="btn sm" data-act="lensreset">Reset ${n>2?'lenses':'lens'}</button>`;
  if(m==='fade'){
    const stop=(_,i)=>`<button class="badge" data-act="fadeto" data-i="${i}" title="Show only ${LETTERS[i]}" aria-label="Show only map ${LETTERS[i]}" style="--c:${COLORS[i]};--on:${ON[i]};--p:${i/(n-1)}">${LETTERS[i]}</button>`, r='<input type="range" id="fader" min="0" max="100" step="1" aria-label="Fade position">';
    c.innerHTML=n===2?stop(0,0)+r+stop(0,1):`<div class="stops">${L.map(stop).join('')}${r}</div>`;   /* each letter sits where its map is fully shown */
  }
  hint.textContent={sbs:st.linked?'Drag any map and the others follow':'Each map moves on its own',swipe:'Drag the divider, or click the map to move it there',lens:'Drag a lens by its letter',fade:'Slide to blend between the maps'}[m];
}
function updateBar(){
  const n=L.length; if(n<2) return;
  if(st.mode==='swipe'){const R=swipeRects();$$('#ctl .pct b').forEach((b,i)=>{const[a,t,c,d]=R[i]||[0,0,0,0];b.textContent=Math.round((c-a)*(d-t)*100)+'%'})}
  const f=$('#fader'); if(f&&+f.value!==Math.round(st.fade*100)) f.value=st.fade*100; if(f) f.setAttribute('aria-valuetext',fadeWeights().map((w,i)=>w>0?`${LETTERS[i]} ${Math.round(w*100)}%`:'').filter(Boolean).join(', '));
  const r=$('#lensr'); if(r&&st.lens[1]){r.max=Math.round(Math.min(stage.clientWidth,stage.clientHeight)*.48);r.value=st.lens[1].r}
}
$('#ctl').addEventListener('input',e=>{
  if(e.target.id==='fader'){let v=e.target.value/100;const n=L.length-1;for(let i=0;i<=n;i++)if(Math.abs(v-i/n)<.02)v=i/n;st.fade=v;paint();saveSoon()}
  if(e.target.id==='lensr'){resizeLens(1,+e.target.value);saveSoon()}
});
function readout(){const m=L[0]&&L[0].gl;if(!m)return;const c=m.getCenter().wrap();$('#cam').innerHTML=`${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}<span class="z"> &nbsp;z${m.getZoom().toFixed(1)}</span>`;$('#north').hidden=Math.abs(m.getBearing())<.5&&m.getPitch()<.5;$('#north svg').style.transform=`rotate(${-m.getBearing()}deg)`}
function zoomButtons(){$('#fitall').hidden=!dataBounds()}

/* credits of every visible map, gathered in one place. Source text is untrusted, so only plain text and web links survive */
const credits=debounce(()=>{
  const seen=new Map(), doc=new DOMParser();
  L.forEach(l=>{const sc=l.gl.style&&l.gl.style.sourceCaches||{}; for(const k in sc){const a=sc[k].getSource().attribution; if(!a) continue;
    const d=doc.parseFromString(a,'text/html').body; d.querySelectorAll('script,style').forEach(x=>x.remove());
    const walk=n=>[...n.childNodes].map(c=>c.nodeType===3?esc(c.data):c.nodeType!==1?'':c.nodeName==='A'&&/^https?:/.test(c.getAttribute('href')||'')?`<a href="${esc(c.getAttribute('href'))}" target="_blank" rel="noopener">${esc(c.textContent.trim())}</a>`:walk(c)).join('');
    const key=d.textContent.trim(); if(key) seen.set(key,walk(d).trim())}});
  const e=$('#credits span'), html=[...seen.values()].join(' | '); if(e.innerHTML!==html) e.innerHTML=html; $('#credits').hidden=!html; if($('#made').offsetWidth) placeLabels();
},150);
$('#credits button').onclick=e=>{const on=$('#credits').classList.toggle('open');e.currentTarget.setAttribute('aria-expanded',on)};
