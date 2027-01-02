// Darby Band service worker: lets the site install as an app, work offline with the last copy, and receive alerts.
// The cache name stays darby-v3: Rehearsal.html opens this same cache to save its own copy.
const CACHE='darby-v3';
// Saved the first time the app is opened with a signal, so the opening screen, Met Only, BUILD and the main app all open with no signal.
const CORE=['/','/admin/','/Rehearsal.html','/fc-met.js','/fc-look.js','/fc-drive.js','/fc-save.js','/fc-publish.js','/fc-carry.js','/fc-staff.js','/fc-people.js','/fc-qr.js','/fc-pages.js','/fc-pages-work.js','/fc-music.js','/fc-songs.js','/fc-rehearse.js','/leipzig.woff2','/m/info.json','/m/glyphs.json','/m/notes.json','/c/','/join/','/fc-head.woff2','/fc-text-400.woff2','/fc-text-500.woff2','/fc-text-600.woff2','/pwa.js','/manifest.webmanifest','/admin/fc.webmanifest','/admin/fc-join.webmanifest',
  '/admin/fc-icon-180.png','/admin/fc-icon-192.png','/admin/fc-icon-512.png','/icon-192.png','/icon-512.png','/apple-touch-icon.png','/kaushan.woff2'];
// one copy per file: the ?v= / ?t= on the end of an address does not make a second copy
const key=u=>u.origin+u.pathname;
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil((async()=>{const c=await caches.open(CACHE);
  // one missing file must not stop the rest from being saved
  await Promise.all(CORE.map(async p=>{try{const res=await fetch(p,{cache:'no-cache',credentials:'same-origin'});if(res.ok&&!res.redirected)await c.put(location.origin+p,res)}catch(x){}}))})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==CACHE&&k!=='fc-ai'&&k!=='fc-next')await caches.delete(k);await self.clients.claim()})())});
// Every file from this site (pages, scripts, fonts, pictures, data): try the network first so people get the newest copy; fall back to the last saved copy when offline.
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(r.headers.has('range'))return;                       // audio/video seeking: leave it to the browser
  if(u.pathname==='/sw.js')return;
  const html=r.mode==='navigate'||u.pathname.endsWith('.html');
  e.respondWith((async()=>{try{const res=await (html?fetch(r.url,{cache:'no-cache',credentials:'same-origin'}):fetch(r));if(res.redirected&&html)return Response.redirect(res.url,302);
      if(res&&res.status===200&&res.type==='basic'){const c=await caches.open(CACHE);c.put(key(u),res.clone()).catch(()=>{})}return res}
    catch(x){if(u.searchParams.has('fcc'))throw x;               // the "is there a newer version?" check must fail when offline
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
