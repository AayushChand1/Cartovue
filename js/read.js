'use strict';
/* ---------- reading files and links ---------- */
const CDN={gj:'https://unpkg.com/@tmcw/togeojson@5.8.1/dist/togeojson.umd.js',topo:'https://unpkg.com/topojson-client@3.1.0/dist/topojson-client.min.js',osm:'https://unpkg.com/osmtogeojson@3.0.0-beta.5/osmtogeojson.js',shp:'https://unpkg.com/shpjs@4.0.4/dist/shp.min.js',sql:'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/',tiff:'https://unpkg.com/geotiff@2.1.3/dist-browser/geotiff.js',pm:'https://unpkg.com/pmtiles@3.2.0/dist/pmtiles.js',proj:'https://unpkg.com/proj4@2.9.2/dist/proj4.js'};
const ACCEPT='.json,.geojson,.topojson,.kml,.kmz,.gpx,.osm,.csv,.tsv,.zip,.shp,.dbf,.prj,.cpg,.shx,.gpkg,.tif,.tiff,.pmtiles';
const FILE_EXT=new Set(['zip','shp','gpkg','tif','tiff','kml','kmz','gpx','osm','csv','tsv']);
const _libs={}, lib=u=>_libs[u]||(_libs[u]=new Promise((ok,no)=>{const e=document.createElement('script');e.src=u;e.onload=ok;e.onerror=()=>{delete _libs[u];e.remove();no(Error('Couldn’t load the converter for this format. It needs an internet connection the first time.'))};document.head.append(e)}));
const extOf=n=>((n||'').split(/[?#]/)[0].match(/\.([a-z0-9]+)$/i)||[])[1]?.toLowerCase();
const stem=n=>(n||'').replace(/\.[a-z0-9]+$/i,'');
const fileOf=u=>{try{return decodeURIComponent(new URL(u).pathname.split('/').filter(Boolean).pop()||'')}catch{return ''}};
const labelOf=s=>{try{const u=new URL(s),f=fileOf(s);if(s.includes('{'))return new URL(s.replace(/\{s\}\./,'')).hostname;if(/^style\.json$/i.test(f)||!f)return u.hostname.replace(/^www\./,'')+u.pathname.replace(/\/style\.json$/i,'').replace(/\/$/,'');return stem(f)}catch{return String(s).slice(0,28)}};

const GEOM={Point:'pt',MultiPoint:'pt',LineString:'line',MultiLineString:'line',Polygon:'poly',MultiPolygon:'poly'}, GNAME={pt:'Points',line:'Lines',poly:'Areas'}, GORD={poly:0,line:1,pt:2};
const hue=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))%360;return `hsl(${h}, 65%, 45%)`};

/* the drawing layers for a kind of data; their colours and widths come from the layer's own look */
function vecLayers(geom,sl){
  const o=sl?{'source-layer':sl}:{}, n=sl||'data', only=(...t)=>sl?{filter:['match',['geometry-type'],t,true,false]}:{}, tint=sl?hue(sl):null, out=[];
  if(geom==='poly'||sl) out.push({id:'x:'+n+'-fill',type:'fill',source:'d',...o,...only('Polygon','MultiPolygon'),tint});
  if(geom!=='pt'||sl) out.push({id:'x:'+n+'-line',type:'line',source:'d',...o,...only('Polygon','MultiPolygon','LineString','MultiLineString'),tint});
  if(geom==='pt'||sl) out.push({id:'x:'+n+'-pt',type:'circle',source:'d',...o,...only('Point','MultiPoint'),tint});
  return out;
}
function geoBounds(g){
  let w=Infinity,s=Infinity,e=-Infinity,n=-Infinity;
  const walk=c=>{if(typeof c[0]==='number'){if(c[0]<w)w=c[0];if(c[0]>e)e=c[0];if(c[1]<s)s=c[1];if(c[1]>n)n=c[1]}else for(const x of c)walk(x)};
  const visit=o=>{if(!o)return;if(o.type==='FeatureCollection')o.features.forEach(visit);else if(o.type==='Feature')visit(o.geometry);else if(o.type==='GeometryCollection')o.geometries.forEach(visit);else if(o.coordinates)walk(o.coordinates)};
  visit(g); return isFinite(w)&&isFinite(s)?[w,s,e,n]:null;
}
function fieldInfo(feats){   /* which attributes could drive a colour: numbers get a ramp, a few distinct values get a palette */
  const F={};
  for(const f of feats){const p=f.properties||{};for(const k in p){const v=p[k];if(v===null||v===undefined||v===''||typeof v==='object')continue;
    const o=F[k]||(F[k]={num:true,min:Infinity,max:-Infinity,vals:new Set()}), x=typeof v==='number'?v:(typeof v==='string'&&v.trim()!==''?+v:NaN);
    if(isFinite(x)){if(x<o.min)o.min=x;if(x>o.max)o.max=x}else o.num=false; if(o.vals.size<=12)o.vals.add(String(v))}}
  const out={}; for(const k in F){const o=F[k]; if(o.num&&o.max>o.min) out[k]={num:true,min:o.min,max:o.max}; else if(o.vals.size>1&&o.vals.size<=12) out[k]={num:false,vals:[...o.vals].sort()}}
  return out;
}

