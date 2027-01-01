/* ONE COMMON PLACE: a director's setup and show are saved to the server, so every device they sign in on has the same ones. A scrambled copy goes to SETUP > AppData in their Google Drive.
   Only for directors. Students never sign in, and the app doesn't even load this file unless someone has signed in on the device.
   Server: directors/<account>/std|sb/setup and show (Standard and the Sandbox are two separate shelves). The database rules let an account open only its own.
   Each of the two is saved whole and zipped, and the newest save wins. With no signal the device keeps its own copy and sends it later. */
window.FCSave=(()=>{
const KEY=FCK, CID='415613880947-j5kevutqhu88ujobbrfn6fhc1lsactka.apps.googleusercontent.com', APPID='415613880947';
const DOCS='projects/field-commander-caddf/databases/(default)/documents', FS='https://firestore.googleapis.com/v1/';
const PARTS={setup:['fcSetupTest','rm_brand','rm_gdrive','rm_yt','fc_sbdone'], show:['fc_show','fc_showans','fc_showsrc','rm_showed','rm_score','rm_rits','rm_added','rm_sections']};
const PNAMES=Object.keys(PARTS), PRE={std:'',sb:'sb:'}, MODE=SBX.on?'sb':'std', OF={};
for(const m in PRE) for(const p of PNAMES) PARTS[p].forEach(k=>OF[PRE[m]+k]=[m,p]);
const R=SBX.raw, rj=k=>{ try{ return JSON.parse(R.get(k)||'null'); }catch(e){ return null; } }, wj=(k,v)=>v?R.set(k,JSON.stringify(v)):R.del(k);
const DEV=matchMedia('(pointer:coarse)').matches?(Math.min(screen.width,screen.height)>=700?'tablet':'phone'):'computer';
let A=rj('fc_acct'), busy=false, again=false, timer=0, err='', touched=false, asked='', subs=[], bin=null;
const meta=()=>rj('fc_sync')||{}, tell=()=>subs.forEach(f=>{ try{ f(); }catch(e){ console.error(e); } });
const putMeta=(m,p,v)=>{ const x=meta(); (x[m]=x[m]||{})[p]=v; wj('fc_sync',x); };
const playingNow=()=>{ try{ return !!(playing||(typeof C2!=='undefined'&&C2.on)); }catch(e){ return false; } };   // nothing here runs while the metronome plays
['pointerdown','keydown'].forEach(n=>addEventListener(n,()=>touched=true,{capture:true,passive:true}));

/* ---------------- what this device has ---------------- */
// the setup page's own place (which screen is open) stays on each device
function snap(m,p){ const o={}; PARTS[p].forEach(k=>{ let v=R.get(PRE[m]+k); if(v!==null&&k==='fcSetupTest') try{ const s=JSON.parse(v); delete s.screen; v=JSON.stringify(s); }catch(e){} if(v!==null) o[k]=v; }); return o; }
const txt=o=>Object.keys(o).length?JSON.stringify(o):'';
function hash(s){ let a=0xdeadbeef, b=0x41c6ce57; for(let i=0;i<s.length;i++){ const c=s.charCodeAt(i); a=Math.imul(a^c,2654435761); b=Math.imul(b^c,1597334677); } return s?(b>>>0).toString(36)+(a>>>0).toString(36)+s.length.toString(36):'0'; }
function put(m,p,s){ const o=s?JSON.parse(s):{}; PARTS[p].forEach(k=>{ const n=PRE[m]+k; let v=o[k]; if(v===undefined){ if(k==='fc_show'&&R.get(n)) moved(m,n,''); R.del(n); return; }
    if(k==='fcSetupTest'){ const was=rj(n); v=JSON.stringify({...JSON.parse(v),screen:was&&was.screen||'p_welcome'}); } if(k==='fc_show'&&v!==R.get(n)) moved(m,n,v); R.set(n,v); }); }
// another show is about to take this one's place: what stays on this device (the rehearsal's list, the to-dos) moves over at the next open (showCarry in Rehearsal.html). A show the device never had opens the first-time way
function moved(m,n,v){ const D=rj(n); R.set(PRE[m]+'fc_showprev','!'+(D&&D.beats?JSON.stringify({title:D.title,files:1,sets:D.sets.map(s=>({l:s.l,s:s.s,c:s.c,...(s.mus?{mus:1}:{})})),beats:D.beats.map(b=>b.slice(0,4)),rits:D.rits.map(r=>r.a)}):'app')); if(v&&!D) R.set(PRE[m]+'fc_showopen','1'); }
// every save the app makes goes through here, so a change is noticed when it happens
{ const P=Storage.prototype, s=P.setItem, d=P.removeItem, pre=SBX.on?'sb:':''; const note=(st,k)=>{ const w=st===localStorage&&OF[pre+k]; if(w&&A&&A.ready) changed(w[0],w[1]); };
  P.setItem=function(k,v){ s.call(this,k,v); note(this,k); }; P.removeItem=function(k){ d.call(this,k); note(this,k); }; }
function changed(m,p){ const x=(meta()[m]||{})[p]||{}; putMeta(m,p,{...x,c:Date.now()}); clearTimeout(timer); timer=setTimeout(()=>sync(m),2500); }

/* ---------------- zip and letters ---------------- */
const pipe=async(b,T)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(T)).arrayBuffer());
const zip=s=>pipe(new TextEncoder().encode(s),new CompressionStream('gzip')), unzip=async b=>new TextDecoder().decode(await pipe(b,new DecompressionStream('gzip')));
const b64=b=>{ let s=''; for(let i=0;i<b.length;i+=32768) s+=String.fromCharCode.apply(null,b.subarray(i,i+32768)); return btoa(s); }, un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const rnd=n=>b64(crypto.getRandomValues(new Uint8Array(n))).replace(/[^\w]/g,'');

