'use strict';
/* ---------- manual review: a verdict written on a feature, and getting the data out ----------
   The column manual_review only exists once something was reviewed. Verdicts are stored beside the data, never in the
   original: y.rev maps a feature's place in the list to {h,v,o}: a fingerprint of the feature, the verdict and the value it had. */
const RV='manual_review', RVCOL={right:'#2b8a3e',wrong:'#c92a2a'};
const has=v=>v!==undefined&&v!==null&&v!=='';
function fingerprint(f){   /* finds the feature again when data behind a link has changed order */
  const {[RV]:_,...p}=f.properties||{}, s=JSON.stringify([f.geometry,p]); let a=0xdeadbeef, b=0x41c6ce57; for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)} return (a>>>0).toString(36)+(b>>>0).toString(36);
}
const withValue=(f,v)=>{const {[RV]:_,...p}=f.properties||{};return {...f,properties:has(v)?{...p,[RV]:v}:p}};
function reviewedData(y,feats){   /* the layer's own copy of its data, with the column added to what it can be coloured and labelled by */
  const it=y.item, data={...it.fc,features:feats}, vals=new Set(); for(const f of feats){const v=f.properties&&f.properties[RV];if(has(v)&&vals.size<=12)vals.add(String(v))}
  it.fc=data; it.sources.d={...it.sources.d,data}; delete it.middles; delete it.letters; if(it.few&&it.few.f===RV)delete it.few; it.names=[...it.names.filter(n=>n!==RV),...(vals.size?[RV]:[])];
  const {[RV]:_,...fields}=it.fields, rank=v=>v==='right'?0:v==='wrong'?1:2; let next=4; if(vals.size&&vals.size<=12){const list=[...vals].sort((a,b)=>rank(a)-rank(b)||a.localeCompare(b));fields[RV]={num:false,vals:list,cols:list.map(v=>RVCOL[v]||PAL[next++%PAL.length])}} it.fields=fields;
}
function restoreReviews(y,saved){
  y.rev=new Map(); y.lost=[]; if(!saved||!saved.length||!y.item.fc) return; const feats=y.item.fc.features.slice(); let where=null;
  for(const r of saved){let i=r.i; if(!feats[i]||fingerprint(feats[i])!==r.h){where=where||new Map(y.item.fc.features.map((f,j)=>[fingerprint(f),j]));i=where.get(r.h)} if(i===undefined||y.rev.has(i)){y.lost.push(r);continue} y.rev.set(i,{h:r.h,v:r.v,o:feats[i].properties[RV]});feats[i]=withValue(feats[i],r.v)}
  reviewedData(y,feats); if(y.lost.length) toast(`${y.title}: ${y.lost.length} review${y.lost.length===1?'':'s'} no longer match the data, because it has changed.`,{err:true});
}
const reviewSpec=y=>y.rev instanceof Map?[...[...y.rev].map(([i,r])=>({i,h:r.h,v:r.v})),...y.lost]:y.rev||[];
const PUSH=new WeakMap();
function pushData(l,y,ms=250){   /* the map gets the new values a moment later, once for several quick changes */
  clearTimeout(PUSH.get(y)); PUSH.set(y,setTimeout(()=>{const at=L.find(l=>l.layers.includes(y)); if(at&&at.ready){for(const k of ['d','middles']){const s=at.gl.getSource(y.pre+k);if(s)s.setData(k==='d'?y.item.fc:middles(y))} restyle(at,y)} renderPanel()},ms)); saveSoon();
}
function review(l,y,i,v){
  const f=y.item.fc.features[i]; if(!f) return; v=String(v).trim().slice(0,500); const was=y.rev.get(i), o=was?was.o:f.properties[RV]; if(v===String(o??'')) y.rev.delete(i); else y.rev.set(i,{h:was?was.h:fingerprint(f),v,o});
  const feats=y.item.fc.features.slice(); feats[i]=withValue(f,y.rev.has(i)?v:o); reviewedData(y,feats); pushData(l,y);
}
const valueAt=(y,i)=>{const f=y.item.fc.features[i];return String((f&&f.properties[RV])??'')};

/* the controls in the card of a clicked feature. Tucked away behind a button until this layer has a review */
const canReview=(y,f)=>!embed&&y&&y.item.fc&&Number.isInteger(f.id);
function reviewHtml(y,i,open=y.item.names.includes(RV)){
  const v=valueAt(y,i); if(!open) return `<div class="rv" data-y="${y.id}" data-i="${i}"><button class="btn sm" data-act="rvopen">${icon('edit')}Add review</button></div>`;
  return `<div class="rv" data-y="${y.id}" data-i="${i}"><small>${RV}</small><div class="rvb">${[['right','check','Right'],['wrong','x','Wrong']].map(([k,ic,t])=>`<button class="btn sm" data-act="rvset" data-v="${k}" aria-pressed="${v===k}">${icon(ic)}${t}</button>`).join('')}</div><input class="in" data-rv placeholder="Or write your own" aria-label="Review in your own words" maxlength="500" value="${esc(v==='right'||v==='wrong'?'':v)}"></div>`;
}
const rvAt=b=>{const e=b.closest('.rv'),[l,y]=findY(e.dataset.y);return {e,l,y,i:+e.dataset.i}};
$('#point').addEventListener('input',e=>{if(!('rv' in e.target.dataset))return;const {e:box,l,y,i}=rvAt(e.target);if(!y)return;review(l,y,i,e.target.value);press($$('[data-act=rvset]',box),()=>false)});
$('#point').addEventListener('keydown',e=>{if(e.key==='Enter'&&'rv' in e.target.dataset)hidePoint()});