/* coordinate systems */
const CRS={6933:'+proj=cea +lon_0=0 +lat_ts=30 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs',
  6931:'+proj=laea +lat_0=90 +lon_0=0 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs',6932:'+proj=laea +lat_0=-90 +lon_0=0 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs',
  3031:'+proj=stere +lat_0=-90 +lat_ts=-71 +lon_0=0 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs',3413:'+proj=stere +lat_0=90 +lat_ts=70 +lon_0=-45 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs',
  3035:'+proj=laea +lat_0=52 +lon_0=10 +x_0=4321000 +y_0=3210000 +ellps=GRS80 +units=m +no_defs',5070:'+proj=aea +lat_0=23 +lon_0=-96 +lat_1=29.5 +lat_2=45.5 +x_0=0 +y_0=0 +datum=NAD83 +units=m +no_defs',
  2154:'+proj=lcc +lat_0=46.5 +lon_0=3 +lat_1=49 +lat_2=44 +x_0=700000 +y_0=6600000 +ellps=GRS80 +units=m +no_defs',4087:'+proj=eqc +lat_ts=0 +lat_0=0 +lon_0=0 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs',
  3857:'+proj=merc +a=6378137 +b=6378137 +lat_ts=0 +lon_0=0 +x_0=0 +y_0=0 +k=1 +units=m +nadgrids=@null +no_defs'};
const DEG=[0,-1,4326,4269,4258,4979], MERC=[3857,900913,3785,102100,102113];
const builtinCrs=c=>MERC.includes(c)?CRS[3857]:DEG.includes(c)?'+proj=longlat +datum=WGS84 +no_defs':c>=32601&&c<=32660?`+proj=utm +zone=${c-32600} +datum=WGS84 +units=m +no_defs`:c>=32701&&c<=32760?`+proj=utm +zone=${c-32700} +south +datum=WGS84 +units=m +no_defs`:CRS[c];
async function onlineCrs(c){
  for(const u of [`https://epsg.io/${c}.proj4`,`https://spatialreference.org/ref/epsg/${c}/proj4.txt`]) try{const r=await fetch(u);if(r.ok){const t=(await r.text()).trim();if(t.startsWith('+'))return t}}catch{}
  return null;
}
async function crsDef(c){
  const d=builtinCrs(c)||await onlineCrs(c); if(d) return d;
  throw Error(`Couldn’t look up coordinate system EPSG:${c}. Check your connection, or convert the file to EPSG:4326 and try again.`);
}
async function askCrs(why,guess,o){
  const a=await ask({title:'Which coordinate system is this file in?',text:why,ok:'Use it',fields:[{k:'crs',label:'EPSG code, or a proj4 definition',value:guess,help:'For example 3857 for Web Mercator, or 32633 for UTM zone 33 north. The file’s source usually states it.'}]});
  if(!a||!a.crs) throw Cancelled();
  o.crs=a.crs; return readCrs(a.crs);
}
async function readCrs(t){
  if(String(t).startsWith('+')) return {code:0,def:t};
  const code=parseInt(String(t).replace(/^epsg:*/i,''),10); if(!code) throw Error(`“${t}” isn’t an EPSG code or a proj4 definition.`);
  return {code,def:await crsDef(code)};
}
async function toDegrees(fc,o){   /* projected coordinates become longitude and latitude; ask when the file doesn't say what they are */
  const b=geoBounds(fc); if(!b) return fc;
  if(b[0]>=-360.01&&b[2]<=360.01&&b[1]>=-90.01&&b[3]<=90.01) return fc;
  const named=String(fc.crs&&fc.crs.properties&&fc.crs.properties.name||'').match(/EPSG:+(?:[\d.]*:)?(\d+)$/i);
  const c=o.crs?await readCrs(o.crs):named?await readCrs(named[1]):await askCrs(`Its coordinates (x ${Math.round(b[0])} to ${Math.round(b[2])}, y ${Math.round(b[1])} to ${Math.round(b[3])}) are not degrees, and the file doesn’t say what they are.`,'3857',o);
  await lib(CDN.proj); const t=proj4(c.def,'EPSG:4326');
  const conv=a=>typeof a[0]==='number'?t.forward([a[0],a[1]]):a.map(conv), geo=g=>!g?g:g.type==='GeometryCollection'?{...g,geometries:g.geometries.map(geo)}:{...g,coordinates:conv(g.coordinates)};
  const out={type:'FeatureCollection',features:(fc.features||[fc]).map(f=>f.type==='Feature'?{...f,geometry:geo(f.geometry)}:{type:'Feature',properties:{},geometry:geo(f)})}, n=geoBounds(out);
  if(!n||n[1]<-90.01||n[3]>90.01||n[0]<-360||n[2]>360){delete o.crs;throw Error('That coordinate system doesn’t fit this file. Try adding it again with another one.')}
  return out;
}

