// Makes demo.js and demo-music/, the finished show the Demo opens. Takes about 5 minutes. Run it again after the analysis, the chains or PLAN change how they save:
//   node tools/make-demo.js "https://drive.google.com/drive/folders/..."
// It opens this copy of the app in a throwaway browser, RUNs the band's files the way a director does, answers most of the debrief, and adds sample chains, a rehearsal and to-dos through the app itself.
// Nothing that points back to the folder, its files or a person's email goes into demo.js.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const R=path.join(__dirname,'..'),LINK=process.argv[2]||'',SITE='https://darbybandscores.org',ANSWERED=21;   // the key that reads Drive only answers on the real address, so this copy is served under it
const T={html:'text/html',js:'text/javascript',mjs:'text/javascript',json:'application/json',woff2:'font/woff2',png:'image/png',webmanifest:'application/json'};
if(!/folders\//.test(LINK)){console.error('Give the link to the Google Drive folder.');process.exit(1)}
// demo-music/<page width>.bin and notes.bin: fc-music.js reads them
function writePages(P){const dir=path.join(R,'demo-music'),by={};for(const k in P)(by[k.split('|')[2]||'notes']=by[k.split('|')[2]||'notes']||[]).push(k);fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir);
 for(const w in by){const at={},bs=[];let n=0;for(const k of by[w]){const b=Buffer.from(P[k],'base64');at[k]=[n,b.length];n+=b.length;bs.push(b)}const h=Buffer.from(JSON.stringify(at)),l=Buffer.alloc(4);l.writeUInt32BE(h.length);fs.writeFileSync(path.join(dir,w+'.bin'),Buffer.concat([l,h,...bs]));console.log(`demo-music/${w}.bin: ${by[w].length} pieces, ${Math.round((n+h.length)/1024)} KB`)}}
