'use strict';
/* ---------- export: the picture is drawn from what is on screen, so it always matches ---------- */
function drawText(g,node,cs,r,d){
  const chars=[...node.data], range=document.createRange(), lines=[]; let at=0;
  for(const ch of chars){range.setStart(node,at);range.setEnd(node,at+=ch.length);const q=range.getClientRects()[0];if(!q||!q.width)continue;const last=lines[lines.length-1];if(last&&Math.abs(last.top-q.top)<2)last.s+=ch;else lines.push({s:ch,x:q.left,top:q.top,h:q.height})}
  const up=cs.textTransform==='uppercase', gap=parseFloat(cs.letterSpacing)||0, native='letterSpacing' in g;
  g.font=`${cs.fontWeight} ${parseFloat(cs.fontSize)*d}px ${cs.fontFamily}`; g.fillStyle=cs.color; g.textAlign='left'; g.textBaseline='alphabetic'; if(native) g.letterSpacing=gap*d+'px';
  if(cs.textShadow!=='none'){g.shadowColor='rgba(0,0,0,.65)';g.shadowBlur=8*d}
  for(const l of lines){
    const s=up?l.s.toUpperCase():l.s, m=g.measureText(s), asc=m.fontBoundingBoxAscent??parseFloat(cs.fontSize)*d*.95, desc=m.fontBoundingBoxDescent??parseFloat(cs.fontSize)*d*.25, y=(l.top-r.top+l.h/2)*d+(asc-desc)/2; let x=(l.x-r.left)*d;
    if(native||!gap) g.fillText(s.trimEnd(),x,y); else for(const ch of s){g.fillText(ch,x,y);x+=g.measureText(ch).width+gap*d}
  }
  g.shadowBlur=0; g.shadowColor='transparent'; if(native) g.letterSpacing='0px';
}
function drawEl(g,el,r,d){
  if(el.hidden) return; const cs=getComputedStyle(el), a=+cs.opacity; if(cs.display==='none'||cs.visibility==='hidden'||a<.02) return;
  const q=el.getBoundingClientRect(), x=(q.left-r.left)*d, y=(q.top-r.top)*d, w=q.width*d, h=q.height*d, rad=Math.min(w/2,h/2,(cs.borderTopLeftRadius.endsWith('%')?q.width/2:parseFloat(cs.borderTopLeftRadius)||0)*d); if(!w||!h) return;
  const box=()=>{g.beginPath();g.roundRect?g.roundRect(x,y,w,h,rad):g.rect(x,y,w,h)};
  g.save(); g.globalAlpha*=a;
  if(cs.backgroundImage.includes('gradient')){const top=el.classList.contains('pos-top'),gr=g.createLinearGradient(0,top?y:y+h,0,top?y+h:y);gr.addColorStop(0,'rgba(8,10,14,.82)');gr.addColorStop(.55,'rgba(8,10,14,.5)');gr.addColorStop(1,'rgba(8,10,14,0)');g.fillStyle=gr;g.fillRect(x,y,w,h)}
  else if(!/^(transparent|rgba\(\d+, \d+, \d+, 0\))$/.test(cs.backgroundColor)){if(cs.boxShadow!=='none'){g.shadowColor='rgba(0,0,0,.25)';g.shadowBlur=5*d;g.shadowOffsetY=d}g.fillStyle=cs.backgroundColor;box();g.fill();g.shadowColor='transparent';g.shadowBlur=g.shadowOffsetY=0}
  const bl=parseFloat(cs.borderLeftWidth); if(bl>1){g.save();box();g.clip();g.fillStyle=cs.borderLeftColor;g.fillRect(x,y,bl*d,h);g.restore()}
  if(cs.overflow==='hidden'){g.beginPath();g.rect(x,y-2*d,w+d,h+4*d);g.clip()}
  for(const n of el.childNodes) if(n.nodeType===1) drawEl(g,n,r,d); else if(n.nodeType===3&&n.data.trim()) drawText(g,n,cs,r,d);
  g.restore();
}
function compose(g,d){
  const r=stage.getBoundingClientRect(), W=r.width*d, H=r.height*d, m=L.length<2?'sbs':st.mode;
  g.save(); g.fillStyle='#fff'; g.fillRect(0,0,W,H);
  const put=l=>{const q=l.pane.getBoundingClientRect();g.drawImage(l.gl.getCanvas(),(q.left-r.left)*d,(q.top-r.top)*d,q.width*d,q.height*d)}, clip=(path,l)=>{g.save();g.beginPath();path();g.clip();put(l);g.restore()};
  if(m==='sbs') L.forEach(put);
  if(m==='fade') L.forEach(l=>{g.save();g.globalAlpha=l.pane.style.opacity===''?1:+l.pane.style.opacity;put(l);g.restore()});
  if(m==='swipe'){swipeRects().forEach(([a,b,c,e],i)=>clip(()=>g.rect(a*W,b*H,(c-a)*W,(e-b)*H),L[i])); g.fillStyle='#fff'; st.sx.slice(0,L.length===3?2:1).forEach(x=>g.fillRect(x*W-d,0,2*d,H)); if(L.length===4) g.fillRect(0,st.sy*H-d,W,2*d)}
  if(m==='lens'){put(L[0]); L.map((_,i)=>i).slice(1).sort((a,b)=>st.lens[b].r-st.lens[a].r).forEach(i=>{const c=st.lens[i],arc=()=>g.arc(c.x*d,c.y*d,c.r*d,0,7);clip(arc,L[i]);g.lineWidth=6*d;g.strokeStyle='#fff';g.beginPath();arc();g.stroke();g.lineWidth=3.5*d;g.strokeStyle=COLORS[i];g.beginPath();arc();g.stroke()})}
  if(!labels.hidden) [...labels.children].forEach(e=>drawEl(g,e,r,d)); drawEl(g,$('#poster'),r,d); drawEl(g,$('#foot'),r,d);
  const t=['CartoVue',$('#credits span').textContent.trim()].filter(Boolean).join('   ');   /* credits always travel with the picture */
  g.font=`400 ${10.5*d}px Geist,-apple-system,Helvetica,Arial,sans-serif`; g.textBaseline='middle'; const w=Math.min(g.measureText(t).width+14*d,W); g.fillStyle='rgba(255,255,255,.85)'; g.fillRect(0,H-20*d,w,20*d); g.fillStyle='#333a41'; g.fillText(t,7*d,H-9.5*d,W-14*d);
  g.restore();
}
const settle=(l,ms=12000)=>new Promise(ok=>{const t=setTimeout(ok,ms), go=()=>{clearTimeout(t);ok()}; l.gl.once('idle',go); l.gl.triggerRepaint()});
const download=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000)};
const fileName=()=>((st.layout==='poster'&&st.lo.poster.title)||L.map(nameOf).join(' vs ')||'cartovue').replace(/[^\p{L}\p{N} _-]+/gu,'').trim().replace(/\s+/g,'-').slice(0,60)||'cartovue';
const fonts=()=>Promise.all(['700 30px Fraunces','600 12px Geist','400 12px Geist'].map(f=>document.fonts.load(f).catch(()=>{})));
async function picture(scale){   /* larger sizes are redrawn by the maps, not stretched */
  const r=stage.getBoundingClientRect(), was=L.map(l=>l.gl.getPixelRatio()), done=busy('Drawing the image…');
  try{
    await fonts(); L.forEach(l=>l.gl.setPixelRatio(scale)); await Promise.all(L.map(l=>settle(l)));
    const cv=document.createElement('canvas'); cv.width=Math.round(r.width*scale); cv.height=Math.round(r.height*scale); compose(cv.getContext('2d'),scale);
    return await new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(Error('This size is too large for the browser. Choose a smaller one.'))));
  }finally{L.forEach((l,i)=>l.gl.setPixelRatio(was[i]??devicePixelRatio));done()}
}
let imgScale=2;
async function openImage(){
  if($('dialog[open]')) return; const r=stage.getBoundingClientRect(), max=8192/Math.max(r.width,r.height), opts=[[1,'Small'],[2,'Large'],[3,'Print']].filter(([s])=>s<=max); if(!opts.some(o=>o[0]===imgScale))imgScale=opts[opts.length-1]?.[0]||1;
  $('#imgsize').innerHTML=opts.map(([s,n])=>`<button data-v="${s}">${n}, ${Math.round(r.width*s)} × ${Math.round(r.height*s)}</button>`).join(''); press($$('#imgsize button'),b=>+b.dataset.v===imgScale);
  await fonts(); const cv=$('#imgprev'), d=Math.min(1,1040/r.width); cv.width=r.width*d; cv.height=r.height*d; compose(cv.getContext('2d'),d); $('#img').showModal();
}
$('#imgsize').onclick=e=>{const b=e.target.closest('button');if(b){imgScale=+b.dataset.v;press($$('#imgsize button'),x=>x===b)}};

