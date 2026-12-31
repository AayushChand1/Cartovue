'use strict';
/* CartoVue has no build step. index.html loads these scripts in order and they share one scope:
   basics, read, maps, compare, panel, labels, present, point, export, save, layers, review, borders, actions, start.
   A map is { name, base, baseOp, layers[] }. A layer is one dataset with its own look. */

/* ---------- basics ---------- */
const MAX=4, LETTERS=['A','B','C','D'];
const COLORS=['#0b6bdc','#ff8a00','#28b463','#e5264e'], ON=['#ffffff','#1d1300','#03210f','#ffffff'];
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), num=n=>n.toLocaleString();
const icon=n=>`<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const badge=i=>`<i class="badge" style="--c:${COLORS[i]};--on:${ON[i]}">${LETTERS[i]}</i>`;
const debounce=(fn,ms)=>{let t;return (...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),ms)}};
const press=(els,on)=>els.forEach(b=>b.setAttribute('aria-pressed',String(on(b))));
let uid=0;

const LS={get:k=>{try{return JSON.parse(localStorage.getItem('cv-'+k))}catch{return null}},set:(k,v)=>{try{localStorage.setItem('cv-'+k,JSON.stringify(v))}catch{}}};

/* short messages at the bottom, with an optional action such as Undo */
let toastT;
function toast(text,{err=false,action,run,keep=false}={}){
  const t=$('#toast'), b=$('.do',t);
  $('p',t).textContent=text; t.classList.toggle('err',err);
  b.hidden=!action; b.textContent=action||''; b.onclick=()=>{hideToast();if(run)run()};
  try{t.hidePopover()}catch{} t.showPopover();      /* shown again so it sits above any open dialog */
  clearTimeout(toastT); if(!keep) toastT=setTimeout(hideToast,Math.max(action?9000:err?8000:3200,text.length*75));
}
const hideToast=()=>{try{$('#toast').hidePopover()}catch{}};

/* "Loading…" pill over the map; several can run at once */
const jobs=[];
function busy(text){
  const j={text}; jobs.push(j); const paint=()=>{const b=$('#busy');b.hidden=!jobs.length;if(jobs.length)b.lastElementChild.textContent=jobs[jobs.length-1].text}; paint();
  return ()=>{const i=jobs.indexOf(j);if(i>=0)jobs.splice(i,1);paint()};
}

/* questions are asked in the page, one at a time. Resolves with the answers, or null when cancelled */
let askQueue=Promise.resolve();
function ask(o){const p=askQueue.then(()=>askNow(o)); askQueue=p.catch(()=>{}); return p}
function askNow({title,text='',fields=[],ok='Continue',danger=false}){
  return new Promise(done=>{
    const d=$('#ask'), f=$('form',d); $('h2',d).textContent=title;
    $('.db',d).innerHTML=(text?`<p>${esc(text)}</p>`:'')+fields.map(x=>`<div><label${x.type==='checks'?'':` for="q-${x.k}"`}>${esc(x.label)}</label>`+(
      x.type==='select'?`<select class="sel" id="q-${x.k}" name="${x.k}">${x.options.map(([v,n])=>`<option value="${esc(v)}"${String(v)===String(x.value)?' selected':''}>${esc(n)}</option>`).join('')}</select>`
      :x.type==='checks'?`<div class="checks">${x.options.map(o=>Array.isArray(o)?o:[o,o,true]).map(([v,n,on])=>`<label><input type="checkbox" name="${x.k}" value="${esc(v)}"${on?' checked':''}>${esc(n)}</label>`).join('')}</div>`
      :`<input class="in" id="q-${x.k}" name="${x.k}" value="${esc(x.value??'')}" placeholder="${esc(x.placeholder||'')}" autocomplete="off" spellcheck="false">`)+(x.help?`<p class="fine" style="margin-top:6px">${esc(x.help)}</p>`:'')+'</div>').join('')
      +`<div class="df"><button class="btn" type="button" data-no>Cancel</button><button class="btn main" value="ok">${esc(ok)}</button></div>`;
    if(danger) $('.btn.main',d).focus();
    $('[data-no]',d).onclick=()=>d.close('no'); d.returnValue='';
    d.onclose=()=>{
      if(d.returnValue!=='ok') return done(null);
      const fd=new FormData(f), out={}; fields.forEach(x=>out[x.k]=x.type==='checks'?fd.getAll(x.k):String(fd.get(x.k)||'').trim()); done(out);
    };
    d.showModal(); const first=$('.in,.sel',d); if(first){first.focus();first.select&&first.select()}
  });
}
const Cancelled=()=>Object.assign(Error('Cancelled'),{cancelled:true});
function friendly(e){
  const m=(e&&e.message)||String(e);
  if(/failed to fetch|networkerror|load failed/i.test(m)) return 'Couldn’t reach that address. It may be offline, or its server may not let other websites read it (CORS).';
  if(/JSON/.test(m)&&e instanceof SyntaxError) return 'This isn’t valid JSON, so it can’t be read as map data.';
  if(/invalid url/i.test(m)) return 'That link isn’t complete. It should look like https://example.com/map.json';
  if(e&&/^Not(Found|Readable)Error$/.test(e.name)) return 'It can’t be opened. If it’s a folder, choose the files inside it. If it was moved or changed, choose it again.';
  if(e instanceof TypeError||e instanceof RangeError) return 'The data is damaged or not in the expected form, so it can’t be read.';
  return m;
}
