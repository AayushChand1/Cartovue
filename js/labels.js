'use strict';
/* ---------- labels: any attribute of a layer written on the map ----------
   Text is drawn with this computer's own fonts, so labels work on every basemap and offline.
   Scripts whose letters join or reorder (Devanagari, Arabic, Thai and so on) are beyond the map engine,
   so the browser draws those labels as small pictures instead. */
const LFONT={sans:'Geist,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif',serif:'Georgia,"Noto Serif","Times New Roman",serif'};
const LSTYLE={regular:['normal',500],bold:['normal',700],italic:['italic',500],bolditalic:['italic',700]};
const LPLACE={pt:[['above','Above'],['below','Below'],['right','Right'],['left','Left'],['center','Centre']],line:[['along','Along the line'],['level','Level']]};
const SHAPED=/[\u0300-\u036f\u0590-\u109f\u1780-\u18af\u1a00-\u1cff\u200d\ua800-\uabff\ud800-\udfff\ufb1d-\ufdff\ufe00-\ufe0f\ufe70-\ufefc]/, PICMAX=4000;

/* every attribute with something to write, likely names first */
function labelNames(feats){
  const seen=new Set(); for(const f of feats) for(const k in f.properties){const v=f.properties[k];if(v!==null&&v!==undefined&&v!==''&&typeof v!=='object')seen.add(k)}
  const first=k=>/^(name|title|label)$/i.test(k)?0:/name|title|label/i.test(k)?1:2; return [...seen].sort((a,b)=>first(a)-first(b));
}
const labelField=y=>y.item&&y.item.fc&&y.sty.lf&&y.item.names.includes(y.sty.lf)?y.sty.lf:'';
/* what is set, with defaults that suit the basemap underneath */
function labelLook(l,y){
  const s=y.sty, dark=!!(BASES[l.base.key]||{}).dark, places=LPLACE[y.item.geom], at=places?(places.some(p=>p[0]===s.lp)?s.lp:places[0][0]):'center', [slant,weight]=LSTYLE[s.ly]||LSTYLE.regular;
  return {size:s.ls??13,font:LFONT[s.lt]?s.lt:'sans',slant,weight,color:s.lc||(dark?'#ffffff':'#14171a'),back:s.lh||(dark?'#14171a':'#ffffff'),width:s.lw??1.5,behind:s.lb==='box'&&at==='along'?'outline':s.lb||'outline',at,caps:!!s.lu,all:!!s.la,zoom:s.lz??0};
}
function labelInfo(y,f){   /* which letters occur, and whether the engine can set them */
  const m=y.item.letters||(y.item.letters={}); if(m[f]) return m[f];
  const chars=new Set(); let shaped=false, n=0; for(const {properties:p} of y.item.fc.features){const v=p[f];if(v===null||v===undefined||v==='')continue;n++;const t=String(v);if(!shaped&&SHAPED.test(t))shaped=true;if(chars.size<600)for(const c of t)chars.add(c)}
  return m[f]={text:[...chars].join(''),pics:shaped&&n<=PICMAX,many:n>300,ratio:n<=500?3:2};
}
/* one point per line or area: labelling the shape itself would repeat or drop the text at the edges of map tiles */
function linePoint(g){   /* halfway along the longest part */
  let best=null, most=-1; const far=(p,q)=>Math.hypot((q[0]-p[0])*Math.cos((p[1]+q[1])*Math.PI/360),q[1]-p[1]);
  for(const c of g.type==='LineString'?[g.coordinates]:g.coordinates){let d=0;for(let i=1;i<c.length;i++)d+=far(c[i-1],c[i]);if(c.length&&d>most){most=d;best=c}}
  if(!best) return null; let left=most/2; for(let i=1;i<best.length;i++){const p=best[i-1],q=best[i],d=far(p,q);if(d&&d>=left)return [p[0]+(q[0]-p[0])*left/d,p[1]+(q[1]-p[1])*left/d];left-=d} return best[0].slice(0,2);
}
/* inside the largest part */
function areaPoint(g){
  let best=null, most=-1; for(const rings of g.type==='Polygon'?[g.coordinates]:g.coordinates){const r=rings[0]||[];let a=0;for(let i=1;i<r.length;i++)a+=r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1];if(Math.abs(a)>most){most=Math.abs(a);best=rings}}
  const r=best&&best[0]; if(!r||!r.length) return null; const [ox,oy]=r[0]; let a=0,cx=0,cy=0;
  for(let i=1;i<r.length;i++){const x0=r[i-1][0]-ox,y0=r[i-1][1]-oy,x1=r[i][0]-ox,y1=r[i][1]-oy,c=x0*y1-x1*y0;a+=c;cx+=(x0+x1)*c;cy+=(y0+y1)*c}
  if(!a) return r[0].slice(0,2); const x=ox+cx/(3*a), y=oy+cy/(3*a), cuts=[];
  for(const q of best) for(let i=1;i<q.length;i++){const [x0,y0]=q[i-1],[x1,y1]=q[i];if((y0>y)!==(y1>y))cuts.push(x0+(y-y0)*(x1-x0)/(y1-y0))}
  cuts.sort((p,q)=>p-q); let at=[x,y], wide=-1; for(let i=0;i+1<cuts.length;i+=2){if(x>=cuts[i]&&x<=cuts[i+1])return [x,y];if(cuts[i+1]-cuts[i]>wide){wide=cuts[i+1]-cuts[i];at=[(cuts[i]+cuts[i+1])/2,y]}} return at;
}
const middles=y=>y.item.middles||(y.item.middles={type:'FeatureCollection',features:y.item.fc.features.map((f,i)=>({type:'Feature',id:i,properties:f.properties,geometry:{type:'Point',coordinates:(y.item.geom==='line'?linePoint:areaPoint)(f.geometry)}})).filter(f=>f.geometry.coordinates)});