function reviewCard(l,y){   /* on the layer's page, once there is something in the column */
  if(!y.item.fc||!y.item.names.includes(RV)) return ''; const n=new Map(); let all=0; for(const f of y.item.fc.features){const v=f.properties[RV];if(has(v)){all++;const k=String(v);n.set(k,(n.get(k)||0)+1)}}
  const cols=(y.item.fields[RV]||{}), rows=(cols.vals||[]).map((v,i)=>`<li><i style="background:${cols.cols[i]}"></i><span>${esc(v)}</span><b>${num(n.get(v)||0)}</b></li>`).join('');
  return cardOf('Review',`<div class="key rvk"><p>${num(all)} of ${num(y.item.fc.features.length)} reviewed</p>${rows?`<ul>${rows}</ul>`:''}</div><div class="tools" style="margin:0;padding:0 12px 12px">${y.sty.by!==RV&&cols.vals?`<button class="btn sm" data-act="rvcolor" data-y="${y.id}">Colour by review</button>`:''}<button class="btn sm" data-act="geojson" data-y="${y.id}">${icon('save')}Download data</button>${y.rev.size?`<button class="btn sm quiet danger" data-act="rvclear" data-y="${y.id}">Clear reviews</button>`:''}</div>`);
}

/* downloads carry the column too */
const isLat=k=>/^(lat|latitude)$/i.test(k), isLon=k=>/^(lon|lng|long|longitude)$/i.test(k);
const csvOk=y=>!!y.item.fc&&y.item.geom==='pt'&&y.item.fc.features.every(f=>f.geometry.type==='Point');
const safeName=t=>t.replace(/[^\p{L}\p{M}\p{N} _-]+/gu,'').trim().replace(/\s+/g,'-').slice(0,60)||'layer';
function toCsv(fc){
  const cols=new Set(); fc.features.forEach(f=>{for(const k in f.properties)cols.add(k)}); const keys=[...cols], own=keys.some(isLat)&&keys.some(isLon), cell=v=>{v=v===null||v===undefined?'':typeof v==='object'?JSON.stringify(v):String(v);return /[",\r\n]|^\s|\s$/.test(v)?`"${v.replace(/"/g,'""')}"`:v};
  return '\ufeff'+[[...keys,...(own?[]:['longitude','latitude'])],...fc.features.map(f=>[...keys.map(k=>f.properties[k]),...(own?[]:f.geometry.coordinates.slice(0,2))])].map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n';
}
Object.assign(LAYACT,{
  rvopen:b=>{const {e,y,i}=rvAt(b);if(!y)return;const c=e.parentNode;e.outerHTML=reviewHtml(y,i,true);$(`.rv[data-y="${y.id}"][data-i="${i}"] button`,c).focus()},
  rvset:b=>{const {e,l,y,i}=rvAt(b);if(!y)return;const v=b.dataset.v,c=e.parentNode;review(l,y,i,valueAt(y,i)===v?'':v);e.outerHTML=reviewHtml(y,i,true);$(`.rv[data-y="${y.id}"][data-i="${i}"] [data-v=${v}]`,c).focus()},
  rvcolor:b=>{const [l,y]=findY(b.dataset.y);y.sty.by=RV;restyle(l,y);renderPanel();saveSoon()},
  rvclear:b=>{const [l,y]=findY(b.dataset.y),was=y.rev,all=y.item.fc.features;const feats=all.slice();was.forEach((r,i)=>feats[i]=withValue(feats[i],r.o));y.rev=new Map();reviewedData(y,feats);hidePoint();pushData(l,y,0);toast('Reviews cleared',{action:'Undo',run:()=>{if(y.rev.size)return toast('There are new reviews, so the old ones can’t be brought back.',{err:true});y.rev=was;reviewedData(y,all);pushData(l,y,0)}})},
  geojson:b=>{const [,y]=findY(b.dataset.y);download(new Blob([JSON.stringify(y.item.fc)],{type:'application/geo+json'}),safeName(y.title)+'.geojson')},
  csv:b=>{const [,y]=findY(b.dataset.y);download(new Blob([toCsv(y.item.fc)],{type:'text/csv'}),safeName(y.title)+'.csv')}
});