/* video: the divider (or the fade) travels there and back while the page records itself */
const vid={mode:'swipe',len:6}; let rec=null;
const secondsOf=blob=>new Promise(ok=>{const v=document.createElement('video'),u=URL.createObjectURL(blob),end=s=>{clearTimeout(t);URL.revokeObjectURL(u);ok(s)},t=setTimeout(()=>end(NaN),4000);v.preload='metadata';v.onloadedmetadata=()=>end(v.duration);v.onerror=()=>end(NaN);v.src=u});
const vidPaint=()=>{press($$('#vidmode button'),b=>b.dataset.v===vid.mode);press($$('#vidlen button'),b=>+b.dataset.v===vid.len)};
function openVideo(){
  if(L.length<2) return toast('Add a second map first. A video shows the change between maps.');
  if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream) return toast('This browser can’t record video. Try Chrome, Edge, Firefox or a recent Safari.',{err:true});
  if($('dialog[open]')) return; if(st.mode==='fade'||st.mode==='swipe')vid.mode=st.mode; vidPaint(); $('#vid').showModal();
}
$('#vidmode').onclick=e=>{const b=e.target.closest('button');if(b){vid.mode=b.dataset.v;vidPaint()}}; $('#vidlen').onclick=e=>{const b=e.target.closest('button');if(b){vid.len=+b.dataset.v;vidPaint()}};
async function record(){
  if(rec) return; const type=['video/mp4;codecs=avc1.640028','video/mp4;codecs=avc1.42E01F','video/webm;codecs=vp9','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))||'';
  const keep={mode:st.mode,sx:[...st.sx],sy:st.sy,fade:st.fade}, n=L.length, name=fileName(); rec={stop:false}; const me=rec, halted=new Promise(r=>me.halt=r), rest=[$('header'),$('#panel'),$('#bar')], box=$('#rec'), bar=$('progress',box); rest.forEach(e=>e.inert=true); hideToast(); hidePoint(); box.hidden=false; bar.value=0; $('#rect').textContent='Getting ready';
  const restore=()=>{Object.assign(st,{sx:keep.sx,sy:keep.sy,fade:keep.fade,mode:keep.mode});rest.forEach(e=>e.inert=false);applyMode();box.hidden=true;rec=null};
  try{
    if(st.mode!==vid.mode){st.mode=vid.mode;applyMode()} await fonts(); await Promise.race([Promise.all(L.map(l=>settle(l,6000))),halted]); if(me.stop) return;
    const r=stage.getBoundingClientRect(), d=clamp(1920/Math.max(r.width,r.height),.5,2), cv=document.createElement('canvas'); cv.width=Math.round(r.width*d/2)*2; cv.height=Math.round(r.height*d/2)*2;
    const g=cv.getContext('2d',{alpha:false}), pose=e=>{if(st.mode==='swipe'){if(n===2)st.sx=[.05+.9*e];else if(n===3)st.sx=[.06+.32*e,.62+.32*e];else{st.sx=[.05+.9*e];st.sy=.05+.9*e}}else st.fade=e;paint();compose(g,d)};
    pose(0); const mr=new MediaRecorder(cv.captureStream(30),{...(type?{mimeType:type}:{}),videoBitsPerSecond:12e6}), chunks=[]; mr.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    const ended=new Promise((ok,no)=>{mr.onstop=ok;mr.onerror=e=>no(e.error||Error('Recording stopped unexpectedly.'))}); mr.start(500); $('#rect').textContent='Recording';
    const t0=performance.now(); await new Promise(ok=>{const step=()=>{const t=Math.min(1,(performance.now()-t0)/(vid.len*1000)),p=t<.5?t*2:2-t*2;pose(p*p*(3-2*p));bar.value=t;t<1&&!me.stop&&mr.state!=='inactive'?requestAnimationFrame(step):ok()};requestAnimationFrame(step)});
    if(mr.state!=='inactive') mr.stop(); await ended; if(me.stop) return;
    const mt=mr.mimeType||type, film=new Blob(chunks,{type:mt.split(';')[0]}), long=await secondsOf(film); download(film,`${name}.${mt.includes('mp4')?'mp4':'webm'}`);
    if(isFinite(long)&&long<vid.len*.75) toast(`Video saved, but it’s only ${long.toFixed(1)} seconds long because this computer couldn’t keep up. Close other tabs or make the window smaller, then try again.`,{err:true}); else toast('Video saved');
  }catch(e){toast(friendly(e),{err:true})}finally{restore()}
}