/* ---------------- who it is: a whole-page Google sign-in (a pop-up doesn't work in an app on the iPhone's home screen) ---------------- */
async function call(u,o){ let r; try{ r=await fetch(u,o); }catch(e){ throw Object.assign(new Error('No internet right now.'),{net:true}); } const t=await r.text(); let j={}; try{ j=JSON.parse(t); }catch(e){}
  if(!r.ok){ const e=(Array.isArray(j)?j[0]:j).error||{}; throw Object.assign(new Error((e.message||'The server said no')+' ('+r.status+')'),{code:r.status,why:String(e.message||e||'')}); } return j; }
const J=b=>({method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});
async function signIn(){ const n=rnd(24), st=rnd(18); wj('fc_signin',{n,st,t:Date.now()}); const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(n)))].map(x=>x.toString(16).padStart(2,'0')).join('');
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:CID,redirect_uri:location.origin+'/admin/',response_type:'id_token',scope:'openid email profile',nonce:h,state:st,prompt:'select_account'})); }
// back from Google: the answer is behind the # in the address. It is taken out of the address at once
if(/^#.*\bstate=/.test(location.hash)){ const q=new URLSearchParams(location.hash.slice(1)), w=rj('fc_signin'); R.del('fc_signin'); history.replaceState(null,'',location.pathname+'#signin');
  if(!w||w.st!==q.get('state')||Date.now()-w.t>9e5) err='That sign-in didn’t finish. Try again.'; else if(q.get('id_token')) bin={tok:q.get('id_token'),n:w.n}; else err=q.get('error')==='access_denied'?'':'Google didn’t finish the sign-in ('+(q.get('error')||'no answer')+').'; }