/* With thousands of labels the engine prepares and compares every one, though only a few fit. So each label gets the first zoom
   at which no earlier one sits on the same spot, and the engine is only given those. A spot is smaller than the shortest label
   at the far end of that zoom, so what is held back would have been hidden anyway. */
const FEW=1000;
function fewer(y,f,size,mid){
  const step=[24,16,12].find(n=>size>=n)||8, was=y.item.few; if(was&&was.f===f&&was.step===step&&was.mid===mid) return was.data;
  const pts=[]; let short=12; (mid?middles(y):y.item.fc).features.forEach((o,i)=>{
    const v=o.properties[f], g=o.geometry; if(v===null||v===undefined||v===''||typeof v==='object') return; short=Math.min(short,String(v).length);
    for(const c of g.type==='MultiPoint'?g.coordinates:[g.coordinates]){const s=Math.sin(clamp(c[1],-85,85)*Math.PI/180);pts.push({id:mid?o.id:i,v,c,x:c[0]/360+.5,y:.5-Math.log((1+s)/(1-s))/(4*Math.PI),z:-1})}
  });
  const w=step*.45*Math.max(1,short); let left=pts.length;
  for(let z=0;z<19&&left;z++){const px=1024*2**z, taken=new Set(); for(const p of pts){const k=Math.floor(p.x*px/w)*2**26+Math.floor(p.y*px/step);if(p.z>=0)taken.add(k);else if(!taken.has(k)){taken.add(k);p.z=z;left--}}}
  pts.forEach(p=>{if(p.z<0)p.z=19}); pts.sort((a,b)=>a.z-b.z);   /* labels seen from far away also win up close, so they don't swap while zooming */
  const data={type:'FeatureCollection',features:pts.map(p=>({type:'Feature',id:p.id,properties:{[f]:p.v,'cv-z':p.z},geometry:{type:'Point',coordinates:p.c}}))};
  y.item.few={f,step,mid,data}; return data;
}
const GIVEN=new WeakMap();   /* the data each label source has now */

