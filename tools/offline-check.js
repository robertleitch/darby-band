// Release check: the app with no service. Run it before every release.
//   node tools/offline-check.js              all of it, about a minute       node tools/offline-check.js weak   only that part
//   SITE=/path/to/another/copy               checks that copy of the site
// It serves this copy of the app from a site that can lose its signal (gone, or there but never answering), with a stand-in for Google's database, the Demo's show for a band,
// a director who publishes it and phones that join. It also looks at the list of files that are saved on the phone (FILES in sw.js). Nothing leaves this computer.
// a site that can lose its signal, and a stand-in for Google's database
const http=require('http'),fs=require('fs'),path=require('path'),{chromium,devices}=require('playwright');
const MIME={html:'text/html',js:'text/javascript',mjs:'text/javascript',json:'application/json',webmanifest:'application/json',woff2:'font/woff2',png:'image/png',bin:'application/octet-stream'};
const W=ms=>new Promise(r=>setTimeout(r,ms));

const LIVE=`window.fcWatch=(p,path,got,bad)=>{let dead=false,last='';const go=async()=>{if(dead)return;try{const r=await fetch('https://firestore.googleapis.com/v1/projects/'+p+'/databases/(default)/documents/'+path);const t=await r.text();if(r.ok&&t!==last){last=t;const d=JSON.parse(t);got({j:d.fields.j.stringValue})}}catch(e){}setTimeout(go,300)};go();return()=>{dead=true}}`;
async function site(root){const S={root,mode:'up',log:[],docs:new Map(),n:0,edit:{},hold:[]};
 const fsx=(q,b)=>{const u=decodeURIComponent(q.url.split('?')[0]).replace('/__fs/v1/',''),J=(c,o)=>[c,JSON.stringify(o)];S.fs=(S.fs||0)+1;
  const put=(n,f)=>{S.docs.set(n,{name:n,fields:{...((S.docs.get(n)||{}).fields||{}),...f},updateTime:'u'+(++S.n)})};
  if(u.endsWith(':commit')){const r=[];for(const w of b.writes){if(w.delete)S.docs.delete(w.delete);else{put(w.update.name,w.update.fields)}r.push({updateTime:'u'+S.n})}return J(200,{writeResults:r,commitTime:'u'+S.n})}
  if(u.endsWith(':batchGet'))return J(200,b.documents.map(n=>S.docs.has(n)?{found:S.docs.get(n)}:{missing:n}));
  if(q.method==='PATCH'){put(u,b.fields);return J(200,S.docs.get(u))}
  const d=S.docs.get(u);return d?J(200,d):J(404,{error:{message:'NOT_FOUND'}})};
 const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];S.log.push(q.url);let md=S.mode;if(S.fsmode&&u.startsWith('/__fs/'))md=S.fsmode;if(S.rule){const m=S.rule(q.url);if(m)md=m}
  if(md==='down')return q.socket.destroy();if(md==='hang'){S.hold.push(r);return}
  let b='';q.on('data',d=>b+=d).on('end',()=>{if(q.method==='OPTIONS'){r.end();return}
   if(u.startsWith('/__fs/')){const[c,t]=fsx(q,b&&JSON.parse(b));r.statusCode=c;r.setHeader('content-type','application/json');return r.end(t)}
   let p=u.endsWith('/')?u+'index.html':u,x;try{x=u==='/lib/fire-live.js'?Buffer.from(LIVE):fs.readFileSync(S.root+p)}catch(e){r.statusCode=404;return r.end('no')}
   if(S.edit[p])x=Buffer.from(S.edit[p](x.toString()));r.setHeader('content-type',MIME[p.split('.').pop()]||'application/octet-stream');r.setHeader('cache-control','max-age=600');r.end(x)})});
 await new Promise(r=>srv.listen(0,r));S.url='http://localhost:'+srv.address().port;S.close=()=>srv.close();
 S.set=m=>{S.mode=m;if(m!=='up')srv.closeIdleConnections&&srv.closeIdleConnections();if(m!=='hang'){S.hold.forEach(r=>r.destroy());S.hold=[]}};
 return S}