async function finish(){ if(!bin) return false; const b=bin; bin=null; try{ const j=await call('https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key='+KEY,J({postBody:new URLSearchParams({id_token:b.tok,providerId:'google.com',nonce:b.n}).toString(),requestUri:location.origin,returnSecureToken:true,returnIdpCredential:true}));
    if(!A||A.uid!==j.localId) R.del('fc_sync'); const same=A&&A.uid===j.localId; A={...(same?{ready:A.ready,drv:A.drv}:{}),uid:j.localId,email:j.email||'',r:j.refreshToken,t:j.idToken,x:Date.now()+(+j.expiresIn-120)*1000}; wj('fc_acct',A); err=''; return true; }catch(e){ err='The sign-in didn’t work. '+e.message; return false; } }
async function pass(){ if(Date.now()<A.x) return A.t; try{ const j=await call('https://securetoken.googleapis.com/v1/token?key='+KEY,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:A.r})});
    A={...A,r:j.refresh_token,t:j.id_token,x:Date.now()+(+j.expires_in-120)*1000}; wj('fc_acct',A); return A.t; }
  catch(e){ if(/TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN/.test(e.why||'')) throw Object.assign(new Error('Sign in again to keep saving.'),{out:true}); throw e; } }
function signOut(){ A=null; R.del('fc_acct'); R.del('fc_sync'); R.del('fc_drv',sessionStorage); err=''; tell(); }

/* ---------------- the server ---------------- */
const at=(m,p)=>`${DOCS}/directors/${A.uid}/${m}/${p}`, fv=(d,k)=>{ const v=d.fields&&d.fields[k]; return v?v.stringValue!==undefined?v.stringValue:v.integerValue!==undefined?+v.integerValue:v.bytesValue||'':undefined; };
const auth=async o=>({...o,headers:{...o.headers,authorization:'Bearer '+await pass()}});
async function read(names,fields){ const j=await call(FS+DOCS+':batchGet',await auth(J({documents:names,...(fields?{mask:{fieldPaths:fields}}:{})}))), o={}; (Array.isArray(j)?j:[j]).forEach(x=>{ if(x.found) o[x.found.name]=x.found; }); return o; }
async function write(name,fields,pre){ const j=await call(FS+DOCS+':commit',await auth(J({writes:[{update:{name,fields},...(pre?{currentDocument:pre}:{})}]}))); return j.writeResults[0].updateTime||j.commitTime; }
const HEAD=['t','by','h','n'];
const headOf=d=>d&&{u:d.updateTime,t:fv(d,'t'),by:fv(d,'by'),h:fv(d,'h'),n:fv(d,'n')};
async function push(m,p,s,h,r,c){ const z=s?await zip(s):new Uint8Array(0); if(z.length>1e6) throw new Error('This show is too big to save (over 1 MB zipped).');
  const t=c||Date.now(), u=await write(at(m,p),{z:{bytesValue:b64(z)},t:{integerValue:String(t)},by:{stringValue:DEV},h:{stringValue:h},n:{stringValue:about(m,p)}},r?{updateTime:r.u}:{exists:false});
  const now=(meta()[m]||{})[p]||{}; putMeta(m,p,{h,u,t,by:DEV,...(now.c&&now.c!==c?{c:now.c}:{})}); drvDue(m); }
async function pull(m,p){ const n=at(m,p), d=(await read([n]))[n]; if(!d) return; const z=fv(d,'z'), s=z?await unzip(un64(z)):''; return {s,...headOf(d)}; }
function take(m,p,x){ put(m,p,x.s); putMeta(m,p,{h:hash(txt(snap(m,p))),u:x.u,t:x.t,by:x.by}); }
// what the "Your show is here" page says, saved beside the data so the page doesn't have to open the whole show
function about(m,p){ const g=k=>rj(PRE[m]+k)||{}; if(p==='show'){ const D=rj(PRE[m]+'fc_show'); return D?JSON.stringify({show:D.name||D.title||'',sets:D.sets.length,people:D.perf.length}):''; }
  const s=g('fcSetupTest'), b=g('rm_brand'), d=g('rm_gdrive'); return JSON.stringify({band:b.name||s.band||s.school||'',logo:(b.logo||s.logo||'').length<60000?b.logo||s.logo||'':'',drive:d.name||(s.folder&&s.folder.name)||''}); }

