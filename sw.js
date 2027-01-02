// Darby Band service worker: lets the site install as an app, work with no signal, and receive alerts.
// darby-v3 = the last copy of everything on this site. fc-app-<version> = Field Commander, one whole version at a time.
const CACHE='darby-v3', APP='fc-app-', DONE='/fc-complete';
// The band's own pages, saved the first time anything here is opened with a signal
const CORE=['/','/m/info.json','/m/glyphs.json','/m/notes.json','/pwa.js','/manifest.webmanifest','/icon-192.png','/icon-512.png','/apple-touch-icon.png','/kaushan.woff2'];
/* FIELD COMMANDER WITH NO SERVICE. A version is saved whole or not at all, so a page never meets another version's scripts, and it opens from here when the signal is gone or too weak to answer.
   These files come from the saved copy without asking the network. So a change to ANY of them needs the next version number (APP_V and every ?v=), or phones never see it. tools/offline-check.js looks after that and after files missing here. */
const PAGES=['/Rehearsal.html','/admin/'];
const FILES=['/fc-met.js','/fc-look.js','/fc-drive.js','/fc-save.js','/fc-publish.js','/fc-carry.js','/fc-staff.js','/fc-people.js','/fc-qr.js','/fc-pages.js','/fc-pages-work.js','/fc-music.js','/fc-songs.js','/fc-rehearse.js','/fc-show.js','/fc-ai.js','/fc-movie.js',
  '/leipzig.woff2','/fc-head.woff2','/fc-text-400.woff2','/fc-text-500.woff2','/fc-text-600.woff2','/c/','/join/','/admin/fc.webmanifest','/admin/fc-join.webmanifest','/admin/fc-icon-180.png','/admin/fc-icon-192.png','/admin/fc-icon-512.png'];
const PATIENCE=3000;   // how long an opening app waits for a signal that says it is there, before it opens the saved copy
let weakAt=0;   // it was just too weak: the next page (the opening screen hands over to the show) doesn't wait again
const at=p=>location.origin+p, verOf=t=>+((/\/fc-look\.js\?v=(\d+)/.exec(t)||[])[1]||0);
const asPage=t=>new Response(t,{headers:{'content-type':'text/html; charset=utf-8'}});
// a request that gives up, also when the answer starts and then stops coming
async function load(u,ms){ const a=new AbortController(), t=setTimeout(()=>a.abort(),ms); try{ const r=await fetch(u,{cache:'no-cache',credentials:'same-origin',signal:a.signal}); return {ok:r.ok,status:r.status,redirected:r.redirected,url:r.url,type:r.headers.get('content-type')||'application/octet-stream',body:await r.arrayBuffer()}; }finally{ clearTimeout(t); } }
const textOf=x=>new TextDecoder().decode(x.body), keep=(c,p,x)=>c.put(at(p),new Response(x.body,{headers:{'content-type':x.type}}));
// the whole versions on this phone, newest first
async function versions(){ const l=[]; for(const k of await caches.keys()) if(k.startsWith(APP)){ const c=await caches.open(k); if(await c.match(at(DONE))) l.push({v:+k.slice(APP.length),c}); } return l.sort((a,b)=>b.v-a.v); }
/* Saves the newest version. Cut off halfway, it goes on next time with what is still missing. Gives its number when it is whole, and fails when it isn't */
let saving=null;
const save=()=>saving||(saving=(async()=>{ const pg=await Promise.all(PAGES.map(p=>load(p,60000))), vs=pg.map(x=>x.ok&&!x.redirected?verOf(textOf(x)):0), v=vs[0]; if(!v||vs.some(x=>x!==v)) throw new Error('two versions at once');   // a release is just going out: next time
  const had=await versions(); if(had.length&&had[0].v>v) return had[0].v; const c=await caches.open(APP+v), whole=await c.match(at(DONE));
  if(!whole) await Promise.all(FILES.map(async p=>{ if(await c.match(at(p))) return; const x=await load(p+'?v='+v,60000); if(x.ok&&!x.redirected) await keep(c,p,x); else if(x.status!==404) throw new Error(p+' '+x.status); }));
  for(let i=0;i<PAGES.length;i++) await keep(c,PAGES[i],pg[i]); await c.put(at(DONE),new Response('1'));
  // the version before stays too: a page that is open may still be on it
  const two=(await versions()).slice(0,2).map(x=>APP+x.v); for(const k of await caches.keys()) if(k.startsWith(APP)&&+k.slice(APP.length)<v&&!two.includes(k)) await caches.delete(k);
  return v; })().finally(()=>{ saving=null; }));