const REW=`(()=>{const f=window.fetch;window.fetch=(u,o)=>typeof u==='string'&&u.startsWith('https://firestore.googleapis.com/')?f(location.origin+'/__fs/'+u.slice(33),o):typeof u==='string'&&/^https:/.test(u)?Promise.reject(new TypeError('blocked')):f(u,o)})()`;
async function phone(br,S,ls={},o={}){const c=await br.newContext({...devices['iPhone 15 Pro'],...o});await c.addInitScript(REW);await c.addInitScript(ls=>{if(!localStorage.getItem('_i')){for(const k in ls)localStorage.setItem(k,ls[k]);localStorage.setItem('_i','1')}},ls);
 const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message.slice(0,200)));p.setDefaultTimeout(20000);return p}
const up=async(p,t=20000)=>{const a=Date.now();await p.waitForFunction(()=>!document.getElementById('splash')&&document.readyState==='complete'&&typeof FCPub!=='undefined'&&typeof FCReh!=='undefined',null,{timeout:t});return Date.now()-a};
const jwt='x.y.z',acct=JSON.stringify({uid:'dir',email:'d@x',r:'r',t:jwt,x:4e12,ready:1});
// the Demo's show and its sheet music stand in for a band's
function demo(root){const window={};new Function('window',fs.readFileSync(root+'/demo.js','utf8').replace(/\bDEMO_BASE\b/g,(m,i,s)=>s[i-1]==='.'?m:'window.DEMO_BASE'))(window);const P=[];for(const f of fs.readdirSync(root+'/demo-music')){const b=fs.readFileSync(root+'/demo-music/'+f),n=b.readUInt32BE(0),at=JSON.parse(b.subarray(4,4+n));for(const k in at)P.push([k,b.subarray(4+n+at[k][0],4+n+at[k][0]+at[k][1]).toString('base64')])}return{show:window.DEMO_BASE.fc_show,P}}
const fill=async(p,P)=>{for(let i=0;i<P.length;i+=60)await p.evaluate(async l=>{for(const[k,v]of l)await FCPages.keep(k,Uint8Array.from(atob(v),c=>c.charCodeAt(0)))},P.slice(i,i+60))};
async function director(br,S,d){const p=await phone(br,S,{fc_acct:acct,fc_show:d.show},{serviceWorkers:'block'});await p.goto(S.url+'/Rehearsal.html');await up(p);await fill(p,d.P);await p.evaluate(()=>FCPub.press(true));await p.waitForFunction(()=>FCPub.code);p.code=await p.evaluate(()=>FCPub.code);return p}
const lines=p=>p.evaluate(async()=>{const l=(await FCPages.list()).filter(x=>x.here&&x.part);return[...new Set(l.map(x=>x.part))].sort()});
async function student(br,S,code,ls={},o={}){const p=await phone(br,S,{},o);await p.goto(S.url+'/admin/#join='+code);await p.click('[data-act=join]');await p.waitForURL('**/Rehearsal.html*');await up(p);await p.evaluate(ls=>{for(const k in ls)localStorage.setItem(k,ls[k])},ls);await p.evaluate(()=>document.getElementById('fcPop')?.fcEnd?.(null));return p}
const root=process.env.SITE||path.join(__dirname,'..'),only=process.argv[2]||'';
const V=+/APP_V=(\d+)/.exec(fs.readFileSync(root+'/Rehearsal.html','utf8'))[1];
const newer=S=>{const f=x=>x.replace(new RegExp('v='+V+'(?!\\d)','g'),'v='+(V+1)).replace('APP_V='+V,'APP_V='+(V+1));for(const p of['/Rehearsal.html','/admin/index.html','/fc-pages.js','/fc-show.js'])S.edit[p]=f};
const ver=p=>p.evaluate(()=>APP_V),drill=p=>p.evaluate(()=>SETS.length>5&&P.length>20),nopop=p=>p.evaluate(()=>{const o=document.getElementById('fcPop');o&&(o.fcEnd?o.fcEnd(null):o.remove())});
const music=async p=>{await nopop(p);await p.evaluate(()=>fcRehearsal('music'));return p.waitForFunction(()=>document.querySelectorAll('svg use').length>20,null,{timeout:8000}).then(()=>true,()=>false)};
const open=async(p,S,u='/admin/',t=15000)=>{const a=Date.now();await p.goto(S.url+u,{timeout:t}).catch(()=>{});try{await up(p,t)}catch(e){return 0}return Date.now()-a};
const whole=p=>p.waitForFunction(async v=>{const c=await caches.open('fc-app-'+v);return !!await c.match('/fc-complete')},V,{timeout:20000});
const mode=(p,m)=>p.evaluate(m=>window.fcRehearsal(m),m);
const T={
// joined once, never opened again, then nothing
async cold(S,br,dir,d,ok){const s=await student(br,S,dir.code,{fc_spot:'T7'});await s.evaluate(()=>FCPub.pages());await s.waitForFunction(()=>Object.keys(JSON.parse(localStorage.getItem('fc_pgs')||'{}')).length>3).catch(()=>{});await whole(s).catch(()=>{});
 const sec=await lines(s);ok('section saved right after joining',sec.length>=3&&sec.every(x=>/^trumpet/.test(x)),sec);
 S.set('down');for(const u of['/admin/','/Rehearsal.html','/admin/?b='+dir.code]){const ms=await open(s,S,u);ok('no signal, cold open '+u.slice(0,10)+' ('+ms+' ms)',ms&&await drill(s),s.errs)}
 await s.evaluate(()=>localStorage.setItem('fc_mpart','trumpet-2'));ok('music with no signal',await music(s));await s.evaluate(()=>localStorage.setItem('fc_mpart','trumpet-1'));await open(s,S);ok('another part of the section',await music(s));
 ok('the metronome\'s own files',await s.evaluate(()=>new Promise(r=>{const e=document.createElement('script');e.src='/fc-met.js?v='+APP_V;e.onload=()=>r(true);e.onerror=()=>r(false);document.head.append(e)})));
 await s.evaluate(async()=>{openSettings()});await W(400);ok('rehearsal button is gone',await s.evaluate(()=>!document.getElementById('rehBtn').offsetParent));ok('no page errors',!s.errs.length,s.errs)},
// a signal that says it's there and never answers
async weak(S,br,dir,d,ok){const s=await student(br,S,dir.code,{fc_spot:'T7',fc_mpart:'trumpet-2'});await s.evaluate(()=>FCPub.pages());await whole(s).catch(()=>W(4000));
 S.set('hang');const ms=await open(s,S,'/Rehearsal.html',20000);ok('weak signal: opens ('+ms+' ms)',ms>0&&ms<8000&&await drill(s),ms);if(ms)ok('its music',await music(s));
 if(ms){await s.evaluate(()=>{openSettings()});await W(6500);ok('rehearsal button goes away',await s.evaluate(()=>!document.getElementById('rehBtn').offsetParent));S.set('up');await s.waitForFunction(()=>document.getElementById('rehBtn').offsetParent,null,{timeout:12000}).then(()=>ok('and comes back by itself',true),()=>ok('and comes back by itself',false))}
 ok('no page errors',!s.errs.length,s.errs)},
// a new version of the app goes out and the signal dies in the middle of it
async app(S,br,dir,d,ok){const s=await student(br,S,dir.code,{fc_spot:'T7'});await whole(s).catch(()=>W(4000));newer(S);
 S.rule=u=>u.includes('fc-music.js?v='+(V+1))?'down':'';await open(s,S);await W(4500);ok('half a version: the old one runs',await ver(s)===V&&await s.evaluate(()=>typeof fcRehearsal==='function'&&!!window.FCPages),[await ver(s),s.errs]);
 S.set('down');ok('and opens with no signal',await open(s,S)&&await ver(s)===V&&!s.errs.length,s.errs);
 S.rule=null;S.set('up');S.log=[];await open(s,S);await W(4000);ok('signal back: the new version is in',await ver(s)===V+1,await ver(s));const again=S.log.filter(x=>x.includes('fc-look.js?v='+(V+1))).length;ok('it went on where it was cut off',again===0,again);
 S.set('down');ok('the new one opens with no signal',await open(s,S)&&await ver(s)===V+1&&!s.errs.length,s.errs)},
// a newer show is published and the signal dies between the show and its music
async show(S,br,dir,d,ok){const s=await student(br,S,dir.code,{fc_spot:'T7',fc_mpart:'trumpet-2'});await s.evaluate(()=>FCPub.pages());await whole(s).catch(()=>W(4000));await s.reload();await up(s);await W(2500);
 // the director changes a set and has new scores (their number, and so every page, is another)
 await dir.evaluate(async()=>{const r=localStorage.getItem('fc_show'),S=JSON.parse(r),h=S.mus.mv.filter(Boolean).map(x=>x.h),to=x=>x.slice(0,-2)+(x.endsWith('ff')?'ee':'ff');let t=r;h.forEach(x=>t=t.split(x).join(to(x)));const o=JSON.parse(t);o.sets[3].i='NEW WORDS';const db=await new Promise(k=>{const q=indexedDB.open('fc_pages',1);q.onsuccess=()=>k(q.result)}),st=()=>db.transaction('p','readwrite').objectStore('p'),all=f=>new Promise(k=>{const q=st()[f]();q.onsuccess=()=>k(q.result)});const ks=await all('getAllKeys'),vs=await all('getAll');for(let i=0;i<ks.length;i++){const k=ks[i].split('|');if(h.includes(k[0])){k[0]=to(k[0]);await new Promise(r=>{st().put(vs[i],k.join('|')).onsuccess=r})}}localStorage.setItem('fc_show',t=JSON.stringify(o))});
 await dir.reload();await up(dir);await dir.evaluate(()=>{FCPub.press(true)});await dir.waitForFunction(()=>FCPub.n===2);
 const j=JSON.parse(S.docs.get([...S.docs.keys()].find(k=>k.endsWith('pub/'+dir.code))).fields.j.stringValue);const mu=Object.entries(j.cur.ids).filter(x=>x[0]!=='show').map(x=>x[1]);let n=0;
 S.rule=u=>u.includes('/files/')&&mu.some(i=>u.endsWith('/'+i))&&++n>1?'down':'';
 const words=()=>s.evaluate(()=>SETS[3].i);await s.reload();await up(s);await W(3500);
 S.set('down');ok('opens',await open(s,S));const w=await words(),m=await music(s);ok('cut off halfway: a whole show is there, with its music',m&&w!=='NEW WORDS',{music:m,words:w});
 S.rule=null;S.set('up');await open(s,S,'/Rehearsal.html');await s.waitForFunction(()=>SETS[3]&&SETS[3].i==='NEW WORDS',null,{timeout:10000}).catch(()=>{});await up(s);await W(1500);S.set('down');await open(s,S);ok('signal back: the new show, with its music, and then no signal',await words()==='NEW WORDS'&&await music(s),await words());ok('no page errors',!s.errs.length,s.errs)},
// the phone threw the music away to make room; people with no spot; a joined phone that hangs while fetching
async room(S,br,dir,d,ok){const s=await student(br,S,dir.code,{fc_spot:'T7',fc_mpart:'trumpet-2'});await s.evaluate(()=>FCPub.pages());await W(1500);await s.evaluate(async()=>FCPages.drop((await FCPages.list()).map(x=>x.id)));await s.reload();await up(s);await W(3000);ok('music the phone threw away is fetched again',(await lines(s)).includes('trumpet-2'),await lines(s));
 await s.evaluate(async()=>{for(const k of await caches.keys())await caches.delete(k)});await s.reload();await up(s);await W(5000);S.set('down');ok('app files the phone threw away are saved again',await open(s,S));S.set('up');
 const m=await student(br,S,dir.code,{fc_cat:'dm'});await m.reload();await up(m);await W(4500);ok('a drum major has every part',(await lines(m)).length>20,(await lines(m)).length);
 const h=await student(br,S,dir.code,{});await W(1500);S.rule=u=>/files/.test(u)?'hang':'';await h.evaluate(()=>{localStorage.setItem('fc_spot','T7');FCPub.pages()});await W(1000);S.set('down');S.rule=null;S.set('up');await h.evaluate(()=>dispatchEvent(new Event('online')));await W(24000);ok('fetching that was cut off goes on by itself',(await lines(h)).length>=3,await lines(h))},
// service goes away in the middle of a rehearsal
async mid(S,br,dir,d,ok){const side={viewport:{width:852,height:393},screen:{width:393,height:852}},s=await student(br,S,dir.code,{fc_spot:'T7',fc_mpart:'trumpet-2'},side);await s.evaluate(()=>FCPub.pages());await whole(s).catch(()=>W(4000));await s.reload();await up(s);await nopop(s);
 const at=p=>p.evaluate(()=>SETS[cur].l),go=l=>dir.evaluate(l=>{if(!FC.metChain)metLoadRun('show',true);if(!onDrill())fcGo('drill');goSet(SETS.findIndex(s=>s.l===l))},l),until=async(f,ms)=>{const t=Date.now();while(Date.now()-t<ms){if(await f())return Date.now()-t;await W(100)}return 0};
 const tap=p=>p.evaluate(()=>{openSettings();document.getElementById('rehBtn').click();document.getElementById('settings').close()});await nopop(dir);await tap(dir);await tap(s);await go('3');ok('follows the director',await until(async()=>await at(s)==='3',6000));
 // the phone's own met plays while the service goes
 await s.evaluate(()=>{window.CK=[];const c=click;click=function(t,k,v){CK.push(t);return c(t,k,v)};fcGo('met');metLoadRun('show',true);runFromSet(1)});await W(2500);S.set('down');await s.evaluate(()=>dispatchEvent(new Event('offline')));const a=await s.evaluate(()=>CK.length);await W(6000);const g=await s.evaluate(()=>({n:CK.length,live:!!metLive(),gap:CK.slice(3).map((t,i)=>t-CK[i+2]).filter(x=>x>0)}));ok('the met plays on',g.live&&g.n>a+5,g);ok('no click is missing or late',Math.max(...g.gap)-Math.min(...g.gap)<.02*3,[Math.min(...g.gap),Math.max(...g.gap)]);
 await s.evaluate(()=>{c2Stop();fcGo('drill');goSet(1)});await s.evaluate(()=>{openSettings()});ok('button gone for the student',await s.evaluate(()=>!document.getElementById('rehBtn').offsetParent));ok('music still opens',await (async()=>{await s.evaluate(()=>document.getElementById('settings').close());const r=await music(s);await mode(s,'drill');return r})());
 await go('5');await dir.evaluate(()=>openSettings());ok('and for the director',await until(()=>dir.evaluate(()=>!document.getElementById('rehBtn').offsetParent),9000));await dir.evaluate(()=>document.getElementById('settings').close());
 S.set('up');const ms=await until(async()=>await at(s)==='5',20000);ok('service back: follows again by itself ('+ms+' ms)',ms,await at(s));await s.evaluate(()=>openSettings());ok('the button is back, still on',await s.evaluate(()=>!!document.getElementById('rehBtn').offsetParent&&FCReh.on));ok('no page errors',!s.errs.length&&!dir.errs.length,[s.errs,dir.errs])},
// the director's own device
async director(S,br,dir,d,ok){const p=await phone(br,S,{fc_acct:acct,fc_show:d.show},{viewport:{width:852,height:393},screen:{width:393,height:852}});await p.goto(S.url+'/Rehearsal.html');await up(p);await fill(p,d.P).catch(async e=>{if(!/navigation/.test(e.message))throw e;await up(p);await fill(p,d.P)});/* it opens itself again once when the account has a newer save. On a slow computer that lands in the middle */await whole(p).catch(()=>W(4000));S.set('down');await p.goto(S.url+'/admin/');await W(1500);const tx=await p.evaluate(()=>document.body.innerText);ok('the opening screen, no signal',/\S/.test(tx),tx.slice(0,100));const ms=await open(p,S,'/Rehearsal.html');await W(1500);ok('director, no signal: ('+ms+' ms)',ms&&await drill(p),[p.errs,p.url()]);await p.evaluate(()=>{metLoadRun('show',true);fcGo('drill')});ok('music',await music(p));
 await p.evaluate(()=>{const S=JSON.parse(localStorage.getItem('fc_show'));S.sets[3].i='X';localStorage.setItem('fc_show',JSON.stringify(S));FCPub.press(true)});await W(1500);ok('PUBLISH waits',await p.evaluate(()=>FCPub.stat(0)[0])==='WAITING',await p.evaluate(()=>FCPub.stat(0)));
 S.set('hang');const m2=await open(p,S,'/Rehearsal.html',20000);ok('weak signal ('+m2+' ms)',m2>0&&m2<8000&&await p.evaluate(()=>!!JSON.parse(localStorage.getItem('fc_acct'))));ok('no page errors',!p.errs.length,p.errs)}
};