// look at the server and put the two sides together. Only one runs at a time
async function sync(m){ m=m||MODE; if(!A||!A.ready) return; if(busy){ again=true; return; } if(playingNow()){ clearTimeout(timer); timer=setTimeout(()=>sync(m),4000); return; }
  busy=true; let reload=false, ask=null; tell();
  try{ for(let go=0;go<3;go++){ let clash=false; const got=await read(PNAMES.map(p=>at(m,p)),HEAD);
      for(const p of PNAMES){ const r=headOf(got[at(m,p)]), x=(meta()[m]||{})[p]||{}, s=txt(snap(m,p)), h=hash(s), mine=x.h===undefined?!!s:h!==x.h, theirs=!!r&&r.u!==x.u;
        if(r&&r.h===h){ if(theirs||x.c) putMeta(m,p,{h,u:r.u,t:r.t,by:r.by}); continue; }
        if(!mine&&!theirs){ if(x.c){ const {c,...y}=x; putMeta(m,p,y); } continue; }
        if(mine&&(!theirs||(x.c||0)>r.t)){ try{ await push(m,p,s,h,r,x.c); }catch(e){ if([400,404,409,412].includes(e.code)&&!/API key/i.test(e.why)) clash=true; else throw e; } continue; }
        if(m!==MODE){ take(m,p,await pull(m,p)); continue; }
        if(touched||playingNow()){ if(asked!==r.u) ask=r; continue; }   // someone is using the page: ask before changing it under them
        const y=await pull(m,p); if(y){ take(m,p,y); reload=true; } }
      if(!clash) break; }
    err=''; }
  catch(e){ err=e.net?'':e.out?e.message:'Couldn’t save to your account. '+e.message; if(!e.net) console.error(e); off=!!e.net; busy=false; tell(); return; }
  busy=false; off=false; if(reload){ location.reload(); return; } tell(); if(again){ again=false; sync(m); } else drvGo(); scoreUp().catch(e=>{ if(!e.net) console.error(e); });
  if(ask){ asked=ask.u; if(await FCLook.yes(`There’s a newer save from your ${ask.by}. Open it here?`,'Open it')){ for(const p of PNAMES){ const r=headOf((await read([at(m,p)],HEAD))[at(m,p)]), x=(meta()[m]||{})[p]||{}; if(r&&r.u!==x.u) take(m,p,await pull(m,p)); } location.reload(); } } }
let off=false;
/* THE SCORE FILES the sheet music is drawn from (fc-pages.js): kept once, by their own number (made from the file, so it never changes), at directors/<account>/scores/<number>. Another device gets them from here and draws its own pages */
const scAt=h=>`${DOCS}/directors/${A.uid}/scores/${h}`, scIn=m=>{ const D=rj(PRE[m]+'fc_show'); return D&&D.mus?D.mus.mv.filter(Boolean).map(s=>s.h):[]; };
async function scoreUp(){ if(!window.FCPages||!A) return; const up=new Set(rj('fc_scup_'+A.uid)||[]); for(const h of scIn(MODE)){ if(up.has(h)||playingNow()) continue; const b=await FCPages.xml(h); if(!b||b.length>1e6) continue; try{ await write(scAt(h),{z:{bytesValue:b64(b)}},{exists:false}); }catch(e){ if(![409,412,400].includes(e.code)) throw e; } up.add(h); wj('fc_scup_'+A.uid,[...up]); } }
async function score(h){ if(!A||!A.ready) return null; const n=scAt(h), d=(await read([n]))[n], z=d&&fv(d,'z'); return z?un64(z):null; }
async function scoreGone(l){ const std=new Set(scIn('std')), g=l.filter(h=>!std.has(h)); for(const h of g) await call(FS+DOCS+':commit',await auth(J({writes:[{delete:scAt(h)}]}))); if(g.length) wj('fc_scup_'+A.uid,(rj('fc_scup_'+A.uid)||[]).filter(h=>!g.includes(h))); }