const within=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('too slow')),ms))]);
// the app is opened: the newest version when the signal is good, else the saved one
async function openPage(e,path){ const [have]=await versions(), saved=async()=>have&&await have.c.match(at(path)); const old=async()=>await saved()||await (await caches.open(CACHE)).match(at(path)), can=!!await old();
  let x=null; const t0=Date.now(); if(!can||navigator.onLine!==false&&Date.now()-weakAt>20000) try{ x=await load(path,can?PATIENCE:60000); }catch(err){ if(Date.now()-t0>2000) weakAt=Date.now(); }
  if(x&&x.redirected) return Response.redirect(x.url,302); const v=x&&x.ok?verOf(textOf(x)):0;
  if(!v){ const r=await old(); if(r) return r; if(x) return new Response(x.body,{status:x.status,headers:{'content-type':x.type}}); throw new Error('no signal'); }
  if(have&&v<have.v) return saved(); if(have&&v===have.v){ await keep(have.c,path,x).catch(()=>{}); return asPage(textOf(x)); }
  const s=save(); e.waitUntil(s.catch(()=>{})); if(!have){ e.waitUntil(caches.open(CACHE).then(c=>keep(c,path,x)).catch(()=>{})); return asPage(textOf(x)); }
  try{ const n=await within(s,6000); const c=await caches.open(APP+n); return await c.match(at(path))||saved(); }catch(err){ return saved(); } }
// "is there a newer version?" It says so only when that version is on this phone whole, so the app never opens into half of one. No signal: no answer
async function newer(path){ const x=await load(path,20000); if(x.ok&&!x.redirected){ const v=verOf(textOf(x)), [have]=await versions(); if(v&&(!have||have.v<v)) await save(); } return new Response(x.body,{status:x.status,headers:{'content-type':x.type}}); }
async function appFile(r,path,v){ const l=await versions(), mine=v?l.find(x=>x.v===v):l[0], hit=mine&&await mine.c.match(at(path)); if(hit) return hit;
  try{ const res=await fetch(r); if(res.status===200&&res.type==='basic'){ const c=await caches.open(CACHE); c.put(at(path),res.clone()).catch(()=>{}); } return res; }
  catch(x){ const part=v&&await caches.has(APP+v)&&await (await caches.open(APP+v)).match(at(path)), any=part||await caches.match(at(path)); if(any) return any; throw x; } }
// one copy per file: the ?v= / ?t= on the end of an address does not make a second copy
const key=u=>u.origin+u.pathname;
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil((async()=>{const c=await caches.open(CACHE);
  // one missing file must not stop the rest from being saved
  const rest=Promise.all(CORE.map(async p=>{try{if(await c.match(at(p)))return;const x=await load(p,60000);if(x.ok&&!x.redirected)await keep(c,p,x)}catch(x){}}));await save().catch(()=>{});await rest})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==CACHE&&k!=='fc-ai'&&k!=='fc-next'&&!k.startsWith(APP))await caches.delete(k);await self.clients.claim()})())});
// Every other file from this site (pages, scripts, fonts, pictures, data): try the network first so people get the newest copy; fall back to the last saved copy when offline.
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(r.headers.has('range'))return;                       // audio/video seeking: leave it to the browser
  if(u.pathname==='/sw.js')return;
  const path=u.pathname==='/admin/index.html'?'/admin/':u.pathname, ask=u.searchParams.has('fcc');
  if(PAGES.includes(path)){e.respondWith(ask?newer(path):openPage(e,path));return}
  if(ask)return;                                          // "is there a signal?" must really go out
  if(FILES.includes(path)){e.respondWith(appFile(r,path,+u.searchParams.get('v')||0));return}
  const html=r.mode==='navigate'||u.pathname.endsWith('.html');
  e.respondWith((async()=>{try{const res=await (html?fetch(r.url,{cache:'no-cache',credentials:'same-origin'}):fetch(r));if(res.redirected&&html)return Response.redirect(res.url,302);
      if(res&&res.status===200&&res.type==='basic'){const c=await caches.open(CACHE);c.put(key(u),res.clone()).catch(()=>{})}return res}
    catch(x){
      const hit=await caches.match(key(u),{ignoreSearch:true})||(u.pathname.endsWith('/')?await caches.match(u.origin+u.pathname+'index.html'):null);if(hit)return hit;throw x}})());
});
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(x){d={body:e.data&&e.data.text()}}
  const title=d.title||'Darby Band';
  e.waitUntil(self.registration.showNotification(title,{body:d.body||'',icon:'/icon-192.png',badge:'/icon-192.png',tag:d.tag||undefined,data:{url:d.url||'/'}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const url=(e.notification.data&&e.notification.data.url)||'/';
  e.waitUntil((async()=>{const all=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const c of all){if('focus' in c){try{await c.navigate(url)}catch(x){}return c.focus()}}
    return self.clients.openWindow(url)})());
});