/* teaches the map's text drawing to use our own fonts for our own labels; the basemap's text is left alone */
function ownFonts(g){
  const m=g.style.glyphManager, T=m&&m.constructor.TinySDF; if(!T||m.cv) return; m.cv=true; const draw=m._tinySDF, knows=m._doesCharSupportLocalGlyph, family=m.localIdeographFontFamily;
  m._tinySDF=function(entry,stack,id){
    if(!stack.startsWith('cv-')) return draw.call(m,entry,stack,id); const [,font,fontWeight,fontStyle]=stack.split('-');
    entry.tinySDF=entry.tinySDF||new T({fontSize:48,buffer:6,radius:16,cutoff:.25,fontFamily:LFONT[font],fontWeight,fontStyle});
    m.localIdeographFontFamily='own'; m._doesCharSupportLocalGlyph=()=>true; try{return draw.call(m,entry,stack,id)}finally{m.localIdeographFontFamily=family;m._doesCharSupportLocalGlyph=knows}
  };
}
const fontsIn=new Map();
function fontReady(k,text,then){   /* letters are drawn once and kept, so the web font has to be there first */
  if(k.font!=='sans') return true; const id=k.weight+text, was=fontsIn.get(id); if(was===true) return true;
  const p=was||Promise.race([document.fonts.load(`${k.weight} 24px Geist`,text||'a').catch(()=>{}),new Promise(r=>setTimeout(r,2500))]).then(()=>{fontsIn.set(id,true)}); fontsIn.set(id,p); p.then(then); return false;
}
const PEN=document.createElement('canvas').getContext('2d',{willReadFrequently:true}), PICLOOK=new Map();   /* one shared canvas; what each set of pictures looks like */
/* the map's own addImage and removeImage tell every worker about every image each time, which takes seconds with thousands of labels */
function putPic(g,id,pic,ratio){
  const m=g.style.imageManager; if(!g.hasImage('cv-blank')) g.addImage('cv-blank',{width:1,height:1,data:new Uint8Array(4)});
  const Pic=g.getImage('cv-blank').data.constructor; m.addImage(id,{data:new Pic({width:pic.width,height:pic.height},pic.data),pixelRatio:ratio,sdf:false,version:0});
}
function boxPic(color){   /* a rounded box that stretches around the text */
  const c=document.createElement('canvas'); c.width=c.height=36; const g=c.getContext('2d'); g.fillStyle=color; g.beginPath(); g.roundRect?g.roundRect(0,0,36,36,8):g.rect(0,0,36,36); g.fill(); return g.getImageData(0,0,36,36);
}
function textPic(text,k,ratio){
  const g=PEN, font=`${k.slant} ${k.weight} ${k.size*ratio}px ${LFONT[k.font]}`, px=ratio, lines=[], max=k.at==='along'?Infinity:k.size*10*px; g.font=font;
  for(const part of (k.caps?text.toLocaleUpperCase():text).slice(0,300).split('\n')){let line='';for(const w of part.split(' ')){const t=line?line+' '+w:w;if(line&&g.measureText(t).width>max){lines.push(line);line=w}else line=t}lines.push(line)}
  const box=k.behind==='box', edge=k.behind==='outline'?k.width*px:0, padX=box?5*px:edge+px, padY=box?2*px:edge+px, lh=k.size*1.35*px, w=Math.min(4096,Math.ceil(Math.max(...lines.map(t=>g.measureText(t).width))+padX*2)), h=Math.min(4096,Math.ceil(lines.length*lh+padY*2));
  g.canvas.width=w; g.canvas.height=h; g.font=font; g.textAlign='center'; g.textBaseline='middle'; g.lineJoin='round';
  if(box){g.fillStyle=k.back;g.beginPath();g.roundRect?g.roundRect(0,0,w,h,4*px):g.rect(0,0,w,h);g.fill()}
  lines.forEach((t,i)=>{const y=padY+lh*(i+.5);if(edge){g.strokeStyle=k.back;g.lineWidth=edge*2;g.strokeText(t,w/2,y)}g.fillStyle=k.color;g.fillText(t,w/2,y)}); return g.getImageData(0,0,w,h);
}
function missingPic(l,id){   /* the map asks for each picture when a label first comes into view */
  const m=/^cvt:\d+:([^:]*):([\s\S]+)$/.exec(id), k=m&&PICLOOK.get(m[1]); if(k&&!l.gl.hasImage(id)) putPic(l.gl,id,textPic(m[2],k,k.ratio),k.ratio);
}

const dropPics=(g,y,keep)=>g.listImages().forEach(n=>{if(n.startsWith(`cvt:${y.id}:`)&&!(keep&&n.startsWith(keep)))g.style.imageManager.removeImage(n)});

