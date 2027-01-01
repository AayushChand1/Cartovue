'use strict';
/* ---------- start ---------- */
async function boot(){
  setPanel(innerWidth>820&&LS.get('panel')!==false);
  if(!window.maplibregl){$('#nogl').hidden=false;$('#zoom').hidden=$('#credits').hidden=true;return}
  const hash=location.hash.slice(1), clean=hash.replace(/&embed=1/,''); embed=/(^|&)embed=1/.test(hash); document.documentElement.classList.toggle('embed',embed);
  let saved=null, p=null, from=''; if(!embed) try{saved=await DB.get(tabKey)||await DB.get('last')}catch{}
  if(clean&&(!saved||saved.hash!==clean)){try{p=readHash(clean);from=p?'link':''}catch{toast('That link is damaged, so it can’t be opened.',{err:true})}}
  if(!p&&saved) try{p=await wake(saved.project)}catch(e){console.warn(e)}
  if(!p){const o=LS.get('prefs');if(o&&o.sources&&o.sources.length)p={v:2,mode:o.mode,view:o.view?{center:[o.view.lng,o.view.lat],zoom:o.view.z,bearing:0,pitch:0}:undefined,layout:LS.get('layout'),maps:o.sources.map(u=>legacyMap(u,o.base))}}
  if(from==='link'){
    sharedAs=shape(p); const mine=saved&&!saved.shared&&saved.project.maps.some(m=>m.layers.length||m.base.ref);
    try{if(mine)await DB.set('prev',saved); if(await DB.get('prev'))toast('Opened a shared comparison.',{action:'Go back to mine',keep:true,run:async()=>{const q=await DB.get('prev');if(q){sharedAs='';applyProject(await wake(q.project))}}})}catch{}
  }else if(saved&&saved.shared&&p) sharedAs=shape(p);
  try{applyProject(p||starter())}catch(e){console.warn(e);applyProject(starter());toast('That comparison is damaged, so it can’t be opened.',{err:true})} booted=true; saveSoon();
  if('serviceWorker' in navigator&&/^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(()=>{});
}
/* in an embed: opens what the visitor is looking at right now in the full tool */
['pointerdown','focus','click'].forEach(n=>$('#made').addEventListener(n,e=>{if(booted)e.currentTarget.href=pageUrl()}));
main.addEventListener('click',e=>{if(e.target===main)setPanel(false)});
setTimeout(()=>document.body.classList.add('ready'),400);
addEventListener('hashchange',()=>{if(location.hash.slice(1).replace(/&embed=1/,'')!==lastHash)location.reload()});
boot();