(async()=>{const b=await chromium.launch();try{const c=await b.newContext({viewport:{width:1280,height:860},serviceWorkers:'block'});
await c.route(SITE+'/**',r=>{let p=new URL(r.request().url()).pathname;if(p.endsWith('/'))p+='index.html';const f=path.join(R,p);return fs.existsSync(f)?r.fulfill({path:f,contentType:T[f.split('.').pop()]||'application/octet-stream'}):r.fulfill({status:404,body:''})});
const p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>console.log('PAGE ERROR',e.message));
await p.goto(SITE+'/admin/#drive',{waitUntil:'domcontentloaded'});await p.fill('#flink',LINK);await p.click('[data-act=uselink]');await p.waitForSelector('text=YOUR FOLDER');
await p.evaluate(()=>go('c_analyze'));await p.click('[data-m=show]');await p.waitForSelector('#fcShow .it');
const B=t=>p.locator('#fcShow button',{hasText:t}).first().click();await B('Go through them');
for(let n=0;n<ANSWERED;){const q=await p.evaluate(()=>({h:document.querySelector('#fcShow small').textContent,g:(document.querySelector('#fcShow .gs b')||{}).textContent||'',o:[...document.querySelectorAll('#fcShow .o')].map(x=>[x.dataset.v,x.textContent])}));if(!/ of /.test(q.h))break;
 const m=/^My guess: (.*)/.exec(q.g),k=Math.max(0,q.o.findIndex(x=>m&&x[1].startsWith(m[1].slice(0,20))));if(!/^[*#?]$/.test(q.o[k][0]))await p.locator('#fcShow .o').nth(k).click();n++;await p.locator('#fcShow .ft button').first().click()}
if(await p.locator('#fcShow button',{hasText:'See the whole list'}).count())await B('See the whole list');
await B('Open the show');await p.waitForURL('**/Rehearsal.html*');await p.waitForFunction(()=>!document.getElementById('splash'));await p.waitForTimeout(2500);
// every page of the show's music, drawn by the app
const pg=await p.evaluate(async()=>{for(;;){const bad=await FCPages.ready(D.mus);if(bad.length)throw new Error('music pages: '+JSON.stringify(bad).slice(0,300));const l=await FCPages.list(D.mus);if(l.every(x=>x.here))return l.map(x=>x.id);await new Promise(r=>setTimeout(r,500))}});
const pages={};for(let i=0;i<pg.length;i+=40)Object.assign(pages,await p.evaluate(async l=>{const o={};for(const id of l){const b=await FCPages.zip(id);let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));o[id]=btoa(s)}return o},pg.slice(i,i+40)));
writePages(pages);
const o=await p.evaluate(()=>{
 const K=(id,name,n,d,a,b,bars,x)=>({id,name,ts:[n,d],a,b,bars,chg:'smooth',crv:'lin',...x}),ref=id=>({t:'ref',id}),C=(id,name,items)=>({id,name,items,v2:1});
 LIB.blocks.splice(0,999,K('b1','Breathing',4,4,72,72,8),K('b2','Long tones',4,4,84,84,8),K('b3','Scales up',4,4,96,120,8),K('b4','8 to 5s',4,4,120,120,8),K('b5','Box drill',4,4,132,132,4),K('b6','6/8 groove',6,8,112,112,8),K('b7','Push to 160',4,4,128,160,8,{crv:'late'}),K('b8','Settle',4,4,144,110,4,{crv:'s'}));
 CHS.list.splice(0,999,C('c1','Warm-up',[{t:'div',name:'Breathe'},ref('b1'),{t:'loop'},{t:'div',name:'Play'},ref('b2'),ref('b3')]),C('c2','Marching basics',[ref('b4'),{t:'stop',n:4},ref('b5'),ref('b5')]),C('c3','Part 3 tempo push',[ref('b7'),{t:'hold',n:4},ref('b8')]),C('c4','6/8 feel',[ref('b6'),{t:'loop'}]));CHS.sel=0;
 const t=Date.now(),cp=(i,id,k)=>({...JSON.parse(JSON.stringify(CHS.list[i])),id,reh:k});CHS.list.push(cp(0,'r1',t),cp(1,'r2',t+1));REH.day=rehDay();REH.shows.splice(0,99,{s:'p:'+PARTS[0],k:t+2},{s:'p:'+PARTS[2],k:t+3});rehSave();libSave();metLoadRun('show',true);save();
 BR.logo=DEF_LOGO;brSave();localStorage.setItem('fc_testver','paid');localStorage.setItem('fc_showopen','1');
 return {ls:Object.fromEntries(Object.entries(localStorage)),day:rehDay(),sets:SETS.length,people:P.length,open:debOpen().length,all:D.deb.length}});
const L=o.ls,td=(id,text,done,d)=>({id:'demo'+id,text,done:!!done,...(d==null?{}:{day:'DAY+'+d})});
L.fc_plan=JSON.stringify([td(1,'Trumpets: shorter notes at set 12',1,0),td(2,'Set 5: saxes climb over the desks, practice slow',0,0),td(3,'Guard flags late at set 28',0,0),td(4,'Clean the forms in Part 3',0,0),td(5,'Tubas watch spacing at set 13',1,0),td(6,'Battery: tempo push into set 27',0,2),td(7,'Woodwinds: tune the chord in Part 4',0,2),td(8,'Check the speaker feedback on the front sideline'),td(9,'Set 33: bigger steps, hit the spot on count 8'),td(10,'Ending: everyone holds still after set 57A')]);
L.fc_reh=L.fc_reh.split(o.day).join('DAY+0');['rm_gdrive','fcSetupTest','fc_acct','fc_sync','fc_drv','fc_showprev','rm_debnew','fc_setup'].forEach(k=>delete L[k]);
// the names of the files the show was read from
const sig=JSON.parse(L.fc_showans).sig;L.fc_showans=JSON.stringify({...JSON.parse(L.fc_showans),sig:'demo'});
if(L.fc_showsrc){const s=zlib.gunzipSync(Buffer.from(L.fc_showsrc,'base64')).toString();L.fc_showsrc=zlib.gzipSync(s.split(sig).join('demo'),{level:9}).toString('base64')}
const all=JSON.stringify(L)+(L.fc_showsrc?zlib.gunzipSync(Buffer.from(L.fc_showsrc,'base64')):''),ids=[...sig.split('|').map(x=>x.split('@')[0]),LINK.split('folders/')[1].split(/[?/]/)[0]],bad=ids.filter(x=>x&&all.includes(x));if(bad.length||/@[\w-]+\.(com|org|edu)/.test(all))throw new Error('something private is still in it: '+bad);
fs.writeFileSync(path.join(R,'demo.js'),`/* THE DEMO: a finished show, made by tools/make-demo.js. Only loaded while the Demo is open. What is changed in the Demo is kept apart from this (the SBX block in Rehearsal.html) */
window.DEMO_BASE=${JSON.stringify(L)};
// the sample rehearsal and to-dos are always for today and the days after
{const day=n=>{const x=new Date();x.setDate(x.getDate()+n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};['fc_plan','fc_reh'].forEach(k=>DEMO_BASE[k]=DEMO_BASE[k].replace(/DAY\\+(\\d+)/g,(m,n)=>day(+n)))}
`);console.log(`demo.js: ${o.sets} sets, ${o.people} people, debrief ${o.all-o.open} answered and ${o.open} open, ${Math.round(fs.statSync(path.join(R,'demo.js')).size/1024)} KB. Kept: ${Object.keys(L).join(' ')}`)}
catch(e){console.error('FAILED',e.message);process.exitCode=1}await b.close()})();