const LATER=new WeakMap();
function label(l,y,now){
  if(!l.ready||!y.item||!L.includes(l)||!l.layers.includes(y)) return; const g=l.gl, id=y.pre+'label', f=labelField(y);
  if(!f){if(g.getLayer(id))g.removeLayer(id);l.drawn.delete(id);dropPics(g,y);return}
  const k=labelLook(l,y), info=labelInfo(y,f); if(!fontReady(k,info.text,()=>label(l,y))) return;
  if(info.pics&&info.many&&!now&&g.getLayer(id)){   /* hundreds of pictures: wait for a slider to rest before redrawing them */
    g.setLayoutProperty(id,'visibility',shown(y)?'visible':'none'); clearTimeout(LATER.get(y)); LATER.set(y,setTimeout(()=>label(l,y,true),250)); return;
  }
  const geom=y.item.geom, along=k.at==='along', mid=geom==='poly'||k.at==='level', few=!along&&!k.all&&y.item.fc.features.length>FEW, src=y.pre+(few?'few':mid?'middles':'d'), v=['var','v'], text=['let','v',['get',f],['case',['==',['typeof',v],'number'],['to-string',['/',['round',['*',['to-number',v],1e6]],1e6]],['to-string',v]]], some=x=>['case',['==',text,''],'',x];
  const gap=geom==='pt'&&k.at!=='center'?(y.sty.w??1.5)+1.5+Math.min(y.sty.sw??0,3)+3+(k.behind==='box'?3:0):0, dir={above:[0,-1],below:[0,1],left:[-1,0],right:[1,0]}[k.at]||[0,0], off=dir.map(d=>d*gap), anchor={above:'bottom',below:'top',left:'right',right:'left'}[k.at]||'center';
  const turn=along?'map':'viewport', layout={visibility:shown(y)?'visible':'none','symbol-placement':along?'line':'point','text-rotation-alignment':turn,'icon-rotation-alignment':turn,'text-allow-overlap':k.all,'text-ignore-placement':k.all,'icon-allow-overlap':k.all,'icon-ignore-placement':k.all,'text-transform':k.caps?'uppercase':'none','text-size':k.size,
    'text-font':[`cv-${k.font}-${k.weight}-${k.slant}`],'text-anchor':anchor,'icon-anchor':info.pics?anchor:'center','text-offset':off.map(o=>o/k.size),'icon-offset':info.pics?off:[0,0],'text-justify':'auto','icon-text-fit':'none','icon-text-fit-padding':[2,5,2,5],'text-field':info.pics?'':text,'icon-image':''};
  if(info.pics){
    const key=[...Object.values(k).slice(0,10),info.ratio].join('_').replace(/[:#]/g,''), start=`cvt:${y.id}:`; PICLOOK.set(key,{...k,ratio:info.ratio}); dropPics(g,y,start+key+':');
    layout['icon-image']=some(['concat',start+key+':',text]);
  }else if(k.behind==='box'){const n='cvb:'+k.back; if(!g.hasImage(n))g.addImage(n,boxPic(k.back),{pixelRatio:2,stretchX:[[12,24]],stretchY:[[12,24]]}); layout['icon-image']=some(n); layout['icon-text-fit']='both'}
  const paint={'text-color':k.color,'text-halo-color':k.back,'text-halo-width':k.behind==='outline'?k.width:0};
  if(few){const data=fewer(y,f,k.size,mid), s=g.getSource(src); if(!s)g.addSource(src,{type:'geojson',data});else if(GIVEN.get(s)!==data)s.setData(data); GIVEN.set(g.getSource(src),data)}
  else if(mid&&!g.getSource(src)) g.addSource(src,{type:'geojson',data:middles(y)});
  if(g.getLayer(id)&&g.getLayer(id).source!==src) g.removeLayer(id);
  if(!g.getLayer(id)){const above=l.layers.slice(l.layers.indexOf(y)+1).map(o=>o.pre+'label').find(n=>g.getLayer(n));g.addLayer({id,type:'symbol',source:src,minzoom:k.zoom,layout,paint,...(few?{filter:['<=',['get','cv-z'],['zoom']]}:{})},above);l.drawn.set(id,1)}
  else{for(const n in layout)g.setLayoutProperty(id,n,layout[n]);for(const n in paint)g.setPaintProperty(id,n,paint[n]);g.setLayerZoomRange(id,k.zoom,24)}
}

function labelCard(l,y){
  const names=y.item.names||[]; if(!y.item.fc||!names.length) return ''; const f=labelField(y), k=labelLook(l,y), s=y.sty, places=LPLACE[y.item.geom], behind=[['outline','Outline'],['box','Box'],['none','Nothing']].filter(b=>b[0]!=='box'||k.at!=='along');
  return cardOf('Labels',pick('lf','Show',[['','No labels'],...names.map(n=>[n,n])],f)+(!f?'':
    rng('ls','Size',8,32,1,k.size)+pick('lt','Font',[['sans','Sans'],['serif','Serif']],k.font)+pick('ly','Style',[['regular','Regular'],['bold','Bold'],['italic','Italic'],['bolditalic','Bold italic']],s.ly||'regular')+col('lc','Colour',k.color)
    +pick('lb','Behind text',behind,k.behind)+(k.behind==='none'?'':col('lh',k.behind==='box'?'Box colour':'Outline',k.back))+(k.behind==='outline'?rng('lw','Outline width',0,3,.25,k.width):'')
    +(places?pick('lp','Position',places,k.at):'')+chk('lu','Capitals',k.caps)+chk('la','Show all',k.all)+rng('lz','From zoom',0,18,1,k.zoom)
    +`<p class="fine" style="padding:2px 12px 12px">${k.all?'Every label is shown, even where they overlap.':'Labels that would overlap are hidden until you zoom in.'}</p>`));
}
Object.assign(FMT,{ls:v=>v+' px',lw:v=>v+' px',lz:v=>v?'z'+v:'All'});