/* vector data: one layer per table and per kind of geometry */
function vecItems(fc,name){
  const feats=fc.type==='FeatureCollection'?fc.features:fc.type==='Feature'?[fc]:[{type:'Feature',properties:{},geometry:fc}], groups=new Map();
  for(const f of feats){
    if(!f||!f.geometry) continue; let table=''; let props=f.properties||{};
    if('__table' in props){const {__table,...rest}=props;table=__table||'';props=rest}
    const parts=f.geometry.type==='GeometryCollection'?f.geometry.geometries:[f.geometry];
    for(const g of parts){const geom=GEOM[g&&g.type]; if(!geom||!g.coordinates||!g.coordinates.length) continue; const k=table+'|'+geom;
      if(!groups.has(k)) groups.set(k,{geom,table,feats:[]}); groups.get(k).feats.push({type:'Feature',properties:props,geometry:g})}
  }
  if(!groups.size) throw Error('No features with a location were found in this file.');
  const tables=new Set([...groups.values()].map(g=>g.table));
  return [...groups.entries()].sort(([,a],[,b])=>a.table.localeCompare(b.table)||GORD[a.geom]-GORD[b.geom]).map(([part,g])=>{
    const data={type:'FeatureCollection',features:g.feats}, n=g.feats.length;
    return {part,kind:GNAME[g.geom],geom:g.geom,title:tables.size>1&&g.table?g.table:name,note:`${num(n)} feature${n===1?'':'s'}`,bounds:geoBounds(data),fields:fieldInfo(g.feats),names:labelNames(g.feats),fc:data,sources:{d:{type:'geojson',generateId:true,data}},layers:vecLayers(g.geom)};
  });
}
/* files from the wild hold empty features, text where numbers belong and missing lists. Whatever can't be placed is left out */
const DEPTH={Point:0,MultiPoint:1,LineString:1,MultiLineString:2,Polygon:2,MultiPolygon:3};
const okCoords=(c,d)=>Array.isArray(c)&&(d?c.every(x=>okCoords(x,d-1)):Number.isFinite(c[0])&&Number.isFinite(c[1]));
const okGeom=g=>!!g&&(g.type==='GeometryCollection'?Array.isArray(g.geometries)&&g.geometries.some(okGeom):Object.hasOwn(DEPTH,g.type)&&okCoords(g.coordinates,DEPTH[g.type]));
function usable(fc){
  if(fc.type==='Feature') return {...fc,geometry:okGeom(fc.geometry)?fc.geometry:null};
  if(fc.type!=='FeatureCollection') return fc;
  return {...fc,features:(Array.isArray(fc.features)?fc.features:[]).filter(f=>f&&okGeom(f.geometry)).map(f=>f.geometry.type==='GeometryCollection'?{...f,geometry:{...f.geometry,geometries:f.geometry.geometries.filter(okGeom)}}:f)};
}
const vector=async(fc,name,o)=>({items:vecItems(await toDegrees(usable(fc),o),name)});
const topo=async(j,name,o)=>{await lib(CDN.topo);const ks=Object.keys(j.objects||{});
  return vector({type:'FeatureCollection',features:ks.flatMap(k=>{const r=topojson.feature(j,j.objects[k]);return (r.type==='FeatureCollection'?r.features:[r]).map(f=>({...f,properties:{...f.properties,__table:ks.length>1?k:''}}))})},name,o)};