/* ---------------- the first time on a device ---------------- */
// what the account has: the newest of Standard and the Sandbox, or null if nothing is saved yet
async function find(){ const all=[]; for(const m in PRE) PNAMES.forEach(p=>all.push([m,p,at(m,p)])); const got=await read(all.map(a=>a[2]),HEAD), o={};
  all.forEach(([m,p,n])=>{ const r=headOf(got[n]); if(r&&r.h!=='0') (o[m]=o[m]||{})[p]=r; });
  const j=x=>{ try{ return JSON.parse(x&&x.n||'{}'); }catch(e){ return {}; } }, ms=Object.keys(o).filter(m=>o[m].show&&j(o[m].show).sets||j(o[m].setup).drive); if(!ms.length) return null; const last=m=>Math.max(...Object.values(o[m]).map(r=>r.t)), m=ms.sort((a,b)=>last(b)-last(a))[0];
  const by=Object.values(o[m]).sort((a,b)=>b.t-a.t)[0].by; return {mode:m,t:last(m),by,...j(o[m].setup),...j(o[m].show)}; }
const ready=()=>{ A.ready=true; wj('fc_acct',A); };
const has=m=>PNAMES.some(p=>p==='show'?R.get(PRE[m]+'fc_show'):rj(PRE[m]+'rm_gdrive')||(rj(PRE[m]+'fcSetupTest')||{}).folder||(rj(PRE[m]+'fcSetupTest')||{}).saved);
// nothing on the server: this device's own work is the first save
async function first(){ ready(); for(const m in PRE) if(has(m)) await sync(m); if(err) throw new Error(err); }
// take everything the account has; what this device had before is replaced
async function open(f){ if(A.ready){ for(const m in PRE) await sync(m); } else { const got=[]; for(const m in PRE) for(const p of PNAMES){ const x=await pull(m,p); if(x) got.push([m,p,x]); } got.forEach(([m,p,x])=>take(m,p,x)); ready(); }
  R.set(PRE[f.mode]+'fc_testver','paid'); if(f.mode==='sb') R.set('sb:fc_sbdone','1'); SBX.pick(f.mode==='sb'); sessionStorage.removeItem('fc_metonly'); location.replace('/Rehearsal.html'); }
// the Sandbox's START OVER: its shelf on the server is emptied too, or the next look would bring the old band back
async function over(){ if(!A||!A.ready) return; await scoreGone(scIn('sb')).catch(e=>console.error(e)); const c=Date.now(); PNAMES.forEach(p=>putMeta('sb',p,{...(meta().sb||{})[p],c})); for(const p of PNAMES){ const n=at('sb',p), r=headOf((await read([n],HEAD))[n]); if(r) await push('sb',p,'','0',r,c); } }

