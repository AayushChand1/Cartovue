'use strict';
/* ---------- tile borders ----------
   The map engine picks the source itself: the vector source with the most detailed tiles.
   It reads its "show borders" setting right before picking, so that is where another choice can be handed to it. */
const edgeOf=l=>l.edge&&l.gl.style&&l.gl.style.sourceCaches[l.edge]?l.edge:'';
function watchEdges(l){
  const hook=()=>{
    const p=l.gl.painter, draw=p.render;
    p.render=function(style,o){
      const id=edgeOf(l); if(!o.showTileBoundaries||!id) return draw.call(this,style,o);
      const only=Object.create(style,{_layers:{value:{one:{source:id,isHidden:()=>false}}}});
      try{return draw.call(this,style,{...o,get showTileBoundaries(){p.style=only;return true}})}finally{p.style=style}
    };
  };
  hook(); l.gl.on('webglcontextrestored',hook);   /* the engine starts over with a new painter */
  l.gl.on('idle',()=>edgeNames(l));
}
/* every source used on this map, and the one the engine would choose */
function edgeList(l){
  const s=l.gl.style, z=l.gl.getZoom(), seen=new Map(); if(!l.ready||!s) return {list:[],auto:null};
  for(const id of s._order){const y=s._layers[id], c=y.source&&s.sourceCaches[y.source]; if(!c) continue; const o=seen.get(y.source)||{id:y.source,src:c.getSource(),on:false}; o.on=o.on||!y.isHidden(z); seen.set(y.source,o)}
  const list=[...seen.values()], on=Object.values(s._layers).filter(y=>seen.has(y.source)&&!y.isHidden(z)).map(y=>seen.get(y.source)), vec=on.filter(o=>o.src.type==='vector');   /* in the engine's own order, so ties end the same way */
  const auto=(vec.length?vec:on).reduce((a,o)=>!a||a.src.maxzoom<o.src.maxzoom?o:a,null);
  return {list,auto};
}
const edgeName=(l,o)=>{const y=l.layers.find(y=>o.id.startsWith(y.pre)); return y?y.title+(/:(few|middles)$/.test(o.id)?', labels':''):o.id};
function edgeOptions(l){
  const {list,auto}=edgeList(l), now=edgeOf(l), note=o=>!o.on?', hidden here':/^(vector|geojson)$/.test(o.src.type)?'':', image, no size';
  return `<option value="">${auto?esc(edgeName(l,auto))+' (auto)':'Automatic'}</option>`+list.map(o=>`<option value="${esc(o.id)}"${o.id===now?' selected':''}>${esc(edgeName(l,o)+note(o))}</option>`).join('');
}
const edgeRow=l=>st.tiles?`<label class="f edge"><span>Tile borders</span><select class="sel" data-edge="${l.id}" data-f="e${l.id}" title="Whose tiles and sizes to show">${edgeOptions(l)}</select></label>`:'';
function edgeNames(l){   /* what is visible changes with the zoom */
  const s=st.tiles&&$(`[data-edge="${l.id}"]`,body); if(!s) return; const h=edgeOptions(l); if(s.dataset.was===h) return; s.dataset.was=h; s.innerHTML=h;
}
body.addEventListener('change',e=>{const l=e.target.dataset.edge&&L.find(l=>l.id==e.target.dataset.edge); if(!l) return; l.edge=e.target.value; l.gl.triggerRepaint()});