// the files that are saved on the phone, and the version number on everything
function list(ok){const sw=fs.readFileSync(root+'/sw.js','utf8'),F=eval('['+/const FILES=\[([\s\S]*?)\];/.exec(sw)[1]+']'),js=fs.readdirSync(root).filter(f=>/^fc-.*\.(js|woff2)$/.test(f)).map(f=>'/'+f),miss=js.filter(f=>!F.includes(f)),gone=F.filter(f=>!fs.existsSync(root+f+(f.endsWith('/')?'index.html':'')));
 ok('every script of the app is on the list of saved files (sw.js)',!miss.length,miss);ok('and everything on the list exists',!gone.length,gone);
 const odd=['/Rehearsal.html','/admin/index.html',...js.filter(f=>f.endsWith('.js'))].flatMap(f=>[...fs.readFileSync(root+f,'utf8').matchAll(/\/fc-[\w-]+\.js\?v=(\d+)/g)].filter(m=>+m[1]!==V).map(m=>f+': '+m[0]));ok('every script has version '+V,!odd.length,odd)}
(async()=>{const br=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),d=demo(root),todo=['list',...Object.keys(T)].filter(k=>!only||k===only);let bad=0;
 const one=async k=>{const out=[],ok=(n,c,x='')=>{if(!c)bad++;out.push((c?'ok   ':'FAIL ')+n+(c?'':'  '+JSON.stringify(x)))};
  if(k==='list')list(ok);else{const S=await site(root);try{const dir=await director(br,S,d);await T[k](S,br,dir,d,ok)}catch(e){ok('stopped: '+e.message.slice(0,300),false)}S.close()}console.log('== '+k+'\n'+out.join('\n'))};
 await Promise.all([1,2,3].map(async()=>{while(todo.length)await one(todo.shift())}));console.log(bad?bad+' FAILED':'ALL OK');await br.close();process.exit(bad?1:0)})();