/* ---------------- the copy in Google Drive: SETUP > AppData, scrambled with a key only the account can open ---------------- */
let D=null, dt=0, drvErr=''; const DN=()=>`${DOCS}/directors/${A.uid}/private/drive`;
const drvPass=()=>{ try{ const t=JSON.parse(R.get('fc_drv',sessionStorage)||'null'); return t&&t.uid===A.uid&&Date.now()<t.x?t.t:''; }catch(e){ return ''; } };
const lib=s=>new Promise((ok,no)=>{ if(document.querySelector(`script[src="${s}"]`)) return ok(); const e=document.createElement('script'); e.src=s; e.onload=ok; e.onerror=()=>{ e.remove(); no(new Error('Couldn’t reach Google.')); }; document.head.appendChild(e); });
const drvLib=()=>Promise.all([lib('https://accounts.google.com/gsi/client'),lib('https://apis.google.com/js/api.js')]);
const drvAsk=()=>new Promise((ok,no)=>{ google.accounts.oauth2.initTokenClient({client_id:CID,scope:'https://www.googleapis.com/auth/drive.file',login_hint:A.email,prompt:D&&D.id?'':undefined,
    callback:r=>{ if(r.error||!r.access_token||!google.accounts.oauth2.hasGrantedAllScopes(r,'https://www.googleapis.com/auth/drive.file')) return no(new Error('Google Drive wasn’t allowed.')); R.set('fc_drv',JSON.stringify({uid:A.uid,t:r.access_token,x:Date.now()+(r.expires_in-60)*1000}),sessionStorage); ok(r.access_token); },
    error_callback:e=>no(new Error(e&&e.type==='popup_failed_to_open'?'The browser blocked Google’s window. Allow pop-ups for this site, then try again.':'Google’s window was closed.'))}).requestAccessToken(); });
async function drvLoad(){ const n=DN(), d=(await read([n]))[n]; D=d?JSON.parse(fv(d,'j')||'{}'):{}; if(D.id){ A.drv=1; wj('fc_acct',A); } return D; }
const drvKeep=()=>write(DN(),{j:{stringValue:JSON.stringify(D)}});
const gd=(u,o,t)=>call('https://www.googleapis.com/'+u,{...o,headers:{...(o&&o.headers),authorization:'Bearer '+t}});
// choose the folder once. If the band folder already has SETUP > AppData that is the one shown; if not, pick the band folder and the app makes it
function choose(t,dir){ return new Promise((ok,no)=>gapi.load('picker',()=>{ const P=google.picker, v=new P.DocsView(P.ViewId.FOLDERS).setIncludeFolders(true).setSelectFolderEnabled(true).setMimeTypes(GD_FOLDER); if(dir) v.setParent(dir);
    new P.PickerBuilder().setAppId(APPID).setDeveloperKey(KEY).setOAuthToken(t).setOrigin(location.origin).setTitle(dir?'Choose AppData':'Choose your band’s folder').addView(v).setCallback(r=>{ if(r.action===P.Action.PICKED) ok({id:r.docs[0].id,name:r.docs[0].name}); else if(r.action===P.Action.CANCEL) no(new Error('No folder was chosen.')); }).build().setVisible(true); })); }
async function drvOn(folder){ drvErr=''; try{ await drvLib(); const t=drvPass()||await drvAsk(); if(!D) await drvLoad(); let setup=null, app=null; const isF=(n,l)=>l.find(f=>f.mimeType===GD_FOLDER&&f.name.trim().toLowerCase()===n);
      try{ setup=isF('setup',await gdKids(folder.id)); if(setup) app=isF('appdata',await gdKids(setup.id)); }catch(e){}
      let to=await choose(t,app?setup.id:''); if(to.name.trim().toLowerCase()!=='appdata'){ const mk=(name,up)=>gd('drive/v3/files?fields=id,name&supportsAllDrives=true',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name,mimeType:GD_FOLDER,parents:[up]})},t); to=await mk('AppData',/^setup$/i.test(to.name.trim())?to.id:(await mk('SETUP',to.id)).id); }
      D={...D,id:to.id,band:folder.name,files:D.id===to.id?D.files||{}:{},key:D.key||b64(crypto.getRandomValues(new Uint8Array(32))),at:D.at||{}}; await drvKeep(); A.drv=1; wj('fc_acct',A); for(const m in PRE) if(has(m)) await drvSave(m,t); }
  catch(e){ drvErr=e.message; console.error(e); } tell(); return !drvErr; }