function parseCsv(t){
  const first=t.split(/\r?\n/,1)[0], d=['\t',';',',','|'].map(c=>[c,first.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const rows=[]; let r=[],f='',q=false;
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"'&&f==='') q=true; else if(c===d){r.push(f);f=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;r.push(f);f='';rows.push(r);r=[]} else f+=c}
  if(f||r.length){r.push(f);rows.push(r)}
  return rows.filter(x=>x.some(v=>v!==''));
}
async function csvToGeo(text,o){
  const rows=parseCsv(text.replace(/^\uFEFF/,'')); if(rows.length<2) throw Error('This table has no rows.');
  const head=rows[0].map(x=>x.trim()), low=head.map(x=>x.toLowerCase().replace(/[^a-z]/g,'')), find=(...n)=>{for(const x of n){const i=low.indexOf(x);if(i>=0)return i}return -1};
  let iy=o.cols?head.indexOf(o.cols[1]):find('latitude','lat','latdd','decimallatitude','pointy','ycoord','northing','y'), ix=o.cols?head.indexOf(o.cols[0]):find('longitude','lon','lng','long','londd','decimallongitude','pointx','xcoord','easting','x');
  if(iy<0||ix<0){
    const a=await ask({title:'Which columns hold the position?',text:'The latitude and longitude columns couldn’t be recognised from their names.',ok:'Use these',fields:[{k:'y',label:'Latitude (or northing, y)',type:'select',options:head.map((h,i)=>[i,h||`Column ${i+1}`]),value:Math.max(iy,0)},{k:'x',label:'Longitude (or easting, x)',type:'select',options:head.map((h,i)=>[i,h||`Column ${i+1}`]),value:ix<0?Math.min(1,head.length-1):ix}]});
    if(!a) throw Cancelled(); iy=+a.y; ix=+a.x; o.cols=[head[ix],head[iy]];
  }
  const val=s=>{s=String(s??'').trim();return s===''?NaN:Number(/^-?\d+,\d+$/.test(s)?s.replace(',','.'):s)}, features=[];
  rows.slice(1).forEach(r=>{const x=val(r[ix]),y=val(r[iy]);if(!isFinite(x)||!isFinite(y))return;const properties={};head.forEach((h,i)=>properties[h||`Column ${i+1}`]=r[i]??'');features.push({type:'Feature',properties,geometry:{type:'Point',coordinates:[x,y]}})});
  if(!features.length) throw Error('No row in this table has a usable position.');
  return {type:'FeatureCollection',features};
}
function wkb(dv,pos){
  const le=dv.getUint8(pos.o++)===1, raw=dv.getUint32(pos.o,le); pos.o+=4;
  let t=raw&0x1FFFFFFF, z=!!(raw&0x80000000), m=!!(raw&0x40000000); const iso=Math.floor(t/1000); if(iso===1||iso===3)z=true; if(iso===2||iso===3)m=true; t%=1000;
  const pt=()=>{const c=[dv.getFloat64(pos.o,le),dv.getFloat64(pos.o+8,le)];pos.o+=16+(z?8:0)+(m?8:0);return c};
  const cnt=()=>{const n=dv.getUint32(pos.o,le);pos.o+=4;return n}, line=()=>Array.from({length:cnt()},pt), poly=()=>Array.from({length:cnt()},line), parts=()=>Array.from({length:cnt()},()=>wkb(dv,pos)).filter(Boolean);
  if(t===1){const c=pt();return isFinite(c[0])?{type:'Point',coordinates:c}:null}
  if(t===2) return {type:'LineString',coordinates:line()};
  if(t===3) return {type:'Polygon',coordinates:poly()};
  if(t===4) return {type:'MultiPoint',coordinates:parts().map(g=>g.coordinates)};
  if(t===5) return {type:'MultiLineString',coordinates:parts().map(g=>g.coordinates)};
  if(t===6) return {type:'MultiPolygon',coordinates:parts().map(g=>g.coordinates)};
  if(t===7) return {type:'GeometryCollection',geometries:parts()};
  return null;
}
async function gpkg(buf,name,o){
  await lib(CDN.sql+'sql-wasm.js'); const SQL=await initSqlJs({locateFile:f=>CDN.sql+f}), db=new SQL.Database(new Uint8Array(buf));
  let gc=[]; try{gc=db.exec('SELECT table_name,column_name,srs_id FROM gpkg_geometry_columns')}catch{}
  if(!gc.length) throw Error('This GeoPackage has no vector layers.');
  const all=[];
  for(const [tbl,col,srs] of gc[0].values){
    const features=[], q=db.prepare(`SELECT * FROM "${String(tbl).replace(/"/g,'""')}"`);
    while(q.step()){
      const row=q.getAsObject(), g=row[col]; delete row[col]; if(!(g instanceof Uint8Array)||g[0]!==0x47) continue;
      for(const k in row) if(row[k] instanceof Uint8Array) delete row[k];
      const fl=g[3]; if(fl&0x10) continue;
      const geometry=wkb(new DataView(g.buffer,g.byteOffset,g.byteLength),{o:8+([0,32,48,48,64][(fl>>1)&7]||0)}); if(geometry) features.push({type:'Feature',properties:{...row,__table:gc[0].values.length>1?String(tbl):''},geometry});
    } q.free();
    if(features.length) all.push(...(await toDegrees({type:'FeatureCollection',features,crs:srs>0?{properties:{name:'EPSG:'+srs}}:null},o)).features);
  }
  db.close(); return {items:vecItems({type:'FeatureCollection',features:all},name)};
}
async function unzipFirst(buf,ext){   /* a KMZ is a zip with a .kml inside; browsers can inflate it themselves */
  const dv=new DataView(buf), u8=new Uint8Array(buf); let e=buf.byteLength-22; while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;
  if(e<0) throw Error('This file is damaged or isn’t a zip archive.');
  let p=dv.getUint32(e+16,true); const n=dv.getUint16(e+10,true), found=[];
  for(let i=0;i<n;i++){
    const nl=dv.getUint16(p+28,true), nm=new TextDecoder().decode(u8.subarray(p+46,p+46+nl));
    if(extOf(nm)===ext) found.push({nm,method:dv.getUint16(p+10,true),size:dv.getUint32(p+20,true),at:dv.getUint32(p+42,true)});
    p+=46+nl+dv.getUint16(p+30,true)+dv.getUint16(p+32,true);
  }
  const f=found.find(x=>x.nm==='doc.kml')||found[0]; if(!f) throw Error(`No .${ext} file was found inside this archive.`);
  const s=f.at+30+dv.getUint16(f.at+26,true)+dv.getUint16(f.at+28,true), body=u8.slice(s,s+f.size);
  return f.method===0?body.buffer:new Response(new Blob([body]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
}
async function xmlToGeo(text,ext,name,o){
  await lib(CDN.gj); const d=new DOMParser().parseFromString(text,'text/xml');
  if(d.querySelector('parsererror')) throw Error(`This ${ext.toUpperCase()} file is damaged and can’t be read.`);
  return vector(toGeoJSON[ext](d),name,o);
}

/* an extract cuts through big areas such as lakes. Filling half an outline would draw a false shape, so an open one stays a line */
function cutAreas(g){
  if(!g||!/Polygon$/.test(g.type)) return g; const shut=r=>r.length>3&&r[0][0]===r[r.length-1][0]&&r[0][1]===r[r.length-1][1], polys=g.type==='Polygon'?[g.coordinates]:g.coordinates, lines=polys.flat().filter(r=>!shut(r)&&r.length>1); if(polys.flat().every(shut)) return g;
  const whole=polys.filter(p=>shut(p[0])).map(p=>p.filter(shut)), rest=polys.filter(p=>!shut(p[0])).flatMap(p=>p.slice(1).filter(shut));   /* closed holes of an open area are kept as lines too */
  return {type:'GeometryCollection',geometries:[...(whole.length?[{type:'MultiPolygon',coordinates:whole}]:[]),{type:'MultiLineString',coordinates:[...lines,...rest]}]};
}
/* OpenStreetMap XML. Tags become attributes; who edited what and when is left out, and so are deleted objects */
async function osm(text,name,o){
  await lib(CDN.osm); const d=new DOMParser().parseFromString(text,'text/xml');
  if(d.querySelector('parsererror')||d.documentElement.localName!=='osm') throw Error('This OpenStreetMap file is damaged and can’t be read.');
  d.querySelectorAll('[action=delete],[visible=false]').forEach(e=>e.remove());
  d.querySelectorAll('node,way,relation').forEach(e=>['user','uid','timestamp','version','changeset'].forEach(a=>e.removeAttribute(a)));
  const fc=osmtogeojson(d); fc.features.forEach(f=>{f.geometry=cutAreas(f.geometry)}); return vector(fc,name,o);
}

/* GeoTIFF: decoded once, then recoloured as often as needed */
const RAMPS={gray:[[0,0,0],[255,255,255]],viridis:[[68,1,84],[59,82,139],[33,145,140],[94,201,98],[253,231,37]],magma:[[0,0,4],[81,18,124],[183,55,121],[252,137,97],[252,253,191]],plasma:[[13,8,135],[126,3,168],[204,71,120],[248,149,64],[240,249,33]],terrain:[[51,102,153],[0,153,102],[153,204,102],[204,170,102],[255,255,255]],blues:[[247,251,255],[198,219,239],[107,174,214],[33,113,181],[8,48,107]],rdbu:[[33,102,172],[146,197,222],[247,247,247],[244,165,130],[178,24,43]]};
const RAMPNAMES={viridis:'Viridis',magma:'Magma',plasma:'Plasma',terrain:'Terrain',blues:'Blues',rdbu:'Blue to red',gray:'Greyscale'};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)), rgb=a=>`rgb(${a.map(Math.round).join(',')})`;
const rampOf=s=>{const r=s.ramp==='custom'?[hex(s.c0||'#1b2a41'),hex(s.c1||'#e07a10'),hex(s.c2||'#ffe9a8')]:(RAMPS[s.ramp]||RAMPS.gray);return s.inv?[...r].reverse():r};
const rampAt=(a,t)=>{const x=t*(a.length-1),i=Math.min(a.length-2,Math.floor(x)),f=x-i;return a[i].map((v,k)=>v+(a[i+1][k]-v)*f)};
const rampCss=a=>`linear-gradient(90deg,${a.map(rgb).join(',')})`;
async function tiff(buf,name,o){
  await lib(CDN.tiff); await lib(CDN.proj);
  let img; try{img=await (await GeoTIFF.fromArrayBuffer(buf)).getImage()}catch{throw Error('This TIFF can’t be read. It may be damaged or use an unsupported compression.')}
  const k=img.getGeoKeys()||{}; let bb; try{bb=img.getBoundingBox()}catch{throw Error('This TIFF has no position information, so it can’t be placed on a map.')}
  const W=img.getWidth(), H=img.getHeight(), f=Math.min(1,4096/Math.max(W,H)), rw=Math.max(1,Math.round(W*f)), rh=Math.max(1,Math.round(H*f));
  const pts=[]; for(let i=0;i<=20;i++)for(let j=0;j<=20;j++)pts.push([bb[0]+(bb[2]-bb[0])*i/20,bb[1]+(bb[3]-bb[1])*j/20]);
  const fits=def=>{try{const t=proj4('EPSG:4326',def),ll=pts.map(c=>t.inverse(c)).filter(c=>isFinite(c[0])&&isFinite(c[1])&&Math.abs(c[1])<=90.01&&Math.abs(c[0])<=360);return ll.length>pts.length/2?{t,ll}:null}catch{return null}};
  const said=k.ProjectedCSTypeGeoKey||k.GeographicTypeGeoKey||4326; let epsg=said, pr=null;
  if(o.crs){const c=await readCrs(o.crs);epsg=c.code||'custom';pr=fits(c.def)}
  else{const d=said===32767?null:builtinCrs(said)||await onlineCrs(said);pr=d&&fits(d)}
  if(!pr){
    const c=await askCrs(said===32767?'The file uses a custom coordinate system that it doesn’t describe.':`The file says EPSG:${said}, but its extent (x ${Math.round(bb[0])} to ${Math.round(bb[2])}, y ${Math.round(bb[1])} to ${Math.round(bb[3])}) doesn’t fit that.`,Math.abs(bb[2])<=180?'4326':'3857',o);
    pr=fits(c.def); epsg=c.code||'custom'; if(!pr){delete o.crs;throw Error('That coordinate system doesn’t fit this file. Try adding it again with another one.')}
  }
  const ras=await img.readRasters({width:rw,height:rh}), nb=ras.length, nd=img.getGDALNoData(), u8=ras[0] instanceof Uint8Array||ras[0] instanceof Uint8ClampedArray;
  /* many files forget to mark empty pixels, so the usual stand-in values count as empty too */
  const bad=nd===null||nd===undefined||Number.isNaN(nd)?(u8?()=>false:v=>!isFinite(v)||v===-9999||v===-32768||Math.abs(v)>1e37):v=>v===nd||!isFinite(v), range=b=>{let lo=Infinity,hi=-Infinity;for(const v of b){if(bad(v))continue;if(v<lo)lo=v;if(v>hi)hi=v}return lo>hi?[0,1]:[lo,hi===lo?lo+1:hi]};
  const cm=img.getFileDirectory().ColorMap, pal=cm&&nb===1?cm:null;
  const lon=pr.ll.map(c=>c[0]), lat=pr.ll.map(c=>c[1]), w=Math.min(...lon), e=Math.max(...lon), s=Math.max(-85.05,Math.min(...lat)), n=Math.min(85.05,Math.max(...lat));
  if(!(e>w)||!(n>s)) throw Error('This GeoTIFF’s position can’t be used.');
  /* every pixel of a Web Mercator grid looks up its source pixel once, so recolouring is quick */
  const my=d=>Math.log(Math.tan(Math.PI/4+d*Math.PI/360)), xr=(e-w)*Math.PI/180, yr=my(n)-my(s), sc=Math.min(2048,Math.max(256,rw,rh))/Math.max(xr,yr), ow=Math.max(1,Math.ceil(xr*sc)), oh=Math.max(1,Math.ceil(yr*sc)), idx=new Int32Array(ow*oh).fill(-1);
  for(let j=0;j<oh;j++){const la=(2*Math.atan(Math.exp(my(n)-yr*(j+.5)/oh))-Math.PI/2)*180/Math.PI;
    for(let i=0;i<ow;i++){const p=pr.t.forward([w+(e-w)*(i+.5)/ow,la]), c=Math.floor((p[0]-bb[0])/(bb[2]-bb[0])*rw), r=Math.floor((bb[3]-p[1])/(bb[3]-bb[1])*rh); if(c>=0&&c<rw&&r>=0&&r<rh) idx[j*ow+i]=r*rw+c}}
  const t={ras,nb,u8,bad,pal,ow,oh,idx,R:nb>=3?[0,1,2].map(i=>u8?[0,255]:range(ras[i])):[range(ras[0])]};
  return {items:[{part:'',kind:'GeoTIFF',title:name,note:`${num(W)} × ${num(H)} px`,geom:'raster',bounds:[w,s,e,n],tiff:t,sources:{img:{type:'image',url:'',coordinates:[[w,n],[e,n],[e,s],[w,s]]}},layers:[{id:'img',type:'raster',source:'img'}]}]};
}
async function paintTiff(item,sty){
  const t=item.tiff, cv=document.createElement('canvas'); cv.width=t.ow; cv.height=t.oh;
  const g=cv.getContext('2d'), out=g.createImageData(t.ow,t.oh), D=out.data, filePal=t.pal&&(!sty.ramp||sty.ramp==='file'), n=filePal?t.pal.length/3:0;
  const lut=new Uint8ClampedArray(256*3), ramp=rampOf(sty); for(let i=0;i<256;i++) lut.set(rampAt(ramp,i/255),i*3);
  const [r0,r1]=t.R[0];
  for(let k=0;k<t.idx.length;k++){
    const i=t.idx[k]; if(i<0) continue; const q=k*4, v=t.ras[0][i];
    if(t.nb>=3){const a=t.ras[1][i],b=t.ras[2][i]; if(t.bad(v)&&t.bad(a)&&t.bad(b)) continue; [v,a,b].forEach((x,c)=>D[q+c]=255*(x-t.R[c][0])/(t.R[c][1]-t.R[c][0]));D[q+3]=t.nb>=4&&t.u8?t.ras[3][i]:255}
    else{ if(t.bad(v)) continue;
      if(filePal){D[q]=t.pal[v]/257;D[q+1]=t.pal[v+n]/257;D[q+2]=t.pal[v+2*n]/257}
      else{const m=Math.round(clamp((v-r0)/(r1-r0),0,1)*255)*3;D[q]=lut[m];D[q+1]=lut[m+1];D[q+2]=lut[m+2]}
      D[q+3]=255}
  }
  g.putImageData(out,0,0);
  const url=URL.createObjectURL(await new Promise(r=>cv.toBlob(r))), old=item.sources.img.url; item.sources.img.url=url; if(old) setTimeout(()=>URL.revokeObjectURL(old),4000);
}

/* tiles */
let pmProto;
async function pmt(src,name){
  await lib(CDN.pm); if(!pmProto){pmProto=new pmtiles.Protocol();maplibregl.addProtocol('pmtiles',pmProto.tile)}
  const p=new pmtiles.PMTiles(src instanceof File?new pmtiles.FileSource(new File([src],`${++uid}-${src.name}`)):src); pmProto.add(p);
  let h,m; try{[h,m]=await Promise.all([p.getHeader(),p.getMetadata()])}catch(e){throw Error('This PMTiles archive can’t be read. '+friendly(e))}
  const base={part:'',title:(m&&m.name)||name,bounds:[h.minLon,h.minLat,h.maxLon,h.maxLat],kind:'PMTiles'}, src2={url:'pmtiles://'+p.source.getKey(),minzoom:h.minZoom,maxzoom:h.maxZoom,attribution:(m&&m.attribution)||''};
  if(h.tileType===1){const ns=((m&&m.vector_layers)||[]).map(v=>v.id); if(!ns.length) throw Error('This PMTiles file doesn’t list any layers.');
    return {items:[{...base,geom:'vt',note:`${ns.length} tile layer${ns.length>1?'s':''}`,sources:{d:{type:'vector',...src2}},layers:ns.flatMap(n=>vecLayers('vt',n))}]}}
  return {items:[{...base,geom:'raster',note:'image tiles',sources:{r:{type:'raster',tileSize:256,...src2}},layers:[{id:'raster',type:'raster',source:'r'}]}]};
}
const rasterItem=(src,name,kind='Image tiles',bounds=null)=>({items:[{part:'',kind,geom:'raster',title:name,note:'',bounds,sources:{r:{type:'raster',tileSize:256,...src}},layers:[{id:'raster',type:'raster',source:'r'}]}]});
const tileUrls=u=>{u=u.replace(/\{r\}|\{ratio\}/g,'').replace('{-y}','{y}');return /\{s\}/.test(u)?['a','b','c'].map(s=>u.replace(/\{s\}/g,s)):[u]};
const vtItem=(src,ns,name,bounds=null)=>({items:[{part:'',kind:'Vector tiles',geom:'vt',title:name,note:`${ns.length} tile layer${ns.length>1?'s':''}`,bounds,sources:{d:{type:'vector',...src}},layers:ns.flatMap(n=>vecLayers('vt',n))}]});
const tjBounds=j=>Array.isArray(j.bounds)&&j.bounds.length===4&&j.bounds.every(Number.isFinite)?j.bounds:null;
async function wms(u,o){
  if(/\{bbox/i.test(u)) return rasterItem({tiles:[u]},labelOf(u),'WMS');
  const url=new URL(u), q=new Map([...url.searchParams].map(([k,v])=>[k.toUpperCase(),v]));
  let layers=o.wms||q.get('LAYERS');
  if(!layers){   /* no layer in the link: read the service's own list */
    const c=new URL(url.origin+url.pathname); q.forEach((v,k)=>{if(!['REQUEST','VERSION'].includes(k))c.searchParams.set(k,v)}); c.searchParams.set('SERVICE','WMS'); c.searchParams.set('REQUEST','GetCapabilities');
    const d=new DOMParser().parseFromString(await (await fetch(c)).text(),'text/xml'), kid=(e,n)=>[...e.children].find(x=>x.localName===n);
    const opts=[...d.getElementsByTagName('*')].filter(e=>e.localName==='Layer'&&kid(e,'Name')).map(e=>[kid(e,'Name').textContent,(kid(e,'Title')||kid(e,'Name')).textContent]);
    if(!opts.length) throw Error('This WMS service didn’t list any layers. Add “&layers=…” to the link.');
    const a=await ask({title:'Choose a WMS layer',ok:'Add layer',fields:[{k:'l',label:'Layer',type:'select',options:opts}]}); if(!a) throw Cancelled(); layers=o.wms=a.l;
  }
  const p=new URLSearchParams(); q.forEach((v,k)=>{if(!['BBOX','WIDTH','HEIGHT','CRS','SRS','X','Y','I','J','VERSION','REQUEST','SERVICE','LAYERS'].includes(k))p.set(k,v)});
  if(!p.has('STYLES'))p.set('STYLES',''); if(!p.has('FORMAT')||!/image/.test(p.get('FORMAT')))p.set('FORMAT','image/png'); p.set('TRANSPARENT','true');
  return rasterItem({tiles:[`${url.origin}${url.pathname}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=${encodeURIComponent(layers)}&${p}&SRS=EPSG:3857&WIDTH=256&HEIGHT=256&BBOX={bbox-epsg-3857}`]},layers.split(',')[0],'WMS');
}
function prepStyle(j,url){   /* a style is handed to the map as an object, so links inside it must be complete */
  const s=structuredClone(j), abs=u=>{if(typeof u!=='string'||/^[a-z][a-z0-9+.-]*:/i.test(u)||!url)return u;return new URL(u,url).href.replace(/%7B/gi,'{').replace(/%7D/gi,'}')};
  delete s.projection;
  if(JSON.stringify([s.sprite,s.glyphs,Object.values(s.sources||{}).map(x=>x.url)]).includes('mapbox://')) throw Error('This is a Mapbox style that needs a Mapbox account, so it can’t be shown here.');
  if(typeof s.sprite==='string') s.sprite=abs(s.sprite); if(s.glyphs) s.glyphs=abs(s.glyphs);
  for(const v of Object.values(s.sources||{})){if(v.url)v.url=abs(v.url);if(v.tiles)v.tiles=v.tiles.map(abs);if(typeof v.data==='string')v.data=abs(v.data)}
  return s;
}
async function readJson(j,url,name,o){
  if(j&&j.version&&Array.isArray(j.layers)) return {style:prepStyle(j,url),name:j.name||name};
  if(j&&(j.tiles||j.tilejson)){
    const src={tiles:(j.tiles||[]).map(t=>url?new URL(t,url).href.replace(/%7B/gi,'{').replace(/%7D/gi,'}'):t),minzoom:j.minzoom??0,maxzoom:j.maxzoom??22,attribution:j.attribution||'',...(j.scheme?{scheme:j.scheme}:{})}, nm=j.name||name;
    if(!src.tiles.length) throw Error('This TileJSON lists no tiles.');
    if(!j.vector_layers&&!/\.(pbf|mvt)/i.test(src.tiles[0])) return rasterItem(src,nm,'Image tiles',tjBounds(j));
    return vtItem(src,(j.vector_layers||[]).map(v=>v.id).concat(j.vector_layers?[]:await askTiles(o)),nm,tjBounds(j));
  }
  if(j&&j.type==='Topology') return topo(j,name,o);
  if(j&&(j.type==='FeatureCollection'||j.type==='Feature'||GEOM[j.type]||j.type==='GeometryCollection')) return vector(j,name,o);
  throw Error('This JSON isn’t a map style, TileJSON, GeoJSON or TopoJSON.');
}
async function askTiles(o){
  if(o.vt) return o.vt;
  const a=await ask({title:'Which tile layers should be drawn?',text:'Vector tiles don’t say what they contain. The provider’s documentation lists the names.',ok:'Add tiles',fields:[{k:'n',label:'Layer names, separated by commas',placeholder:'roads, buildings, water'}]});
  if(!a) throw Cancelled(); const n=a.n.split(',').map(x=>x.trim()).filter(Boolean); if(!n.length) throw Error('No tile layers were named, so there is nothing to draw.'); return o.vt=n;
}
/* most text is UTF-8, but spreadsheets also save UTF-16 and the older Western encoding, and XML can name its own */
function decode(buf){
  const b=new Uint8Array(buf); if(b[0]===0xFF&&b[1]===0xFE) return new TextDecoder('utf-16le').decode(b); if(b[0]===0xFE&&b[1]===0xFF) return new TextDecoder('utf-16be').decode(b);
  try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{}
  const said=new TextDecoder('latin1').decode(b.subarray(0,200)).match(/^\s*<\?xml[^>]*encoding=["']([\w-]+)/i);
  try{return new TextDecoder(said&&!/^utf-?8$/i.test(said[1])?said[1]:'windows-1252').decode(b)}catch{return new TextDecoder('windows-1252').decode(b)}
}
async function fromBuffer(fname,buf,o,url){
  const ext=extOf(fname), name=stem(fname)||'Data', text=()=>decode(buf);
  if(ext==='zip'){await lib(CDN.shp); let r; try{r=await shp(buf)}catch(e){throw Error('No readable Shapefile was found in this zip. It needs at least a .shp file.')} const all=[r].flat();
    return vector({type:'FeatureCollection',features:all.flatMap(f=>f.features.map(x=>({...x,properties:{...x.properties,__table:all.length>1?(f.fileName||''):''}})))},name,o)}
  if(ext==='shp'){await lib(CDN.shp); const s=o.side||{}, prj=s.prj?new TextDecoder().decode(await s.prj.arrayBuffer()):undefined; let geoms; try{geoms=shp.parseShp(buf,prj)}catch{throw Error('This Shapefile is damaged and can’t be read.')}
    if(s.dbf) return vector(shp.combine([geoms,shp.parseDbf(await s.dbf.arrayBuffer(),s.cpg?await s.cpg.text():undefined)]),name,o);
    return vector({type:'FeatureCollection',features:geoms.map(geometry=>({type:'Feature',properties:{},geometry}))},name,o)}
  if(ext==='kmz') return xmlToGeo(decode(await unzipFirst(buf,'kml')),'kml',name,o);
  if(ext==='kml'||ext==='gpx') return xmlToGeo(text(),ext,name,o);
  if(ext==='osm') return osm(text(),name,o);
  if(ext==='csv'||ext==='tsv') return vector(await csvToGeo(text(),o),name,o);
  if(ext==='gpkg') return gpkg(buf,name,o);
  if(ext==='tif'||ext==='tiff') return tiff(buf,name,o);
  if(['dbf','prj','cpg','shx'].includes(ext)) throw Error('This is one part of a Shapefile. Choose the .shp file together with it, or a .zip of all the parts.');
  const t=text().trim();
  if(/^<[\s\S]*<kml/i.test(t.slice(0,2000))) return xmlToGeo(t,'kml',name,o);
  if(/^<[\s\S]*<gpx/i.test(t.slice(0,2000))) return xmlToGeo(t,'gpx',name,o);
  if(/^<[\s\S]*<osm\b/i.test(t.slice(0,2000))) return osm(t,name,o);
  if(!/^[\[{]/.test(t.replace(/^\uFEFF/,''))) throw Error(url?'That link opens a web page or an unknown format, not map data.':ext==='json'||ext==='geojson'||ext==='topojson'?'There is no map data in this file.':ext?`Files of type .${ext} aren’t supported.`:'This kind of file isn’t supported.');
  return readJson(JSON.parse(t.replace(/^\uFEFF/,'')),url,name,o);
}
/* Any input. Returns { style } for a map style or { items } for data. `o` collects answers so they aren't asked twice */
async function get(u){   /* gives up on a server that never answers, but not on a long download */
  const c=new AbortController(), t=setTimeout(()=>c.abort(),30000);
  try{return await fetch(u,{signal:c.signal})}catch(e){throw c.signal.aborted?Error('That server took too long to answer.'):e}finally{clearTimeout(t)}
}
async function read(input,o={}){
  if(/\.osm\.pbf$/i.test(input instanceof File?input.name:fileOf(String(input).trim()))) throw Error('OpenStreetMap .osm.pbf files usually cover whole regions, which is too much for a browser. Use a smaller .osm file instead.');
  if(input instanceof File) return extOf(input.name)==='pmtiles'?pmt(input,stem(input.name)):fromBuffer(input.name,await input.arrayBuffer(),o);
  let s=String(input).trim(); if(/^[\[{]/.test(s)&&!s.startsWith('{z}')) return readJson(JSON.parse(s),null,'Pasted data',o);
  if(!/^https?:\/\//i.test(s)){if(/^[\w-]+(\.[\w-]+)+(\/|$)/.test(s))s='https://'+s;else throw Error('That doesn’t look like a web address. It should start with https://')}
  if(s.includes('{z}')){
    const tms=s.includes('{-y}')?{scheme:'tms'}:{};
    return /\.(pbf|mvt)|\/mvt\//i.test(s)?vtItem({tiles:tileUrls(s),maxzoom:14,...tms},await askTiles(o),labelOf(s)):rasterItem({tiles:tileUrls(s),maxzoom:19,...tms},labelOf(s));
  }
  if(/service=wms|request=getmap|\{bbox/i.test(s)) return wms(s,o);
  const f=fileOf(s), ext=extOf(f); if(ext==='pmtiles') return pmt(s,stem(f));
  const r=await get(s); if(!r.ok) throw Error(r.status===404?'Nothing was found at that address (404).':`The server answered with an error (${r.status}).`);
  return fromBuffer(FILE_EXT.has(ext)?f:labelOf(s)+'.json',await r.arrayBuffer(),o,s);
}
