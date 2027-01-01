'use strict';
/* ---------- presentation ---------- */
const LAYS={standard:['Standard','Names in the corner'],captions:['Captions','Figure labels'],poster:['Poster','Title, text and labels'],clean:['Clean','Nothing but the maps']};
const layPic=k=>`<svg viewBox="0 0 120 58" aria-hidden="true"><rect width="59" height="58" fill="var(--sunk)"/><rect x="61" width="59" height="58" fill="var(--line)"/><g fill="var(--ink)">${{standard:'<rect x="5" y="5" width="24" height="7" rx="2"/><rect x="66" y="5" width="24" height="7" rx="2"/>',captions:'<rect x="16" y="45" width="27" height="7" rx="2"/><rect x="77" y="45" width="27" height="7" rx="2"/>',poster:'<rect x="30" y="8" width="60" height="8" rx="1.500"/><rect x="42" y="20" width="36" height="4" rx="1"/><rect x="16" y="45" width="27" height="7" rx="2"/><rect x="77" y="45" width="27" height="7" rx="2"/>',clean:''}[k]}</g></svg>`;
function presentHtml(){
  const o=st.lo, a=(g,k)=>`data-g="${g}" data-o="${k}"`, AL=[['left','Left'],['center','Centre'],['right','Right']], TB=[['top','Top'],['bottom','Bottom']], SZ=[['s','Small'],['m','Medium'],['l','Large']], p=o.poster, c=o.cap;
  const caps=cardOf('Map names',pick('cpos','Position',TB,c.pos,a('cap','pos'))+pick('cal','Align',AL,c.align,a('cap','align'))+rng('off','From edge',4,160,2,c.off,a('cap','off'))+pick('cst','Style',[['tab','Tab'],['pill','Dark pill'],['light','Light pill'],['text','Plain text']],c.style,a('cap','style'))+pick('csz','Size',SZ,c.size,a('cap','size'))+(c.style==='tab'?'':chk('dot','Colour dot',c.dot,a('cap','dot'))));
  return `<h2 class="h">Style</h2><div class="gal" style="margin-bottom:12px">${Object.entries(LAYS).map(([k,[n,t]])=>`<button data-act="lay" data-v="${k}" aria-pressed="${st.layout===k}" data-f="l${k}">${layPic(k)}<span>${n}<small>${t}</small></span></button>`).join('')}</div>`
  +(st.layout==='standard'?cardOf('',chk('names','Show names',o.std.names,a('std','names'))):'')
  +(st.layout==='poster'?cardOf('Text',txt('ti','Title',p.title,'What changed here?',a('poster','title'))+txt('su','Subtitle',p.sub,'Optional',a('poster','sub'))+txt('ki','Line above',p.kicker,'Optional',a('poster','kicker'))+txt('fo','Source note',p.footnote,'Optional',a('poster','footnote')))
    +cardOf('Title style',pick('bg','Background',[['banner','Shaded edge'],['glass','White card'],['solid','Dark card'],['none','None']],p.bg,a('poster','bg'))+pick('font','Font',[['serif','Serif'],['sans','Sans']],p.font,a('poster','font'))+pick('psz','Size',SZ,p.size,a('poster','size'))+pick('ppos','Position',TB,p.pos,a('poster','pos'))+pick('pal','Align',AL,p.align,a('poster','align'))+rng('poff','From edge',4,160,2,p.off,a('poster','off'))):'')
  +(st.layout==='captions'||st.layout==='poster'?caps:'')
  +(st.layout==='clean'?'<p class="fine" style="margin:0 2px 12px">Names and map buttons are hidden. Map credits stay behind the small i button.</p>':'')
  +`<p class="fine" style="margin:0 2px 12px">Change a map’s name in the Maps tab. What you see here is what gets exported.</p><div class="tools"><button class="btn" data-act="png">${icon('image')}Export image</button><button class="btn" data-act="video">${icon('video')}Export video</button></div>`;
}
FMT.poff=FMT.off;
function applyLayout(){
  const p=st.lo.poster, e=$('#poster'), on=st.layout==='poster'&&(p.title||p.sub||p.kicker); main.dataset.lay=st.layout;
  e.hidden=!on; e.className=`pos-${p.pos} al-${p.align} sz-${p.size} f-${p.font} bg-${p.bg}`; e.style.setProperty('--off',p.off+'px'); e.style.setProperty('--acc',COLORS[1]);
  const set=(s,t)=>{const x=$(s,e);x.textContent=t;x.hidden=!t}; set('.pk',p.kicker); set('h2',p.title); set('.ps',p.sub); $('.rule',e).hidden=!p.title;
  const f=$('#foot'); f.textContent=p.footnote; f.hidden=!(st.layout==='poster'&&p.footnote); placeLabels();
}
const labels=$('#labels');
function placeLabels(){   /* one label per map, placed inside the part of the stage that map occupies */
  const lay=st.layout, cap=lay==='captions'||lay==='poster', c=st.lo.cap, W=stage.clientWidth, H=stage.clientHeight, n=L.length, m=n<2?'sbs':st.mode;
  labels.hidden=lay==='clean'||!n; labels.className=cap?'cap':''; Object.assign(labels.dataset,{style:c.style,dot:c.dot?'on':'off',size:c.size}); if(labels.hidden) return;
  if(labels.children.length!==n) labels.innerHTML=L.map((_,i)=>`<div class="lab" style="--c:${COLORS[i]};--on:${ON[i]}">${badge(i)}<i class="dot"></i><span class="t"></span></div>`).join('');
  const R=m==='sbs'?L.map(l=>[l.pane.offsetLeft,l.pane.offsetTop,l.pane.offsetLeft+l.pane.offsetWidth,l.pane.offsetTop+l.pane.offsetHeight]):m==='swipe'?swipeRects().map(([a,b,x,d])=>[a*W,b*H,x*W,d*H]):L.map(()=>[0,0,W,H]);
  const fw=m==='fade'&&fadeWeights(), stack={}; let rowY=12;
  L.forEach((l,i)=>{
    const e=labels.children[i], [x0,y0,x1,y1]=R[i], room=x1-x0-24, t=nameOf(l), s=e.style; $('.t',e).textContent=t; $('.t',e).hidden=!t; e.classList.toggle('bare',!cap&&!st.lo.std.names);
    s.maxWidth=Math.max(0,room)+'px'; s.visibility=room<(cap?60:30)?'hidden':''; s.opacity='';
    const w=e.offsetWidth, h=e.offsetHeight; let x, y;
    if(m==='lens'&&i&&st.lens[i]){
      const q=st.lens[i], key=Math.round(q.x/12)+','+Math.round(q.y/12), k=stack[key]=(stack[key]||0); stack[key]++; const mates=st.lens.filter((z,j)=>j&&z&&Math.hypot(z.x-q.x,z.y-q.y)<12), r=Math.max(q.r,...mates.map(z=>z.r));
      x=clamp(q.x-w/2,8,Math.max(8,W-w-8)); y=q.y+r+18+k*(h+6); if(y+h>H-6) y=q.y-r-14-h-k*(h+6); y=clamp(y,6,H-h-6);
    }else if(cap){
      if(fw){s.opacity=i===Math.round(st.fade*(n-1))?1:0}
      x=c.align==='center'?(x0+x1-w)/2:c.align==='right'?x1-w-16:x0+16; y=c.pos==='top'?y0+c.off:y1-c.off-h;
      const q=$('#poster'); if(lay==='poster'&&!q.hidden){const z=q.getBoundingClientRect(),o=stage.getBoundingClientRect(),l0=z.left-o.left,t0=z.top-o.top,l1=z.right-o.left,t1=z.bottom-o.top; if(x<l1+8&&x+w>l0-8&&y<t1+8&&y+h>t0-8){const up=t0-h-12,dn=t1+12; y=c.pos==='top'?(dn+h<=y1-6?dn:up):(up>=y0+6?up:dn)}}
      if($('#made').offsetWidth&&c.pos!=='top') for(const k of ['#made','#credits','#foot']){   /* in an embed, names at the bottom move above what stands there */
        const z=$(k).getBoundingClientRect(), o=stage.getBoundingClientRect(), t=z.top-o.top; if(z.width&&x<z.right-o.left+6&&x+w>z.left-o.left-6&&y+h>t-6&&t-h-8>=y0+6) y=t-h-8;
      }
    }else{
      x=m==='swipe'&&i===n-1&&n<4||m==='swipe'&&n===4&&i%2?x1-w-12:x0+12; y=y0+12;
      if(fw){y=rowY;rowY+=h+6;s.opacity=.65+.35*fw[i]}
    }
    s.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`;
  });
}