const aes=()=>crypto.subtle.importKey('raw',un64(D.key),'AES-GCM',false,['encrypt','decrypt']);
async function drvSave(m,t){ const iv=crypto.getRandomValues(new Uint8Array(12)), body=await zip(JSON.stringify({v:1,m,t:Date.now(),setup:snap(m,'setup'),show:snap(m,'show')})), c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aes(),body)), blob=new Blob([iv,c],{type:'application/octet-stream'});
  const id=(D.files||{})[m]; let r=null; if(id) try{ r=await gd(`upload/drive/v3/files/${id}?uploadType=media&supportsAllDrives=true&fields=id`,{method:'PATCH',headers:{'content-type':'application/octet-stream'},body:blob},t); }catch(e){ if(e.code!==404) throw e; }
  if(!r){ const fd=new FormData(); fd.append('metadata',new Blob([JSON.stringify({name:`Field Commander ${m==='sb'?'Sandbox':'setup and show'}.fcdata`,parents:[D.id]})],{type:'application/json'})); fd.append('file',blob); r=await gd('upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id',{method:'POST',body:fd},t); }
  D.files={...D.files,[m]:r.id}; D.at={...D.at,[m]:Date.now()}; await drvKeep(); const x=meta(); if(x.drv) delete x.drv[m]; wj('fc_sync',x); }
// a save on the server makes the Drive copy due. It is written by itself while Google's pass lasts (about an hour), and after that at the next tap on UPDATE THE COPY
function drvDue(m){ const x=meta(); (x.drv=x.drv||{})[m]=1; wj('fc_sync',x); }
async function drvGo(ask){ if(!A||!A.ready||!A.drv) return; const due=Object.keys(meta().drv||{}).filter(has); if(!due.length) return; drvErr=''; try{ if(!D) await drvLoad(); if(!D.id) return; if(ask&&!drvPass()){ await drvLib(); await drvAsk(); } const t=drvPass(); if(!t) return tell(); for(const m of due) await drvSave(m,t); }catch(e){ if(e.code===401) R.del('fc_drv',sessionStorage); drvErr=e.net?'':e.message; } tell(); }
// open the copy again (no button for this yet)
async function drvRead(m){ if(!D) await drvLoad(); const t=drvPass()||(await drvLib(),await drvAsk()); const r=await fetch(`https://www.googleapis.com/drive/v3/files/${D.files[m]}?alt=media`,{headers:{authorization:'Bearer '+t}}); if(!r.ok) throw new Error('Drive said no ('+r.status+')'); const b=new Uint8Array(await r.arrayBuffer());
  return JSON.parse(await unzip(new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},await aes(),b.subarray(12))))); }

const begin=()=>setTimeout(()=>{ sync(); if(A&&A.drv&&!D) drvLoad().then(tell,()=>{}); },600);
if(A&&A.ready){ document.readyState==='complete'?begin():addEventListener('load',begin); document.addEventListener('visibilitychange',()=>{ if(!document.hidden) sync(); }); addEventListener('online',()=>sync()); }
return {signIn,finish,find,first,open,signOut,sync,over,score,drvOn,drvRead,drvUpdate:()=>drvGo(true), drvLib,
  // before leaving the page with a new show: get Google's pass while there is a tap to ask with
  async drvPrep(){ if(A&&A.ready&&A.drv&&!drvPass()) try{ await drvLib(); await drvAsk(); }catch(e){} }, mine:()=>Object.keys(PRE).some(has), dev:DEV, watch:f=>subs.push(f),get bin(){ return !!bin; },get err(){ return err; },get on(){ return !!A; },get ready(){ return !!(A&&A.ready); },get email(){ return A?A.email:''; },
  // what the status lines say
  get state(){ const x=meta()[MODE]||{}, t=Math.max(0,...PNAMES.map(p=>x[p]&&x[p].t||0)), due=PNAMES.some(p=>x[p]&&x[p].c); return {busy,err,off,due,t,drive:!!(A&&A.drv),drvErr,drvAt:D&&D.at&&D.at[MODE]||0,drvDue:!!(meta().drv||{})[MODE]}; }}; })();
