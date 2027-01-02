/* ONE COMMON PLACE: a director's setup and show are saved to the server, so every device they sign in on has the same ones. A full, scrambled backup goes to SETUP > AppData in the show's own Google Drive folder, and can be put back from there.
   Only for directors. Students never sign in, and the app doesn't even load this file unless someone has signed in on the device.
   Server: directors/<account>/std/setup, show and work. (directors/<account>/sb holds what was made in the Sandbox, which went away in v142. It is left as it is.) The database rules let an account open only its own.
   The device always saves first. With no signal it keeps its own copy and sends it later. Changed on two devices: the two are put together piece by piece. */
window.FCSave=(()=>{
const KEY=FCK, CID='415613880947-j5kevutqhu88ujobbrfn6fhc1lsactka.apps.googleusercontent.com', APPID='415613880947';
const DOCS='projects/field-commander-caddf/databases/(default)/documents', FS='https://firestore.googleapis.com/v1/';
const PARTS={setup:['fcSetupTest','rm_brand','rm_gdrive','rm_yt'], show:['fc_show','fc_showans','fc_showsrc','fc_ai','rm_showed','rm_score','rm_rits','rm_added','rm_sections']};
const PNAMES=Object.keys(PARTS), PRE={std:''}, MODE='std', OF={};
for(const m in PRE) for(const p of PNAMES) PARTS[p].forEach(k=>OF[PRE[m]+k]=[m,p]);
const R=SBX.raw, rj=k=>{ try{ return JSON.parse(R.get(k)||'null'); }catch(e){ return null; } }, wj=(k,v)=>v?R.set(k,JSON.stringify(v)):R.del(k);
const DEV=matchMedia('(pointer:coarse)').matches?(Math.min(screen.width,screen.height)>=700?'tablet':'phone'):'computer';
let A=rj('fc_acct'), busy=false, again=false, timer=0, err='', touched=false, asked='', subs=[], bin=null;
const meta=()=>rj('fc_sync')||{}, tell=()=>subs.forEach(f=>{ try{ f(); }catch(e){ console.error(e); } });
const putMeta=(m,p,v)=>{ const x=meta(); (x[m]=x[m]||{})[p]=v; wj('fc_sync',x); };
const playingNow=()=>{ try{ return !!(playing||testing||(typeof C2!=='undefined'&&C2.on)); }catch(e){ return false; } };   // nothing here runs while the metronome plays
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
{ const P=Storage.prototype, s=P.setItem, d=P.removeItem, note=(st,k)=>{ const w=!quiet&&st===localStorage&&OF[k]; if(w&&A&&A.ready) changed(w[0],w[1]); };
  P.setItem=function(k,v){ s.call(this,k,v); note(this,k); }; P.removeItem=function(k){ d.call(this,k); note(this,k); }; }
function changed(m,p){ const x=(meta()[m]||{})[p]||{}; putMeta(m,p,{...x,c:Date.now()}); clearTimeout(timer); timer=setTimeout(()=>{ if(playingNow()) return later(m,4000); try{ if(!busy&&nothing(m)) return tell(); }catch(e){ console.warn(e); } sync(m); },2500); }

/* ---------------- zip and letters ---------------- */
const pipe=async(b,T)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(T)).arrayBuffer());
const zip=s=>pipe(new TextEncoder().encode(s),new CompressionStream('gzip')), unzip=async b=>new TextDecoder().decode(await pipe(b,new DecompressionStream('gzip')));
const b64=b=>{ let s=''; for(let i=0;i<b.length;i+=32768) s+=String.fromCharCode.apply(null,b.subarray(i,i+32768)); return btoa(s); }, un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const rnd=n=>b64(crypto.getRandomValues(new Uint8Array(n))).replace(/[^\w]/g,'');

/* ---------------- who it is: a whole-page Google sign-in (a pop-up doesn't work in an app on the iPhone's home screen) ---------------- */
async function call(u,o){ const a=new AbortController(), q=/www\.googleapis\.com/.test(u)?0:setTimeout(()=>a.abort(),60000); let r, t; try{ r=await fetch(u,{...o,signal:a.signal}); t=await r.text(); }catch(e){ throw Object.assign(new Error('No internet right now.'),{net:true}); }finally{ clearTimeout(q); }   // a weak signal that never answers counts as none (not for Drive: a recording can take long)
  let j={}; try{ j=JSON.parse(t); }catch(e){}
  if(!r.ok){ const e=(Array.isArray(j)?j[0]:j).error||{}; throw Object.assign(new Error((e.message||'The server said no')+' ('+r.status+')'),{code:r.status,why:String(e.message||e||'')}); } return j; }
const J=b=>({method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});
async function signIn(){ const n=rnd(24), st=rnd(18); wj('fc_signin',{n,st,t:Date.now()}); const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(n)))].map(x=>x.toString(16).padStart(2,'0')).join('');
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:CID,redirect_uri:location.origin+'/admin/',response_type:'id_token',scope:'openid email profile',nonce:h,state:st,prompt:'select_account'})); }
// back from Google: the answer is behind the # in the address. It is taken out of the address at once
if(/^#.*\bstate=/.test(location.hash)){ const q=new URLSearchParams(location.hash.slice(1)), w=rj('fc_signin'); R.del('fc_signin'); history.replaceState(null,'',location.pathname+'#signin');
  if(!w||w.st!==q.get('state')||Date.now()-w.t>9e5) err='That sign-in didn’t finish. Try again.'; else if(q.get('id_token')) bin={tok:q.get('id_token'),n:w.n}; else err=q.get('error')==='access_denied'?'':'Google didn’t finish the sign-in ('+(q.get('error')||'no answer')+').'; }
async function finish(){ if(!bin) return false; const b=bin; bin=null; try{ const j=await call('https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key='+KEY,J({postBody:new URLSearchParams({id_token:b.tok,providerId:'google.com',nonce:b.n}).toString(),requestUri:location.origin,returnSecureToken:true,returnIdpCredential:true}));
    if(!A||A.uid!==j.localId){ R.del('fc_sync'); ['std','sb'].forEach(m=>{ R.del('fc_base:'+m); R.del('fc_pend:'+m); }); } const same=A&&A.uid===j.localId; A={...(same?{ready:A.ready,drv:A.drv}:{}),uid:j.localId,email:j.email||'',r:j.refreshToken,t:j.idToken,x:Date.now()+(+j.expiresIn-120)*1000}; wj('fc_acct',A); err=''; return true; }catch(e){ err='The sign-in didn’t work. '+e.message; return false; } }
async function pass(){ if(Date.now()<A.x) return A.t; try{ const j=await call('https://securetoken.googleapis.com/v1/token?key='+KEY,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:A.r})});
    A={...A,r:j.refresh_token,t:j.id_token,x:Date.now()+(+j.expires_in-120)*1000}; wj('fc_acct',A); return A.t; }
  catch(e){ if(/TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN/.test(e.why||'')) throw Object.assign(new Error('Sign in again to keep saving.'),{out:true}); throw e; } }
function signOut(){ A=null; R.del('fc_acct'); R.del('fc_sync'); R.del('fc_drv',sessionStorage); ['std','sb'].forEach(m=>{ R.del('fc_base:'+m); R.del('fc_pend:'+m); }); err=''; tell(); }

/* ---------------- the server ---------------- */
const at=(m,p)=>`${DOCS}/directors/${A.uid}/${m}/${p}`, fv=(d,k)=>{ const v=d.fields&&d.fields[k]; return v?v.stringValue!==undefined?v.stringValue:v.integerValue!==undefined?+v.integerValue:v.bytesValue||'':undefined; };
const auth=async o=>({...o,headers:{...o.headers,authorization:'Bearer '+await pass()}});
async function read(names,fields){ const j=await call(FS+DOCS+':batchGet',await auth(J({documents:names,...(fields?{mask:{fieldPaths:fields}}:{})}))), o={}; (Array.isArray(j)?j:[j]).forEach(x=>{ if(x.found) o[x.found.name]=x.found; }); return o; }
async function write(name,fields,pre){ const j=await call(FS+DOCS+':commit',await auth(J({writes:[{update:{name,fields},...(pre?{currentDocument:pre}:{})}]}))); return j.writeResults[0].updateTime||j.commitTime; }
const HEAD=['t','by','h','n','e'];
const headOf=d=>d&&{u:d.updateTime,t:fv(d,'t'),by:fv(d,'by'),h:fv(d,'h'),n:fv(d,'n'),e:+fv(d,'e')||0};
async function push(m,p,s,h,r,c){ const z=s?await zip(s):new Uint8Array(0); if(z.length>1e6) throw new Error('This show is too big to save (over 1 MB zipped).');
  const t=c||Date.now(), u=await write(at(m,p),{z:{bytesValue:b64(z)},t:{integerValue:String(t)},by:{stringValue:DEV},h:{stringValue:h},n:{stringValue:about(m,p)}},r?{updateTime:r.u}:{exists:false});
  const now=(meta()[m]||{})[p]||{}; putMeta(m,p,{h,u,t,by:DEV,...(now.c&&now.c!==c?{c:now.c}:{})}); baseNote(m,p); }
async function pull(m,p){ const n=at(m,p), d=(await read([n]))[n]; if(!d) return; const z=fv(d,'z'), s=z?await unzip(un64(z)):''; return {s,...headOf(d)}; }
function take(m,p,x){ put(m,p,x.s); putMeta(m,p,{h:hash(txt(snap(m,p))),u:x.u,t:x.t,by:x.by}); baseNote(m,p); }
// what the "Your show is here" page says, saved beside the data so the page doesn't have to open the whole show
function about(m,p,o){ const q=k=>{ if(!o) return rj(PRE[m]+k); try{ return JSON.parse(o[k]||'null'); }catch(e){ return null; } }, g=k=>q(k)||{}; if(p==='show'){ const D=q('fc_show'); return D?JSON.stringify({show:D.name||D.title||'',sets:D.sets.length,people:D.perf.length}):''; }
  const s=g('fcSetupTest'), b=g('rm_brand'), d=g('rm_gdrive'); return JSON.stringify({band:b.name||s.band||s.school||'',logo:(b.logo||s.logo||'').length<60000?b.logo||s.logo||'':'',drive:d.name||(s.folder&&s.folder.name)||''}); }

// look at the server and put the two sides together. Only one runs at a time
async function sync(m){ m=m||MODE; if(!A||!A.ready) return; if(busy){ again=true; return; } if(playingNow()){ later(m,4000); return; }
  busy=true; let reload=false, ask=null, wait=false, behind=false; tell();
  try{ for(let go=0;go<3;go++){ let clash=false; const got=await read([...PNAMES,'work'].map(p=>at(m,p)),HEAD), wr=headOf(got[at(m,'work')]), w=(meta()[m]||{}).work||{}, lost=e=>[400,404,409,412].includes(e.code)&&!/API key/i.test(e.why);
      if(w.clr){ try{ const I=setsNow(), o=await workWrite(m,I,{},w.e,wr), y=(meta()[m]||{}).work; baseSet(m,{i:I,t:{},g:{}}); delete y.clr; putMeta(m,'work',{...y,...o}); }catch(e){ if(!lost(e)) throw e; } continue; }
      // START OVER was pressed on another device since this one last looked. A device that only joins now just notes when that was
      if(wr&&wr.e&&wr.e!==(w.e||0)){ const y=meta()[m]||{}; if(w.e!==undefined||w.u||y.setup||y.show){ if(playingNow()||isRemote()){ wait=true; break; } await wiped(wr.e,(headOf(got[at(m,'show')])||{h:'0'}).h!=='0'); return; } putMeta(m,'work',{...w,e:wr.e}); }
      for(const p of PNAMES){ const r=headOf(got[at(m,p)]), x=(meta()[m]||{})[p]||{}, s=txt(snap(m,p)), h=hash(s), mine=x.h===undefined?!!s:h!==x.h, theirs=!!r&&r.u!==x.u;
        if(r&&r.h===h){ if(theirs||x.c) putMeta(m,p,{h,u:r.u,t:r.t,by:r.by}); if(!baseOf(m)['_'+p]||theirs) baseNote(m,p); continue; }
        if(!mine&&!theirs){ if(x.c){ const {c,...y}=x; putMeta(m,p,y); } if(!baseOf(m)['_'+p]) baseNote(m,p); continue; }
        if(mine&&!theirs){ try{ await push(m,p,s,h,r,x.c); }catch(e){ if(lost(e)) clash=true; else throw e; } continue; }
        // a newer one on the server. If someone is using the page, ask before changing it under them
        if(m===MODE&&(touched||playingNow())){ if(asked!==r.u) ask=r; behind=true; continue; }
        const y=await bring(m,p); if(y==='wait') wait=true; else if(y&&m===MODE) reload=true; }
      if(!clash&&!reload&&!behind&&!wait&&m===MODE&&here()) try{ if(await workSync(wr)==='wait') wait=true; }catch(e){ if(lost(e)) clash=true; else throw e; }
      if(!clash) break; }
    err=''; }
  catch(e){ err=e.net?'':e.out?e.message:'Couldn’t save to your account. '+e.message; if(!e.net) console.error(e); off=!!e.net; busy=false; tell(); return; }
  busy=false; off=false; if(reload){ leaving=true; location.reload(); return; } tell(); if(again){ again=false; sync(m); } else drvGo(); scoreUp().catch(e=>{ if(!e.net) console.error(e); }); if(wait) later(m,6000);
  if(ask){ asked=ask.u; if(await FCLook.yes(`There’s a newer save from your ${ask.by}. Open it here?`,'Open it')){ try{ while(busy) await new Promise(k=>setTimeout(k,200)); const got=await read(PNAMES.map(p=>at(m,p)),HEAD); for(const p of PNAMES){ const r=headOf(got[at(m,p)]), x=(meta()[m]||{})[p]||{}; if(r&&r.u!==x.u) await bring(m,p); } leaving=true; location.reload(); }catch(e){ err=e.net?'':'Couldn’t open it. '+e.message; off=!!e.net; asked=''; tell(); } } } }
const later=(m,ms)=>{ clearTimeout(timer); timer=setTimeout(()=>sync(m),ms); };
// the server's newer one comes in. Changed here too: the two are put together; when that can't be done the newest is used
async function bring(m,p){ const x=(meta()[m]||{})[p]||{}, s=txt(snap(m,p)), mine=x.h===undefined?!!s:hash(s)!==x.h, y=await pull(m,p); if(!y) return false; if(mine&&x.h!==undefined){ const k=y.s&&s?await both(m,p,y,x.c):false; if(k==='wait') return k;
    if(k){ putMeta(m,p,{h:y.h,u:y.u,t:y.t,by:y.by,c:Date.now()}); const now=snap(m,p), o=JSON.parse(y.s), B=baseOf(m); if(hash(txt(now))===y.h) putMeta(m,p,{h:y.h,u:y.u,t:y.t,by:y.by}); const d=p==='setup'?o:(()=>{ const q={...o}, E=JSON.parse(o.fc_show||'null'); delete q.fc_show; delete q.fc_showsrc; delete q.fc_showans; q.ans=E&&E.ans||null; return q; })(); baseSet(m,{...B,['_'+p]:d}); return true; }
    if((x.c||0)>y.t){ await push(m,p,s,hash(s),y,x.c); return false; } }
  take(m,p,y); return true; }
let off=false;
/* THE SCORE FILES the sheet music is drawn from (fc-pages.js): kept once, by their own number (made from the file, so it never changes), at directors/<account>/scores/<number>. Another device gets them from here and draws its own pages */
const scAt=h=>`${DOCS}/directors/${A.uid}/scores/${h}`, scIn=m=>{ const D=rj(PRE[m]+'fc_show'); return D&&D.mus?D.mus.mv.filter(Boolean).map(s=>s.h):[]; };
async function scoreUp(){ if(!window.FCPages||!A) return; const up=new Set(rj('fc_scup_'+A.uid)||[]); for(const h of scIn(MODE)){ if(up.has(h)||playingNow()) continue; const b=await FCPages.xml(h); if(!b||b.length>1e6) continue; try{ await write(scAt(h),{z:{bytesValue:b64(b)}},{exists:false}); }catch(e){ if(![409,412,400].includes(e.code)) throw e; } up.add(h); wj('fc_scup_'+A.uid,[...up]); } }
async function score(h){ if(!A||!A.ready) return null; const n=scAt(h), d=(await read([n]))[n], z=d&&fv(d,'z'); return z?un64(z):null; }
// the scores of the show that was started over. What the old Sandbox still uses stays
async function scoreGone(l){ const x=await pull('sb','show'), D=JSON.parse(x&&x.s&&JSON.parse(x.s).fc_show||'null'), keep=JSON.stringify(D&&D.mus||'')+(R.get('sb:fc_show')||''), g=l.filter(h=>!keep.includes(h)); for(const h of g) await call(FS+DOCS+':commit',await auth(J({writes:[{delete:scAt(h)}]}))); if(g.length) wj('fc_scup_'+A.uid,(rj('fc_scup_'+A.uid)||[]).filter(h=>!g.includes(h))); }

/* ---------------- everything else a director makes: to-dos, chains, blocks, the day's list, settings, the recording's sync spots ----------------
   One list of small items (directors/<account>/std/work), each put together by itself. What both devices last had in common (fc_base:std) tells which side changed it:
   one side changed it: that one. Both: a to-do goes field by field, a chain or a block is kept twice, anything else is the newest. Deleted here but changed there: it stays.
   Only Rehearsal.html reads and writes them (they live in its memory), and never while anything plays, while this phone is a remote, or under an open editor. */
const KEYS=['fc_cheat16','rm_voice','rm_hap','fc_mo_theme','fc_tapblk','rm_tapset'];   // settings with a name of their own
const PREFS=['pats','mix','ci','fdb','loopCi','cheat','mloop','green','ciMode','snd','ciStd','ciCustom','unit','tsrc','down','accent','labels','paths','grid','props'];   // and the ones inside rm_prefs. Volume, on/off, tempo and what is loaded stay on the device
const WORK=['rm_lib','rm_lib_ids','fc_plan','fc_plan_deb','fc_reh','rm_anchors','rm_prefs','fc_rec',...KEYS]; for(const m in PRE) WORK.forEach(k=>OF[PRE[m]+k]=[m,'work']);
const cp=x=>x===undefined?x:JSON.parse(JSON.stringify(x)), sorted=x=>Array.isArray(x)?x.map(sorted):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>x[k]!==undefined).map(k=>[k,sorted(x[k])])):x, cs=x=>x===undefined?'':JSON.stringify(sorted(x)), same=(a,b)=>cs(a)===cs(b);
const baseOf=m=>rj('fc_base:'+m)||{}, baseSet=(m,v)=>wj('fc_base:'+m,v), isRemote=()=>!!(window.fcRemote&&fcRemote.isRemote());
const here=()=>{ try{ return typeof FCPack==='object'&&Array.isArray(CHS.list)&&!isRemote(); }catch(e){ return false; } }, mk=k=>PRE[MODE]+k;
const $i=id=>document.getElementById(id), shown=id=>{ const e=$i(id); return !!e&&!e.hidden; };
const free=()=>!playingNow()&&!$i('moBuild')&&!$i('fcPop')&&!$i('fcShow')&&!shown('edPop')&&!shown('syncView')&&!shown('ssu');
function items(){ const o={}, J=k=>rj(mk(k)), list=(a,p)=>{ a.forEach(x=>o[p+':'+x.id]=cp(x)); o['o:'+p]=a.map(x=>x.id); };
  if(R.get(mk('rm_lib'))!==null){ list(LIB.blocks,'b'); list(CHS.list,'c'); }
  const P=J('fc_plan'); if(Array.isArray(P)) list(P.filter(x=>x&&x.id),'t'); const d=J('fc_plan_deb')||{}; for(const k in d) o['d:'+k]=d[k];
  const h=J('fc_reh'); if(h){ if(h.day) o['r:day']=h.day; (h.shows||[]).forEach(x=>o['r:s:'+x.s]=x.k||0); }
  const a=J('rm_anchors')||{}; for(const n in a) a[n].forEach(x=>o['a:'+JSON.stringify([n,x.l])]=x.r);
  KEYS.forEach(k=>{ const v=R.get(mk(k)); if(v!==null) o['s:'+k]=v; }); const p=J('rm_prefs')||{}; PREFS.forEach(k=>{ if(p[k]!==undefined) o['p:'+k]=p[k]; });
  const r=J('fc_rec'); if(r) o.rec=r; return o; }
// only the settings: they stay when a band is started over
const setsNow=()=>{ const o=items(); return Object.fromEntries(Object.keys(o).filter(isSet).map(k=>[k,o[k]])); };
// when each item last changed on this device
function stamp(L){ const B=baseOf(MODE), g=B.g||{}, t=B.t||{}, now=Date.now(); let n=0; new Set([...Object.keys(L),...Object.keys(g)]).forEach(k=>{ const h=hash(cs(L[k])); if(h!==(g[k]||'0')){ if(h==='0') delete g[k]; else g[k]=h; t[k]=now; n++; } }); if(n) baseSet(MODE,{...B,g,t}); return t; }
const diff=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>!same(a[k],b[k]));
const isSet=k=>/^[sp]:/.test(k), isOrd=k=>/^o:/.test(k);
/* B: the last they had in common (null the first time), L: here, S: on the server; lt, st: when. Gives what both should have */
function merge(B,L,S,lt,st){ const M={}, T={}, first=!B, ren=new Map(); B=B||{};
  if(first){ const L2={};   // the first time: the same block, chain or to-do made on both is one. Its name here becomes the server's
    const bk=b=>cs([b.name,b.ts,b.a,b.b,b.bars,b.chg||'smooth',b.crv||'lin']), ck=(c,f)=>cs([c.name,c.reh?1:0,c.items.map(i=>({...i,id:i.id?f(i.id):undefined}))]), own=p=>Object.keys(S).filter(k=>k.startsWith(p+':'));
    const pair=(p,f,g)=>{ const used=new Set(Object.keys(L).filter(k=>k.startsWith(p+':')&&S[k]).map(k=>k)); Object.keys(L).filter(k=>k.startsWith(p+':')&&!S[k]).forEach(k=>{ const t=own(p).find(s=>!used.has(s)&&f(S[s])===g(L[k])); if(t){ used.add(t); ren.set(k.slice(2),t.slice(2)); } }); };
    const r=i=>ren.get(i)||i; pair('b',bk,bk); for(let n=0;n<4;n++) pair('c',c=>ck(c,i=>i),c=>ck(c,r)); pair('t',x=>cs([x.text,x.day]),x=>cs([x.text,x.day]));
    for(const k in L){ const q=k.slice(2), p=k[0], n=/^[bct]:/.test(k)?p+':'+r(q):k; let v=cp(L[k]); if(/^[bct]:/.test(k)) v.id=r(v.id); if(p==='c') v.items.forEach(i=>{ if(i.id) i.id=r(i.id); }); if(isOrd(k)) v=v.map(r); L2[n]=v; if(n!==k) lt={...lt,[n]:lt[k]}; } L=L2; }
  new Set([...Object.keys(L),...Object.keys(S),...Object.keys(B)]).forEach(k=>{ const b=B[k], l=L[k], s=S[k], cl=!same(l,b), cz=!same(s,b); let v, t=Math.max(0,lt[k]||0,st[k]||0);
    if(!cl||same(l,s)){ v=s; t=st[k]||t; } else if(!cz) v=l; else if(l===undefined) v=s; else if(s===undefined) v=l;
    else if(first&&(isSet(k)||k[0]==='a')) v=s;   // a device that just joined takes the account's settings
    else { const mine=(lt[k]||0)>=(st[k]||0); v=mine?l:s;
      if(k[0]==='t'){ const x={}, o=b||{}; new Set([...Object.keys(l),...Object.keys(s)]).forEach(f=>{ const a=!same(l[f],o[f]), z=!same(s[f],o[f]), y=a&&z?v[f]:a?l[f]:s[f]; if(y!==undefined) x[f]=y; }); v=x; }
      else if((k[0]==='c'||k[0]==='b')&&!l.reh&&!l.sub&&!s.reh&&!s.sub){ v=s; const x=cp(l), nm=DEV[0].toUpperCase()+DEV.slice(1); x.id=k[0]+Date.now().toString(36)+rnd(4); if(!x.name.startsWith(nm+': ')) x.name=nm+': '+x.name; M[k[0]+':'+x.id]=x; T[k[0]+':'+x.id]=lt[k]; } }
    if(v!==undefined) M[k]=cp(v); T[k]=t; });
  // nothing a chain plays goes missing because it was deleted on the other device
  for(let n=0;n<6;n++) Object.keys(M).filter(k=>k.startsWith('c:')).forEach(k=>M[k].items.forEach(i=>{ if(!i.id) return; const q=(i.t==='chain'?'c:':'b:')+i.id; if(!M[q]&&(L[q]||S[q]||B[q])) M[q]=cp(L[q]||S[q]||B[q]); }));
  ['b','c','t'].forEach(p=>{ const ids=Object.keys(M).filter(k=>k.startsWith(p+':')).map(k=>k.slice(2)), o=M['o:'+p]; if(!o) return; const at=new Map(o.map((x,i)=>[x,i])); let out=o.filter(x=>M[p+':'+x]);
    [...(S['o:'+p]||[]),...(L['o:'+p]||[]),...ids].forEach(x=>{ if(M[p+':'+x]&&!out.includes(x)) out.push(x); }); M['o:'+p]=out; });
  return {M,T}; }
// put it into the page. Settings wait in fc_pend and come in the next time the page opens (top of Rehearsal.html), so nothing about the sound changes under anybody
let quiet=false;
function apply(M){ quiet=true; try{ const L=items(), ch=diff(L,M).filter(k=>!isSet(k)), has=p=>ch.some(k=>k.startsWith(p));
    const fill=(list,p,gone)=>{ for(let i=list.length-1;i>=0;i--) if(!M[p+':'+list[i].id]){ if(gone) gone(i); list.splice(i,1); } const at=new Map(list.map(x=>[x.id,x])), ord=M['o:'+p]||[];
      ord.forEach(id=>{ const v=M[p+':'+id], x=at.get(id); if(!x) list.push(cp(v)); else if(!same(x,v)){ Object.keys(x).forEach(k=>delete x[k]); Object.assign(x,cp(v)); } }); list.sort((a,b)=>ord.indexOf(a.id)-ord.indexOf(b.id)); };
    if(M['o:b']&&(has('b:')||has('c:')||has('o:b')||has('o:c'))){ const cur=CHS.list[CHS.sel], on=CHS.list[C2.chain], load=FC.metChain&&!RUN.id&&cur&&ch.includes('c:'+cur.id);
      fill(CHS.list,'c',chLeaves); fill(LIB.blocks,'b'); const ix=c=>Math.max(0,CHS.list.indexOf(c)); if(cur&&CHS.list.includes(cur)) CHS.sel=ix(cur); if(on) C2.chain=ix(on); if(load) C2.resume=null; libWrite(); try{ c2Render(); mcUI(); }catch(e){ console.warn(e); } }
    if(has('t:')||has('o:t')) localStorage.setItem('fc_plan',JSON.stringify((M['o:t']||[]).map(i=>M['t:'+i])));
    if(has('d:')) localStorage.setItem('fc_plan_deb',JSON.stringify(Object.fromEntries(Object.keys(M).filter(k=>k.startsWith('d:')).map(k=>[k.slice(2),M[k]]))));
    if(has('r:')){ REH.day=M['r:day']||''; REH.shows.splice(0,REH.shows.length,...Object.keys(M).filter(k=>k.startsWith('r:s:')).map(k=>({s:k.slice(4),k:M[k]})).sort((a,b)=>a.k-b.k)); rehSave(); }
    if(has('a:')){ const a={}; Object.keys(M).filter(k=>k.startsWith('a:')).forEach(k=>{ const [n,l]=JSON.parse(k.slice(2)); (a[n]=a[n]||[]).push({l,r:M[k]}); }); localStorage.setItem('rm_anchors',JSON.stringify(a)); if(recEl){ anchors=loadAnchors(); applySync(); } }
    if(has('rec')){ if(M.rec) R.set(mk('fc_rec'),JSON.stringify(M.rec)); else { R.del(mk('fc_rec')); if(recEl) recForget(); R.del(mk('fc_rec_have')); } }
    const P={}, L2=items(); diff(L2,M).filter(isSet).forEach(k=>P[k]=[L2[k]===undefined?null:L2[k],M[k]===undefined?null:M[k]]); if(Object.keys(P).length) wj('fc_pend:'+MODE,P); else R.del('fc_pend:'+MODE); }finally{ quiet=false; } }
// what this device has that the account doesn't yet: to-dos, chains, answers... (orders of lists don't count)
function waiting(){ let n=0; const x=meta()[MODE]||{}; PNAMES.forEach(p=>{ if(x[p]&&x[p].c) n++; }); if(here()) n+=diff(baseOf(MODE).i||{},items()).filter(k=>!isOrd(k)).length; return n; }
// nothing really changed (the app writes its settings at every tempo change): no need to ask the server
function nothing(m){ const x=meta()[m]||{}; if(PNAMES.some(p=>x[p]&&x[p].c&&(x[p].h===undefined||hash(txt(snap(m,p)))!==x[p].h))) return false; if(x.work&&x.work.c&&m===MODE&&here()){ if(!x.work.u||x.work.clr) return false; const L=items(); stamp(L); if(diff(baseOf(m).i||{},L).length) return false; }
  const y=meta(); let n=0; for(const p in y[m]||{}) if(y[m][p].c){ delete y[m][p].c; n++; } if(n) wj('fc_sync',y); return true; }
async function workWrite(m,I,T,e,r){ const s=JSON.stringify({v:1,i:I,t:T}), z=await zip(s), t=Date.now(); if(z.length>1e6) throw new Error('Your chains and to-dos are too big to save (over 1 MB zipped).');
  const u=await write(at(m,'work'),{z:{bytesValue:b64(z)},t:{integerValue:String(t)},by:{stringValue:DEV},h:{stringValue:hash(s)},n:{stringValue:''},e:{integerValue:String(e||0)}},r?{updateTime:r.u}:{exists:false}); return {u,t}; }
// r: the server's heading. Says 'wait' when the page is in the middle of something
async function workSync(r){ const m=MODE, x=()=>(meta()[m]||{}).work||{}, c0=x().c; if(R.get(mk('rm_lib'))!==null&&!R.get(mk('rm_lib_ids'))) libWrite();
  const clear=v=>{ const y=x(), o={...y,...v}; delete o.clr; if(o.c===c0) delete o.c; putMeta(m,'work',o); }, mine=()=>{ const L=items(); stamp(L); return L; };
  let L=mine(), B=baseOf(m); if(r&&!x().clr&&r.u===x().u&&!diff(B.i||{},L).length){ clear({}); return; }
  let S={i:{},t:{}}; if(r&&!x().clr&&r.u!==x().u){ const y=await pull(m,'work'); if(y){ if(y.s) S=JSON.parse(y.s); r=y; } } else if(r&&!x().clr) { S={i:{...B.i,...B.hold},t:B.st||{}}; for(const k in S.i) if(S.i[k]===null) delete S.i[k]; }
  if(playingNow()||!here()) return 'wait'; L=mine(); B=baseOf(m);
  const {M,T}=merge(x().u?B.i||{}:null,L,S.i,B.t||{},S.t||{}), d=diff(L,M); if(d.some(k=>!isSet(k))&&!free()) return 'wait';
  if(d.length) apply(M);
  // a setting that waits for the next open counts as not here yet
  const keep=(I,t)=>{ const now=items(), i={...I}, g={}, hold={}; for(const k in now) g[k]=hash(cs(now[k])); diff(now,I).filter(isSet).forEach(k=>{ hold[k]=I[k]===undefined?null:I[k]; const o=(B.i||{})[k]; if(o===undefined||!same(o,now[k])) i[k]=now[k]; else i[k]=o; if(i[k]===undefined) delete i[k]; }); baseSet(m,{...baseOf(m),i,hold,st:t,t:{...T},g}); };
  if(r){ keep(S.i,S.t); clear({u:r.u,t:r.t,by:r.by,e:r.e||x().e||0}); }
  if(!r||x().clr||diff(M,S.i).length){ if(!r&&!Object.keys(M).length) return; const e=x().e||0, w=await workWrite(m,M,T,e,r); keep(M,T); clear({u:w.u,t:w.t,by:DEV,e}); }
  if(M.rec||R.get(mk('fc_rec_have'))) setTimeout(recCheck,50); }
// START OVER was pressed, or another folder's show was opened, on another device: My band goes here too. there: the account has a show again, so that one opens
async function wiped(e,there){ await new Promise(ok=>{ try{ const q=indexedDB.open('rm_audio',1); q.onupgradeneeded=()=>q.result.createObjectStore('f'); q.onerror=ok; q.onsuccess=()=>{ const t=q.result.transaction('f','readwrite'); t.objectStore('f').clear(); t.oncomplete=t.onerror=t.onabort=ok; }; }catch(x){ ok(); } });
  const y=meta(); y.std={work:{e}}; if(y.drv) delete y.drv.std; const v=R.get('rm_vsync'); SBX.wipe(); if(there&&v!==null) R.set('rm_vsync',v); wj('fc_sync',y); location.replace(there?'/Rehearsal.html':'/admin/'); }

/* ---------------- the setup and the show, changed on both sides ---------------- */
const partBase=(m,p)=>{ const s=snap(m,p); if(p==='setup') return s; const D=JSON.parse(s.fc_show||'null'), o={...s}; delete o.fc_show; delete o.fc_showsrc; delete o.fc_showans; delete o.fc_ai; o.ans=D&&D.ans||null; return o; };
const baseNote=(m,p)=>{ try{ const B=baseOf(m); baseSet(m,{...B,['_'+p]:partBase(m,p)}); }catch(e){ console.warn(e); } };
// map by map: what one side changed, and the newest where both did
function three(b,l,s,mine){ b=b||{}; l=l||{}; s=s||{}; const o={}; new Set([...Object.keys(l),...Object.keys(s)]).forEach(k=>{ const a=!same(l[k],b[k]), z=!same(s[k],b[k]), v=a&&z?l[k]===undefined?s[k]:s[k]===undefined?l[k]:mine(k,l[k],s[k])?l[k]:s[k]:a?l[k]:s[k]; if(v!==undefined) o[k]=v; }); return o; }
// false: these two can't be put together (two different shows), so the newest save wins as a whole
async function both(m,p,y,c){ const L=snap(m,p), S=JSON.parse(y.s||'{}'), B=baseOf(m)['_'+p], newer=()=>(c||0)>y.t; if(!B) return false;
  if(p==='setup'){ put(m,p,JSON.stringify(three(B,L,S,newer))); return true; }
  if(m!==MODE||!S.fc_show!==!L.fc_show||S.fc_showsrc!==L.fc_showsrc||(!S.fc_showsrc&&S.fc_show!==L.fc_show)) return false;
  const P=(o,k,d)=>{ try{ return JSON.parse(o[k]||'null')||d; }catch(e){ return d; } }, LD=P(L,'fc_show',null), SD=P(S,'fc_show',null), la=LD&&LD.ans||{}, sa=SD&&SD.ans||{};
  const ans=three(B.ans,la,sa,(k,a,z)=>(a.at||0)>=(z.at||0)); let N=null;
  if(LD&&!same(ans,la)){ if(same(ans,sa)) N=SD; else { await anaLib(); const R0=await FCShow.rebuild(L.fc_showsrc,cp(LD),ans), bad=FCShow.gate(R0.D); if(bad.length) throw new Error('the two sets of answers didn’t fit together ('+bad[0]+').'); N=R0.D; } }
  // the other side's block edits hold its own beat numbers: find the same beat here by part, measure and count
  const tags=D=>{ const n={}; return D.beats.map(b=>{ const k=[b[1],b[2],b[3]].join('|'); n[k]=(n[k]||0)+1; return k+'|'+n[k]; }); }, to=LD&&!same(LD.beats.map(b=>b.slice(0,4)),SD.beats.map(b=>b.slice(0,4)))?(()=>{ const a=new Map(tags(LD).map((k,i)=>[k,i])), z=tags(SD); return k=>{ const q=/^(k|hL|h)(\d+)$/.exec(k); return q&&a.has(z[+q[2]])?q[1]+a.get(z[+q[2]]):k; }; })():k=>k, ov=o=>Object.fromEntries(Object.entries(o||{}).map(([k,v])=>[to(k),v]));
  const e={ov:{},hist:[],vers:[],pub:0}, sh=o=>{ const x={...e,...P(o,'rm_showed',{})}; x.ov=x.ov||{}; x.hist=x.hist||[]; x.vers=x.vers||[]; return x; }, ls=sh(L), ss=sh(S), bs=sh(B), when=(s,k)=>Math.max(0,...s.hist.filter(h=>h.key===k).map(h=>h.t)); ss.ov=ov(ss.ov); ss.hist.forEach(h=>{ if(h.key) h.key=to(h.key); }); ss.vers.forEach(v=>v.ov=ov(v.ov));
  const out={...ss,...ls,ov:three(bs.ov,ls.ov,ss.ov,k=>when(ls,k)>=when(ss,k))}, sp=three(bs.spots,ls.spots,ss.spots,newer), pub=[], not=[], seen=new Set(); if(Object.keys(sp).length) out.spots=sp; else delete out.spots;
  const id=h=>h.t+'|'+h.desc, isP=new Set([...ls.hist.slice(0,ls.pub),...ss.hist.slice(0,ss.pub)].map(id)); [...ls.hist,...ss.hist].sort((a,b)=>a.t-b.t).forEach(h=>{ if(seen.has(id(h))) return; seen.add(id(h)); (isP.has(id(h))?pub:not).push(h); });
  out.hist=[...pub,...not]; out.pub=pub.length; const vs=new Set(); out.vers=[...ls.vers,...ss.vers].sort((a,b)=>a.t-b.t).filter(v=>!vs.has(v.t)&&vs.add(v.t)).map(v=>({...v,n:pub.filter(h=>h.t<=v.t).length}));
  const rest=three(Object.fromEntries(['rm_score','rm_sections'].map(k=>[k,B[k]])),Object.fromEntries(['rm_score','rm_sections'].map(k=>[k,L[k]])),Object.fromEntries(['rm_score','rm_sections'].map(k=>[k,S[k]])),newer), rits=three(P(B,'rm_rits',{}),P(L,'rm_rits',{}),P(S,'rm_rits',{}),newer);
  const by=a=>Object.fromEntries((Array.isArray(a)?a:[]).map(x=>['_'+x.l,x])), adds=Object.values(three(by(P(B,'rm_added',[])),by(P(L,'rm_added',[])),by(P(S,'rm_added',[])),newer));
  const set=(k,v,none)=>{ if(v===undefined||none) localStorage.removeItem(k); else localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v)); };
  if(!free()) return 'wait'; quiet=true; try{ if(N){ await anaLib(); FCShow.save(N,''); set('fc_showans',{...P(L,'fc_showans',{}),a:ans}); } set('rm_showed',out); for(const k of ['rm_score','rm_sections']) set(k,rest[k]); set('rm_rits',rits,!Object.keys(rits).length); set('rm_added',adds,!adds.length&&!L.rm_added); const ai=(P(S,'fc_ai',{}).at||0)>(P(L,'fc_ai',{}).at||0)?S.fc_ai:L.fc_ai; if(ai) set('fc_ai',ai); }finally{ quiet=false; } return true; }

/* ---------------- the first time on a device ---------------- */
// what the account has, or null if nothing is saved yet
async function find(){ const all=[]; for(const m in PRE) PNAMES.forEach(p=>all.push([m,p,at(m,p)])); const got=await read(all.map(a=>a[2]),HEAD), o={};
  all.forEach(([m,p,n])=>{ const r=headOf(got[n]); if(r&&r.h!=='0') (o[m]=o[m]||{})[p]=r; });
  const j=x=>{ try{ return JSON.parse(x&&x.n||'{}'); }catch(e){ return {}; } }, ms=Object.keys(o).filter(m=>o[m].show&&j(o[m].show).sets||j(o[m].setup).drive); if(!ms.length) return null; const last=m=>Math.max(...Object.values(o[m]).map(r=>r.t)), m=ms.sort((a,b)=>last(b)-last(a))[0];
  const by=Object.values(o[m]).sort((a,b)=>b.t-a.t)[0].by; return {mode:m,t:last(m),by,...j(o[m].setup),...j(o[m].show)}; }
const ready=()=>{ A.ready=true; wj('fc_acct',A); };
const has=m=>PNAMES.some(p=>p==='show'?R.get(PRE[m]+'fc_show'):rj(PRE[m]+'rm_gdrive')||(rj(PRE[m]+'fcSetupTest')||{}).folder||(rj(PRE[m]+'fcSetupTest')||{}).saved);
// nothing on the server: this device's own work is the first save
async function first(){ ready(); for(const m in PRE) if(has(m)) await sync(m); if(err) throw new Error(err); }
// take everything the account has; what this device had before is replaced
async function open(f){ if(A.ready){ for(const m in PRE) await sync(m); } else { const got=[]; for(const m in PRE) for(const p of PNAMES){ const x=await pull(m,p); if(x) got.push([m,p,x]); } got.forEach(([m,p,x])=>take(m,p,x)); const w=await read(Object.keys(PRE).map(m=>at(m,'work')),HEAD); for(const m in PRE){ const r=headOf(w[at(m,'work')]); if(r) putMeta(m,'work',{e:r.e}); } ready(); }
  R.set('fc_testver','paid'); SBX.pick(false); sessionStorage.removeItem('fc_metonly'); location.replace('/Rehearsal.html'); }
// START OVER: the account's setup, show, chains and to-dos are emptied too, or the next look would bring the old show back. The settings stay. What was published is kept somewhere else (pub/<code>) and stays
async function over(){ if(!A||!A.ready) return; for(let n=0;busy&&n<50;n++) await new Promise(k=>setTimeout(k,200)); busy=true; const m=MODE, c=Date.now(), I=setsNow(), sc=scIn(m); try{ if(A.drv){ await drvLoad(); if(D.e===undefined&&D.key){ D.e=ep(); await drvKeep(); } } }catch(e){}
  try{ PNAMES.forEach(p=>putMeta(m,p,{...(meta()[m]||{})[p],c})); putMeta(m,'work',{e:c,clr:1});   // with no signal the rest waits for the next time there is one
    const n=at(m,'work'), w=await workWrite(m,I,{},c,headOf((await read([n],HEAD))[n])); putMeta(m,'work',{...w,e:c});
    for(const p of PNAMES){ const n=at(m,p), r=headOf((await read([n],HEAD))[n]); if(r) await push(m,p,'','0',r,c); }
    await scoreGone(sc).catch(e=>console.error(e)); }
  finally{ busy=false; } }

/* ---------------- the copy in Google Drive: SETUP > AppData, scrambled with a key only the account can open ---------------- */
let D=null, dt=0, drvErr=''; const DN=()=>`${DOCS}/directors/${A.uid}/private/drive`;
const drvPass=()=>{ try{ const t=JSON.parse(R.get('fc_drv',sessionStorage)||'null'); return t&&t.uid===A.uid&&Date.now()<t.x?t.t:''; }catch(e){ return ''; } };
const lib=s=>new Promise((ok,no)=>{ if(document.querySelector(`script[src="${s}"]`)) return ok(); const e=document.createElement('script'); e.src=s; e.onload=ok; e.onerror=()=>{ e.remove(); no(new Error('Couldn’t reach Google.')); }; document.head.appendChild(e); });
const drvLib=()=>Promise.all([lib('https://accounts.google.com/gsi/client'),lib('https://apis.google.com/js/api.js')]);
const drvTok=(t,s)=>{ R.set('fc_drv',JSON.stringify({uid:A.uid,t,x:Date.now()+(s-60)*1000}),sessionStorage); return t; };
/* The lasting pass: Google's OK, given once, is kept on the server (worker/src/drive.js), so a backup needs no tap. This device only ever gets a pass for about an hour.
   K = {on: the server is set up for it, has: this account's OK is kept there, gone: Google took it away}. Not on, or the server can't be reached: it asks with a tap, like before */
let K=null, stale=false;
async function srv(path,body){ const c=new AbortController(), t=setTimeout(()=>c.abort(),15000); let x,j; try{ x=await fetch((window.FCAI_URL||'https://field-commander-ai.rleitch.workers.dev')+path,{method:body?'POST':'GET',signal:c.signal,headers:{authorization:'Bearer '+await pass(),...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}); j=await x.json(); }catch(e){ throw E3('The server couldn’t be reached.',{net:true}); }finally{ clearTimeout(t); } if(!x.ok) throw E3(j.err||'The server said no.',{code:x.status,why:j.code}); return j; }
async function keepLook(){ if(!A||!A.ready) return; try{ const k=await srv('/drive'); K={on:!!k.on,has:!!k.has,gone:!!k.gone}; }catch(e){ if(!K) K={on:false,has:false,gone:false,bad:true}; } }
// a pass without asking anybody, or ''
async function drvGet(){ const t=drvPass(); if(t||!K||!K.has) return t; try{ const j=await srv('/drive/pass',stale?{fresh:1}:{}); stale=false; return drvTok(j.t,j.s); }catch(e){ if(e.why==='gone'||e.why==='none'){ K.has=false; K.gone=e.why==='gone'; } return ''; } }
const drvNeed=()=>!!(K&&K.on&&!K.has&&!K.none);   // the lasting one hasn't been given yet: the next tap gets it
const DSC='https://www.googleapis.com/auth/drive.file';
const drvAsk=()=>new Promise((ok,no)=>{ const shut=e=>no(new Error(e&&e.type==='popup_failed_to_open'?'The browser blocked Google’s window. Allow pop-ups for this site, then try again.':'Google’s window was closed.')), not=()=>no(new Error('Google Drive wasn’t allowed.'));
  if(drvNeed()) return google.accounts.oauth2.initCodeClient({client_id:CID,scope:DSC,ux_mode:'popup',login_hint:A.email,error_callback:shut,callback:async r=>{ if(r.error||!r.code) return not(); try{ const j=await srv('/drive/code',{code:r.code}); K.has=!!j.has; K.none=!j.has; if(j.has) K.gone=false; ok(drvTok(j.t,j.s)); }catch(e){ if(e.why==='scope') return not(); K.on=false; console.error(e); no(new Error(e.message+' Tap again, and it asks Google the other way.')); } }}).requestCode();
  google.accounts.oauth2.initTokenClient({client_id:CID,scope:DSC,login_hint:A.email,prompt:D&&D.id?'':undefined,
    callback:r=>{ if(r.error||!r.access_token||!google.accounts.oauth2.hasGrantedAllScopes(r,DSC)) return not(); ok(drvTok(r.access_token,r.expires_in)); },error_callback:shut}).requestAccessToken(); });
async function drvLoad(){ const n=DN(), d=(await read([n]))[n]; D=d?JSON.parse(fv(d,'j')||'{}'):{}; if(D.id){ A.drv=1; wj('fc_acct',A); } return D; }
const drvKeep=()=>write(DN(),{j:{stringValue:JSON.stringify(D)}});
const gd=(u,o,t)=>call('https://www.googleapis.com/'+u,{...o,headers:{...(o&&o.headers),authorization:'Bearer '+t}});
// choose the folder once: always the band's own folder, the one that was linked. The app makes the folders that aren't there yet, and SETUP > AppData for the copy
function choose(t,name){ return new Promise((ok,no)=>gapi.load('picker',()=>{ const P=google.picker, v=new P.DocsView(P.ViewId.FOLDERS).setIncludeFolders(true).setSelectFolderEnabled(true).setMimeTypes(GD_FOLDER);
    new P.PickerBuilder().setAppId(APPID).setDeveloperKey(KEY).setOAuthToken(t).setOrigin(location.origin).setTitle(`Choose “${name}”`).addView(v).setCallback(r=>{ if(r.action===P.Action.PICKED) ok({id:r.docs[0].id,name:r.docs[0].name}); else if(r.action===P.Action.CANCEL) no(new Error('No folder was chosen.')); }).build().setVisible(true); })); }
// step(name,'made' or 'there',id): told about each folder once it is really there
async function drvOn(folder,step=()=>{}){ drvErr=''; try{ await drvLib(); const t=!drvNeed()&&await drvGet()||await drvAsk(); if(!D) await drvLoad(); const isF=(n,l)=>l.filter(f=>f.mimeType===GD_FOLDER&&f.name.trim().toLowerCase()===n);
      let was; try{ was=(await gdRead(folder.id)).at; }catch(e){ throw new Error(gdWhy(e).replace('tap CHECK FOR NEW','try again')); }
      const to=await choose(t,folder.name); if(to.id!==folder.id) throw new Error(`You chose “${to.name}”. Choose “${folder.name}”, the folder you linked.`);
      const mk=async(name,up)=>{ const f=await gd('drive/v3/files?fields=id,name&supportsAllDrives=true',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name,mimeType:GD_FOLDER,parents:[up]})},t); step(name,'made',f.id); return f; };
      const mine=async l=>{ for(const f of l) try{ await gd(`drive/v3/files/${f.id}?fields=id&supportsAllDrives=true`,{},t); return f; }catch(e){ if(e.net) throw e; } return null; }, there=(...l)=>l.forEach(k=>was[k]&&step(k,'there',was[k]));
      if(was.Drill) there('Drill'); else await mk('Drill',folder.id);
      if(was.Scores||was['Show Music']||was['Other Music']) there('Scores','Show Music','Other Music'); else { const s=await mk('Scores',folder.id); await mk('Show Music',s.id); await mk('Other Music',s.id); }
      if(was.Audio) there('Audio'); else await mk('Audio',folder.id);
      // what the app made before is used again, whichever it was. One that somebody else made can't be written to, so then the app makes its own
      const setups=isF('setup',await gdKids(folder.id)), apps=(await Promise.all(setups.map(f=>gdKids(f.id)))).flatMap(l=>isF('appdata',l)); const was0=D.id; let ad=await mine(apps.sort((a,b)=>(b.id===D.id)-(a.id===D.id)));
      if(ad){ step('SETUP','there'); step('AppData','there'); } else { let su=await mine(setups); if(su) step('SETUP','there'); else su=await mk('SETUP',folder.id); ad=await mk('AppData',su.id); }
      D={...D,id:ad.id,band:folder.name,files:D.id===ad.id?D.files||{}:{},key:D.key||b64(crypto.getRandomValues(new Uint8Array(32))),at:D.at||{}}; D.fid=folder.id; if(was0!==ad.id||!ours()){ D.files={}; D.rec={}; delete D.bk; } D.e=ep(); await drvKeep(); A.drv=1; wj('fc_acct',A); if(local()&&(here2()||{}).id===folder.id) await write2(t); }
  catch(e){ drvErr=e.message; console.error(e); } tell(); return {ok:!drvErr}; }
const aes=()=>crypto.subtle.importKey('raw',un64(D.key),'AES-GCM',false,['encrypt','decrypt']);
/* ---------------- THE FULL BACKUP: one Google folder is one show ----------------
   Everything the director made for the show is one scrambled file in the show's own folder (SETUP > AppData), with the recording beside it. It is read back from Google Drive and compared before the app says it is there.
   private/drive = {key, fid: the folder the show is in, id: its AppData, files: {std: the backup}, rec: {std: {f: file, id: the recording's own id}}, e: which start over it belongs to, bk: {t, u: the account's saves it was made from, miss, list}}.
   A backup is only ever written over by a later one of the SAME show: another folder (fid) or a start over (e) begins a new file, and the old one stays where it is. */
let bking=null, leaving=false; const ep=()=>((meta()[MODE]||{}).work||{}).e||0, ours=()=>!!D&&(D.e===undefined||((meta()[MODE]||{}).work||{}).e===undefined&&!ep()&&!D.e||D.e===ep());
const local=()=>!!(R.get('fc_show')||R.get('fc_ai')||R.get('fc_showans')), E3=(t,o)=>Object.assign(new Error(t),o), esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// the folder this show is in. It is kept twice (the setup page's and the app's); they are always changed together
function here2(){ const s=(rj('fcSetupTest')||{}).folder, g=rj('rm_gdrive'), l=[s,g].filter(x=>x&&x.id); return l.find(x=>D&&x.id===D.fid)||l[0]||null; }
const showName=o=>{ try{ const d=JSON.parse((o?o.fc_show:R.get('fc_show'))||'null'); return d&&(d.name||d.title)||''; }catch(e){ return ''; } };
const isF=(n,f)=>f.mimeType===GD_FOLDER&&f.name.trim().toLowerCase()===n, appDatas=async id=>(await Promise.all((await gdKids(id)).filter(f=>isF('setup',f)).map(f=>gdKids(f.id)))).flat().filter(f=>isF('appdata',f));
// are the backup folder and the show's folder the same one? Asked once for a backup from before v155
async function placed(){ await drvLoad(); const F=here2(); if(!F||!D.id) return false; if(D.fid) return D.fid===F.id; for(const f of [(rj('fcSetupTest')||{}).folder,rj('rm_gdrive')]) if(f&&f.id&&(await appDatas(f.id)).some(a=>a.id===D.id)){ D.fid=f.id; if(D.e===undefined) D.e=ep(); await drvKeep(); return here2().id===f.id; } return false; }
const libPages=async()=>{ if(!window.FCPages) await lib('/fc-pages.js?v=156'); return window.FCPages; };
async function recRead(){ if(typeof recGet==='function') return recGet(); return new Promise(ok=>{ try{ const q=indexedDB.open('rm_audio',1); q.onupgradeneeded=()=>q.result.createObjectStore('f'); q.onerror=()=>ok(null); q.onsuccess=()=>{ const g=q.result.transaction('f').objectStore('f').get('rec'); g.onsuccess=()=>{ ok(g.result); q.result.close(); }; g.onerror=()=>ok(null); }; }catch(e){ ok(null); } }); }
async function bytesOf(id){ const u=`https://www.googleapis.com/drive/v3/files/${id}?alt=media&supportsAllDrives=true`, t=drvPass(); let x; try{ x=await fetch(u+(t?'':'&key='+KEY),{cache:'no-store',...(t?{headers:{authorization:'Bearer '+t}}:{})}); if(!x.ok&&t) x=await fetch(u+'&key='+KEY,{cache:'no-store'}); }catch(e){ throw E3('No internet right now.',{net:true}); } if(!x.ok) throw E3('Google Drive wouldn’t open it ('+x.status+').',{code:x.status}); return new Uint8Array(await x.arrayBuffer()); }
const unlock=async b=>unzip(new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},await aes(),b.subarray(12))));
// the small pictures from the Pyware movie that the analysis shows (fc-ai.js)
async function picsNow(){ const o={}; let n=0; try{ const C=await caches.open('fc-ai'); for(const q of await C.keys()){ const p=new URL(q.url).pathname, b=new Uint8Array(await (await C.match(q)).arrayBuffer()); if(n+b.length>12e6) break; n+=b.length; o[p]=b64(b); } }catch(e){} return o; }
const picsWant=a=>{ try{ const S=JSON.parse(a||'null'); return S?new Set([...(S.qs||[]),...(S.worked||[]),...(S.seen?[...(S.seen.seen||[]),...(S.seen.props||[])]:[])].map(x=>x&&x.pic).filter(n=>n>=0)).size:0; }catch(e){ return 0; } };
/* makes it, sends it, reads it back. What can't be had is named in miss. The account must have everything this device has first (sync), because the account is what all the devices share */
function write2(t,say=()=>{}){ return bking=bking||(async()=>{ const m=MODE, F=here2(), miss=[], list=[], nf=(n,w)=>n+' '+w+(n===1?'':'s'), un=k=>{ try{ return JSON.parse(R.get(k)||'null'); }catch(e){ return null; } };
  say('Gathering everything…'); const got=await read([...PNAMES,'work'].map(p=>at(m,p)),HEAD), u={}; for(const p of PNAMES){ const r=headOf(got[at(m,p)]), s=txt(snap(m,p)); if(s&&(!r||r.h!==hash(s))||!s&&r&&r.h!=='0') throw E3(r&&r.u!==((meta()[m]||{})[p]||{}).u?`There’s a newer save from your ${r.by}. Open the app again to get it, then back up.`:'Your last changes aren’t in your account yet. Try again in a moment.',{soft:true}); u[p]=r?r.u:''; }
  const w=await pull(m,'work'); u.work=w?w.u:''; const o={v:2,t:Date.now(),by:DEV,name:showName(),zero:R.get('fc_zero')==='1',folder:{id:F.id,name:F.name||'',url:F.url||''},setup:snap(m,'setup'),show:snap(m,'show'),work:Object.fromEntries(WORK.map(k=>[k,R.get(k)]).filter(x=>x[1]!==null)),base:R.get('fc_base:'+m),items:w&&w.s?JSON.parse(w.s):{i:{},t:{}},om:R.get('fc_om'),files:{},pics:{},rec:null};
  if(!o.setup.rm_brand&&typeof BR==='object'&&BR.name) o.setup.rm_brand=JSON.stringify({name:BR.name,short:BR.short,color:BR.color,logo:BR.logo||(typeof SCH_LOGO==='string'?SCH_LOGO:'')});
  const S=un('fc_show'), I=o.items.i||{}, cnt=p=>Object.keys(I).filter(k=>k.startsWith(p)).length;
  if(S) list.push(`The show: ${nf(S.sets.filter(x=>!x.mus).length,'set')}, ${S.perf.length} people`); const a=S&&S.ans||(un('fc_showans')||{}).a||{}; list.push(`Your answers: ${Object.values(a).filter(x=>x&&(x.t||x.v&&x.v!=='?')).length}`);
  list.push(R.get('fc_ai')?'The analysis':'The analysis: not run for this show'); const H=(un('rm_showed')||{}).hist||[], ad=un('rm_added')||[]; list.push(`Changes in Show Setup: ${H.length}`,`Added measures: ${Array.isArray(ad)?ad.length:0}`,'Score details and holds',`Chains: ${Object.keys(I).filter(k=>k.startsWith('c:')&&!I[k].reh).length}, blocks: ${cnt('b:')}`,`To-dos: ${cnt('t:')}`,'Your rehearsal list and settings');
  const om=(un('fc_om')||{}).s||{}; list.push(`Other Music: ${nf(Object.keys(om).length,'song')}`); list.push('Band setup, logo and links');
  // the files the sheet music is drawn from
  const want=S&&S.mus?[...S.mus.mv.filter(Boolean).map(x=>x.h+'|xml'),...(S.mus.pdf||[]).map(x=>x.h+'|pdf')]:[]; if(want.length){ say('Getting the sheet music…'); const G=await libPages(); let n=0; for(const k of want){ let b=await G.zip(k).catch(()=>null); if(!b&&/xml$/.test(k)) b=await score(k.split('|')[0]).catch(()=>null); if(b){ o.files[k]=b64(b); n++; } } if(n<want.length) miss.push(`${want.length-n} of ${nf(want.length,'score')} of sheet music. Open the app on the device that added the show’s files and tap BACK UP NOW`); if(n) list.push(`Sheet music: ${nf(n,'score')}`); }
  o.pics=await picsNow(); const pw=picsWant(o.show.fc_ai); if(pw>Object.keys(o.pics).length&&ours()&&(D.files||{})[m]) try{ const was=JSON.parse(await unlock(await bytesOf(D.files[m]))); o.pics={...was.pics,...o.pics}; }catch(e){ if(e.net) throw e; }   // they stay on the device that ran the analysis: what the backup already has is kept
  const ph=Math.min(pw,Object.keys(o.pics).length); if(ph) list.push(`Pictures from the movie: ${ph}`); if(ph<pw) miss.push(`${nf(pw-ph,'picture')} from the movie: only the device that ran the analysis can have ${pw-ph===1?'it':'them'}. Open the app there and tap BACK UP NOW`);
  // the recording
  const r=recMeta(); if(!r) list.push('Recording: none in this show'); else { say('Checking the recording…'); const fine=async()=>{ const f=inDrive(); if(!f||f.id!==r.id) return false; try{ const x=await gd(`drive/v3/files/${f.f}?fields=id,size,trashed,parents&supportsAllDrives=true`,{},t); return !x.trashed&&+x.size===r.size+28&&(!x.parents||x.parents.includes(D.id)); }catch(e){ if(e.net||e.code===401) throw e; return false; } };
    let okk=await fine(); if(!okk&&recHave()===r.id){ say('Sending the recording. This can take a minute…'); if(inDrive()){ D.rec={}; await drvKeep(); } for(let n=0;recBusy&&n<600;n++) await new Promise(k=>setTimeout(k,200)); await recSend(); okk=await fine(); } if(okk){ o.rec={...inDrive(),name:r.name,size:r.size}; list.push(`Recording: ${r.name}`); } else miss.push(recHave()===r.id?`the recording ${r.name}${recErr?' ('+recErr+')':''}`:`the recording ${r.name}: it’s only on your other device. Open the app there and tap BACK UP NOW`); }
  say('Sending it to Google Drive…'); const s=JSON.stringify(o), iv=crypto.getRandomValues(new Uint8Array(12)), blob=new Blob([iv,new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aes(),await zip(s)))],{type:'application/octet-stream'});
  let id=ours()?(D.files||{})[m]:'', f=null; if(id) try{ const x=await gd(`drive/v3/files/${id}?fields=id,trashed,parents&supportsAllDrives=true`,{},t); if(x.trashed||x.parents&&!x.parents.includes(D.id)) id=''; }catch(e){ if(e.code!==404) throw e; id=''; }
  if(id) f=await gd(`upload/drive/v3/files/${id}?uploadType=media&supportsAllDrives=true&fields=id`,{method:'PATCH',headers:{'content-type':'application/octet-stream'},body:blob},t);
  else { const fd=new FormData(); fd.append('metadata',new Blob([JSON.stringify({name:`Field Commander backup ${(o.name||'show').replace(/[\\/:*?"<>|]/g,' ')}.fcdata`,parents:[D.id]})],{type:'application/json'})); fd.append('file',blob); f=await gd('upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id',{method:'POST',body:fd},t); }
  if(!ours()) D.rec={}; D.files={...(ours()?D.files:{}),[m]:f.id}; D.e=ep(); delete D.bk; await drvKeep();
  say('Reading it back to make sure…'); if(await bytesOf(f.id).then(b=>unlock(b).catch(()=>null))!==s) throw E3('What came back from Google Drive isn’t what was sent. Try again.',{twice:true});
  D.bk={t:o.t,u,miss,list,name:o.name,fid:F.id}; if(K&&K.has) delete D.said; await drvKeep(); drvErr=''; return D.bk; })().catch(e=>{ if(e.code===401){ R.del('fc_drv',sessionStorage); stale=true; e=E3('Google’s permission ran out.',{pass:true}); } throw e; }).finally(()=>{ bking=null; tell(); }); }
// how the backup stands: {bk, now: it has everything the account has, here: it is for the show that is open}
function bkState(){ const b=D&&ours()&&D.bk, F=here2(), good=!!(b&&F&&b.fid===F.id), y=meta()[MODE]||{}, now=good&&[...PNAMES,'work'].every(p=>(b.u[p]||'')===((y[p]||{}).u||'')&&!(PNAMES.includes(p)&&(y[p]||{}).c)); return {drvAt:good?b.t:0,drvDue:!!F&&local()&&!now,drvMiss:good?b.miss:[],drvList:good?b.list:[],drvName:good?b.name:'',drvBusy:!!bking,drvKnown:!!D,drvAuto:!!(K&&K.has),drvGone:!!(K&&K.on&&K.gone&&!K.has)}; }
// by itself, at most every two minutes: always when the lasting pass is there, else while a tap's pass lasts (about an hour)
async function drvGo(){ if(!A||!A.ready||!A.drv||bking||busy||!local()||playingNow()) return; try{ if(!D) await drvLoad(); if(!D.id) return; const keep=!!(K&&K.has);
    // part of it wasn't on the device that made the backup: this one may have it. Tried once each time the app is opened
    const more=()=>keep&&!filled&&D.bk&&D.bk.miss.length&&bkState().drvAt; if(!bkState().drvDue&&!more()) return;
    if(!drvPass()&&!keep){ if(!bkState().drvAt||Object.values(D.bk.u).join()!==dSeen){ dSeen=D.bk?Object.values(D.bk.u).join():''; await drvLoad(); } return tell(); }
    const wait=(D.bk?D.bk.t:0)+12e4-Date.now(); clearTimeout(dt); if(wait>0){ dt=setTimeout(()=>drvGo(),wait+500); return; }
    if(keep){ await drvLoad(); if(!bkState().drvDue&&!more()) return tell(); } const t=await drvGet(); if(!t){ tell(); return goneSay(); } if(!await placed()) return; filled=true; await write2(t); }catch(e){ drvErr=e.net||e.soft||e.pass?'':e.message; if(e.pass&&K&&K.has||e.twice){ drvErr=''; clearTimeout(dt); dt=setTimeout(()=>drvGo(),e.twice?3e4:1e3); } } tell(); }
let filled=false;
// Google took the OK away: said once, on one device
async function goneSay(){ if(!K||!K.on||K.has||!K.gone||!D||!D.id||D.said||!local()||playingNow()||document.hidden||document.querySelector('dialog[open],#fcPop')) return; try{ await drvLib(); D.said=1; await drvKeep(); }catch(e){ return; }
  if(await box(head('Backups stopped')+'<p>Google took away the app’s permission to save in your folder. Your show is fine, but it isn’t backed up until you allow it again.</p>',[['yes','Allow it again','go'],['','Later']])==='yes') backup(); }
let dSeen='';
/* ---- the boxes the director sees ---- */
const box=(h,b)=>new Promise(ok=>{ const o=FCLook.popup(h+b.map(([v,t,c])=>`<button data-v="${v}"${c?` class="${c}"`:''}>${t}</button>`).join(''),ok); o.querySelectorAll('[data-v]').forEach(x=>x.onclick=()=>o.fcEnd(x.dataset.v)); });
const sub=t=>`<p class="sub" style="font-size:14px!important;font-weight:500!important">${t}</p>`, head=t=>`<div class="lb">${esc(t)}</div>`;
function wait2(first){ let o=null, up=true; const draw=t=>{ if(!up) return; if(!o||!o.isConnected) o=FCLook.popup('<p role="status"></p>',()=>{}); o.querySelector('p').textContent=t; }; draw(first); return {say:draw,end(){ up=false; if(o&&o.isConnected) o.fcEnd(null); }}; }
// one whole backup that someone asked for. Gives the backup, or throws why not
async function full(say){ if(!A||!A.ready) throw E3('Sign in first, so there’s an account to back up.'); if(playingNow()) throw E3('Stop the metronome first.'); if(isRemote()) throw E3('This phone is a remote right now. Turn the remote off first.'); const F=here2(); if(!F) throw E3('This show has no Google Drive folder yet. Add it in APP SETUP.');
  say('Saving your last changes…'); clearTimeout(timer); for(let n=0;n<3;n++){ for(let i=0;busy&&i<300;i++) await new Promise(k=>setTimeout(k,100)); await sync(MODE); if(leaving) return new Promise(()=>{}); if(off) throw E3('No internet right now.',{net:true}); if(err) throw E3(err); if(!busy) break; }
  if(here()&&waiting()) { await new Promise(k=>setTimeout(k,700)); await sync(MODE); if(leaving) return new Promise(()=>{}); if(waiting()) throw E3('Your last changes aren’t in your account yet. Close anything that’s open and try again.'); }
  if(bking) await bking.catch(()=>{}); const t=await drvGet(); if(!t) throw E3('Google Drive needs your OK first.',{pass:true});
  if(!await placed()){ say(`In Google’s window, click ${F.name||'your folder'}, then Select…`); const x=await drvOn({id:F.id,name:F.name||(await gdRead(F.id)).name}); if(!x.ok) throw E3(drvErr); if(D.bk&&D.bk.fid===F.id) return D.bk; }
  return write2(drvPass()||t,say); }
// Google only shows its window right after a tap. ask: what to say when a new tap is needed
async function passNow(ask){ if(!drvNeed()){ const had=K&&K.has; if(await drvGet()) return true; if(had&&!ask) ask=head('Google needs your OK')+(K.gone?'<p>Google took away the app’s permission to save in your folder.</p>':'<p>The server that keeps Google’s OK can’t be reached right now.</p>'); } try{ await drvLib(); }catch(e){ throw E3('No internet right now.',{net:true}); } if(ask){ const p=new Promise(ok=>{ const o=FCLook.popup(ask+'<button class="go" data-v>Back up</button><button data-n>Cancel</button>',()=>ok(null)); o.querySelector('[data-n]').onclick=()=>o.fcEnd(null); o.querySelector('[data-v]').onclick=()=>{ ok(drvAsk().then(()=>true)); o.remove(); }; }); return p; } await drvAsk(); return true; }
const inIt=(b,F)=>`<div style="text-align:left;font-size:14px;line-height:1.5;max-height:38vh;overflow-y:auto">${b.list.map(x=>`<div>✓ ${esc(x)}</div>`).join('')}${b.miss.map(x=>`<div style="color:#a3261c;font-weight:600">Not in it: ${esc(x)}</div>`).join('')}</div>`;
// the BACK UP NOW button
async function backup(){ let w=null; try{ if(!await passNow()) return false; w=wait2('Backing up…'); const b=await full(w.say), F=here2(); w.end(); tell(); await box(head(b.miss.length?'Backed up, but not all of it':`${b.name||'Your show'} is all backed up`)+inIt(b)+sub(`Read back from Google Drive and compared. It’s in ${esc(F.name||'your folder')} › SETUP › AppData. Something made on another device with no internet gets in after that device is online again.`),[['ok','OK','go']]); return !b.miss.length; }
  catch(e){ if(w) w.end(); tell(); await box(head('Not backed up')+`<p>${esc(e.message)}</p>`+sub('Your show in the app is not changed.'),[['x','Close','go']]); return false; } }
/* before a show goes: it is backed up, or nothing happens. title: what is said when it doesn't. skip: the red button that goes on without one (only START OVER has it) */
async function before(title,skip){ const nm=showName()||'This show', F=here2(); for(;;){ let w=null; try{ const p=await passNow(head(title.ask)+`<p>${esc(nm)} gets backed up first.</p>`+sub(`To ${esc(F&&F.name||'its Google folder')}. Google may ask for your OK.`)); if(!p) return false; w=wait2(`Backing up ${nm}…`); const b=await full(w.say); w.end(); if(!b.miss.length) return true;
      const a=await box(head(title.no)+`<p>Part of ${esc(nm)} couldn’t be backed up.</p>`+inIt({list:[],miss:b.miss}),[['again','Try again','go'],['go','Go on without it','del'],['','Cancel']]); if(a==='go') return true; if(a!=='again') return false; }
    catch(e){ if(w) w.end(); const a=await box(head(title.no)+`<p>${esc(nm)} couldn’t be backed up. ${esc(e.message)}</p>`+sub(`Nothing was changed. You’re still on ${esc(nm)}.`),[['again','Try again','go'],...(skip?[['skip',skip,'del']]:[]),['','Close']]); if(a==='skip') return true; if(a!=='again') return false; } } }
// the newest backup in a folder that has a show in it: {…, file, ad}. locked: there is one, but this account can't open it
async function findIn(id){ await drvLoad(); let locked=false; const l=[]; for(const a of await appDatas(id)) (await gdKids(a.id)).forEach(f=>{ if(/\.fcdata$/i.test(f.name)) l.push({...f,ad:a.id}); });
  for(const f of l.filter(f=>!/^Field Commander recording/i.test(f.name)).sort((a,b)=>String(b.modifiedTime).localeCompare(String(a.modifiedTime))).slice(0,6)){ const b=await bytesOf(f.id); let x; try{ x=JSON.parse(await unlock(b)); }catch(e){ locked=true; continue; } if(!x.show||!(x.show.fc_show||x.show.fc_ai||x.show.fc_showans)) continue;
    x.file=f.id; x.ad=f.ad; x.name=x.name||showName(x.show); const r=JSON.parse((x.work||{}).fc_rec||'null')||(x.items&&x.items.i||{}).rec; if(!x.rec&&r&&!(x.v>=2)){ const q=l.find(y=>y.ad===f.ad&&/^Field Commander recording/i.test(y.name)); if(q) x.rec={f:q.id,id:r.id}; } return x; }
  return locked?{locked}:null; }
// the account gets the other show in ONE write, so it is never half of each. Every other device sees the new mark (e) and takes the show over whole
async function swap({setup,show,items,d,local:put2,zero,to}){ for(let n=0;busy&&n<100;n++) await new Promise(k=>setTimeout(k,100)); clearTimeout(timer); busy=true; const m=MODE;
  try{ const e=Date.now(), t=e, mk=async(p,o)=>{ const q={}; PARTS[p].forEach(k=>{ let v=o[k]; if(v===undefined||v===null) return; if(k==='fcSetupTest'){ const s=JSON.parse(v); delete s.screen; v=JSON.stringify(s); } q[k]=v; }); const s=txt(q), z=s?await zip(s):new Uint8Array(0); if(z.length>1e6) throw E3('This show is too big to save (over 1 MB zipped).'); return {p,q,h:s?hash(s):'0',w:{update:{name:at(m,p),fields:{z:{bytesValue:b64(z)},t:{integerValue:String(t)},by:{stringValue:DEV},h:{stringValue:s?hash(s):'0'},n:{stringValue:about(m,p,q)}}}}}; };
    const P=[await mk('setup',setup),await mk('show',show)], ws=JSON.stringify({v:1,i:items.i||{},t:items.t||{}}), wz=await zip(ws); if(wz.length>1e6) throw E3('Your chains and to-dos are too big to save (over 1 MB zipped).'); const d2={key:D.key,...d,e}, pb=rj('fc_pub'), nm=showName();
    const j=await call(FS+DOCS+':commit',await auth(J({writes:[...P.map(x=>x.w),{update:{name:at(m,'work'),fields:{z:{bytesValue:b64(wz)},t:{integerValue:String(t)},by:{stringValue:DEV},h:{stringValue:hash(ws)},n:{stringValue:''},e:{integerValue:String(e)}}}},{update:{name:DN(),fields:{j:{stringValue:JSON.stringify(d2)}}}}]})));
    // from here on this page writes nothing by itself any more (SBX.wipe)
    leaving=true; await new Promise(ok=>{ try{ const q=indexedDB.open('rm_audio',1); q.onupgradeneeded=()=>q.result.createObjectStore('f'); q.onerror=ok; q.onsuccess=()=>{ const x=q.result.transaction('f','readwrite'); x.objectStore('f').clear(); x.oncomplete=x.onerror=x.onabort=ok; }; }catch(x){ ok(); } });
    const vs=R.get('rm_vsync'), y=meta(); SBX.wipe(); await caches.delete('fc-ai').catch(()=>{}); if(vs!==null) R.set('rm_vsync',vs); if(!zero) R.del('fc_zero'); if(pb&&!pb.nm&&nm) wj('fc_pub',{...pb,nm});
    P.forEach(x=>{ for(const k in x.q) R.set(k,k==='fcSetupTest'?JSON.stringify({...JSON.parse(x.q[k]),screen:'p_welcome'}):x.q[k]); }); y[m]={}; P.forEach((x,i)=>y[m][x.p]={h:x.h,u:j.writeResults[i].updateTime||j.commitTime,t,by:DEV}); y[m].work={e,...(await put2()||{})}; delete y.drv; wj('fc_sync',y); PNAMES.forEach(p=>baseNote(m,p)); wj('fc_scup_'+A.uid,[]);
    R.set('fc_testver','paid'); SBX.pick(false); R.del('fc_metonly',sessionStorage); location.replace(to); return true; }
  catch(e){ if(leaving) location.replace('/Rehearsal.html'); else busy=false; throw e; } }
// the links of the folder that was chosen go in, whatever the backup said
const linked=(o,F)=>{ const s=JSON.parse(o.fcSetupTest||'null')||{}, g=JSON.parse(o.rm_gdrive||'null')||{}; s.folder={...(s.folder&&s.folder.id===F.id?s.folder:{}),...F}; if(!s.files) s.files=[]; const b=JSON.parse(o.rm_brand||'null'); return {...o,fcSetupTest:JSON.stringify(s),rm_gdrive:JSON.stringify(g.id===F.id?{...g,...F}:{...F,...(g.om?{om:g.om}:{})}),...(b?{rm_brand:JSON.stringify({...b,drive:F.url})}:{})}; };
async function restore(x,F,say){ const fl=Object.entries(x.files||{}); if(fl.length){ say('Putting the sheet music back…'); const G=await libPages(); for(const [k,b] of fl) await G.keep(k,un64(b)); } say(`Opening ${x.name||'the show'}…`);
  return swap({setup:linked(x.setup||{},{...F,sv:1}),show:x.show,items:x.items||{i:{},t:{}},zero:x.zero!==false&&x.v>=2,to:'/Rehearsal.html',d:{id:x.ad,fid:F.id,band:F.name,files:{[MODE]:x.file},rec:x.rec?{[MODE]:{f:x.rec.f,id:x.rec.id}}:{}},
    async local(){ for(const k in x.work||{}) if(WORK.includes(k)) R.set(k,x.work[k]); if(x.om) R.set('fc_om',x.om); try{ const C=await caches.open('fc-ai'); for(const p in x.pics||{}) await C.put(p,new Response(un64(x.pics[p]),{headers:{'content-type':'image/jpeg'}})); }catch(e){ console.warn(e); } if(!x.base) return {}; R.set('fc_base:'+MODE,x.base); return {u:'restored'}; }}); }
// a new show: the band stays (name, logo, colors, the setup fee), everything about the show starts empty
function fresh(F){ const s=rj('fcSetupTest')||{}, k='name title sees school band city state season email paid tokens main accent logo how filled at'.split(' '), o={files:[]}; k.forEach(x=>{ if(s[x]!==undefined) o[x]=s[x]; }); o.at='c_folder'; o.folder={id:F.id,at:{}}; let b=R.get('rm_brand'); if(!b&&typeof BR==='object'&&BR.name) b=JSON.stringify({name:BR.name,short:BR.short,color:BR.color,logo:BR.logo||(typeof SCH_LOGO==='string'?SCH_LOGO:'')});
  const I=rj('fc_base:'+MODE)||{}, sets=Object.fromEntries(Object.entries(here()?items():I.i||{}).filter(([q])=>isSet(q))); return swap({setup:linked({fcSetupTest:JSON.stringify(o),...(b?{rm_brand:b}:{})},F),show:{},items:{i:sets,t:{}},zero:true,to:DEV==='computer'?'/admin/#drive':'/Rehearsal.html',d:{band:F.name},async local(){}}); }
const dayOf=t=>new Date(t).toLocaleString([],{month:'short',day:'numeric',...(new Date(t).getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{}),hour:'numeric',minute:'2-digit'});
// there: the backup in the folder. Gives true when the page is leaving, 'link' when the folder should just be linked, false when nothing changes
async function question(x,F,nm){ const stay=['',nm?`Cancel, stay on ${esc(nm)}`:'Cancel'], saved=nm?sub(`✓ ${esc(nm)} is backed up.`):''; let a;
  if(x&&!x.locked) a=await box(head(F.name)+'<p>There is an old show in this folder. Restore it?</p>'+sub(`${x.name?esc(x.name)+', saved':'Saved'} ${dayOf(x.t)}.${nm?' ✓ '+esc(nm)+' is backed up.':''}`),[['yes','Yes, restore it','go'],['no','No, start a new show here'],stay]);
  else if(x) a=await box(head(F.name)+'<p>There is an old show in this folder, but it was saved with another Google account. Only that account can open it.</p>'+saved,[['no','Start a new show here','go'],stay]);
  else if(nm) a=await box(head(F.name)+'<p>There’s no show saved in this folder. Start a new one here?</p>'+saved,[['no','Yes, start a new show','go'],stay]); else return 'link';
  if(!a) return false; if(a==='no'&&!nm) return 'new'; const w=wait2(a==='yes'?'Opening it…':'Starting a new show…'); try{ await (a==='yes'?restore(x,F,w.say):fresh(F)); return true; }catch(e){ w.end(); console.error(e); await box(head(a==='yes'?'Not restored':'Folder not changed')+`<p>${esc(e.message)}</p>`+sub('Nothing was changed.'),[['x','Close','go']]); return false; } }
// another folder = another show. The one that is open is backed up in its own folder first
async function change(id,url){ const cur=here2(), nm=local()?showName()||'this show':''; if(cur&&cur.id===id) return 'link'; if(nm&&!cur) return 'link'; if(!A||!A.ready){ if(!nm) return 'link'; await box(head('Folder not changed')+'<p>Sign in first. Then this show can be backed up before the folder changes.</p>',[['x','Close','go']]); return false; }
  const no=async e=>{ await box(head('Folder not changed')+`<p>${esc(e.code===404?gdWhy(e).replace('tap CHECK FOR NEW','try again'):e.message)}</p>`,[['x','Close','go']]); return false; }; let F; try{ const r=await gdRead(id); F={id,url,name:r.name}; }catch(e){ return no(e); }
  if(nm&&!await before({ask:'Change the folder?',no:'Folder not changed'})) return false; const w=wait2(`Looking in ${F.name}…`); let x; try{ x=await findIn(id); w.end(); }catch(e){ w.end(); return no(e); }
  const r=await question(x,F,nm); return r==='new'?'link':r; }
// the folder was linked already, and there is no show here (after a start over, or on a new computer)
async function offer(F){ if(!A||!A.ready||local()) return false; let x; try{ x=await findIn(F.id); }catch(e){ return false; } return x&&!x.locked?await question(x,{id:F.id,url:F.url,name:F.name},'')===true:false; }

/* ---------------- the show recording: a scrambled copy in the director's own Google Drive, next to the other one ----------------
   fc_rec {id,name,size} goes with the other items; fc_rec_have = the one that is really on this device. The file itself never goes to the app's server */
let recBusy='', recErr='', recAsked='', recTry=0; const recMeta=()=>rj(mk('fc_rec')), recHave=()=>R.get(mk('fc_rec_have'))||'', inDrive=()=>{ const f=D&&ours()&&D.rec&&D.rec[MODE]; return f||null; };
function recNew(b,name){ const r={id:'r'+Date.now().toString(36)+rnd(6),name,size:b.size}; recErr=''; R.set(mk('fc_rec_have'),r.id); R.set(mk('fc_rec_own'),r.id); localStorage.setItem('fc_rec',JSON.stringify(r)); recSend(); }
function recGone(){ recErr=''; R.del(mk('fc_rec_have')); localStorage.removeItem('fc_rec'); tell(); }
async function recSend(ask){ const r=recMeta(); if(!A||!A.ready||recBusy||!r||recHave()!==r.id||playingNow()) return tell(); recErr='';
  try{ if(ask&&!await drvGet()){ await drvLib(); await drvAsk(); } recBusy='send'; tell(); await drvLoad(); const t=await drvGet(); if(!D.id||!t||(inDrive()||{}).id===r.id||D.fid&&D.fid!==(here2()||{}).id) return;
    const f=await recRead(); if(!f||!f.blob) throw new Error('The recording isn’t on this device any more.');
    const iv=crypto.getRandomValues(new Uint8Array(12)), blob=new Blob([iv,await crypto.subtle.encrypt({name:'AES-GCM',iv},await aes(),await f.blob.arrayBuffer())],{type:'application/octet-stream'});
    // big files go up in one long send that Google opens a door for first
    const old=(inDrive()||{}).f, door=async id=>{ const x=await fetch(`https://www.googleapis.com/upload/drive/v3/files${id?'/'+id:''}?uploadType=resumable&supportsAllDrives=true&fields=id`,{method:id?'PATCH':'POST',headers:{authorization:'Bearer '+t,'content-type':'application/json','x-upload-content-type':'application/octet-stream'},body:JSON.stringify(id?{}:{name:'Field Commander recording.fcdata',parents:[D.id]})}); if(x.status===404&&id) return ''; if(!x.ok) throw Object.assign(new Error('Google Drive said no ('+x.status+').'),{code:x.status}); const u=x.headers.get('location'); if(!u) throw new Error('Google Drive didn’t say where to send it.'); return u; };
    const to=old&&await door(old)||await door(''), x=await fetch(to,{method:'PUT',body:blob}); if(!x.ok) throw Object.assign(new Error('Google Drive said no ('+x.status+').'),{code:x.status}); const j=await x.json();
    await drvLoad(); D.rec={...(ours()?D.rec:{}),[MODE]:{f:j.id,id:r.id}}; await drvKeep(); R.del(mk('fc_rec_own')); }
  catch(e){ if(e.code===401){ R.del('fc_drv',sessionStorage); stale=true; } recErr=e.net||e instanceof TypeError?'It couldn’t be sent. Check the internet connection.':e.message; console.warn(e); } finally{ recBusy=''; tell(); } }
// another device has a recording this one doesn't
async function recCheck(ask){ const r=recMeta(), have=recHave(); if(!A||!A.ready||recBusy||!here()) return; if(!r||have===r.id){ if(r&&!D) try{ await drvLoad(); }catch(e){} if(r&&(inDrive()||{}).id!==r.id&&await drvGet()) recSend(); return tell(); }
  if(playingNow()){ clearTimeout(recTry); recTry=setTimeout(recCheck,5000); return; }
  recErr=''; try{ recBusy='get'; tell(); await drvLoad(); const f=inDrive(); if(!f||f.id!==r.id) return;
    if(recEl&&have&&R.get(mk('fc_rec_own'))===have){ if(recAsked===r.id&&!ask) return; recAsked=r.id; if(!await FCLook.yes(`Your other device has another recording: ${r.name}. Use it here too?`,'Yes, use it')) return; }
    if(ask&&!await drvGet()){ await drvLib(); await drvAsk(); } const t=await drvGet(), u=`https://www.googleapis.com/drive/v3/files/${f.f}?alt=media&supportsAllDrives=true`;
    let x=await fetch(u+'&key='+KEY); if(!x.ok&&t) x=await fetch(u,{headers:{authorization:'Bearer '+t}}); if(!x.ok) throw Object.assign(new Error('Google Drive wouldn’t open it ('+x.status+').'),{ask:!t});
    const b=new Uint8Array(await x.arrayBuffer()); while(playingNow()) await new Promise(k=>setTimeout(k,3000));
    const o=new Blob([await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},await aes(),b.subarray(12))],{type:/\.wav$/i.test(r.name)?'audio/wav':/\.(m4a|mp4|aac)$/i.test(r.name)?'audio/mp4':/\.ogg$/i.test(r.name)?'audio/ogg':'audio/mpeg'});
    if((recMeta()||{}).id!==r.id) return; await recPut(o,r.name); R.set(mk('fc_rec_have'),r.id); R.del(mk('fc_rec_own')); useRecording(o,r.name); }
  catch(e){ recErr=e instanceof TypeError||e.net?'It couldn’t be reached. Check the internet connection.':e.message; console.warn(e); } finally{ recBusy=''; tell(); } }
// a recording that was here before any of this
async function recOld(){ if(!here()||recMeta()||recHave()) return; try{ const f=await recGet(); if(!f||!f.blob||recMeta()) return; const id='r'+Date.now().toString(36)+rnd(6); R.set(mk('fc_rec_have'),id); R.set(mk('fc_rec_own'),id); localStorage.setItem('fc_rec',JSON.stringify({id,name:f.name||'Recording',size:f.blob.size})); }catch(e){} }
// the line under LOAD RECORDING: [words, good or bad, button]
function recState(){ const r=recMeta(), have=recHave(), f=inDrive(); if(!A||!A.ready||!r) return null; if(recBusy==='send') return ['Sending a copy to your Google Drive…']; if(recBusy==='get') return [`Getting ${r.name} from your Google Drive…`];
  if(have!==r.id){ if(recErr) return [`${r.name}: ${recErr}`,'bad','GET IT FROM GOOGLE DRIVE']; return f&&f.id===r.id?[`${r.name} is in your Google Drive.`,'','GET IT FROM GOOGLE DRIVE']:[`${r.name} is on your other device. It isn’t in your Google Drive yet.`]; }
  if(f&&f.id===r.id) return ['✓ Copy in your Google Drive','good']; if(recErr) return [recErr,'bad','SEND TO GOOGLE DRIVE']; return [`It’s on this ${DEV} only.`,'',D&&D.id?'SEND TO GOOGLE DRIVE':'KEEP A COPY IN GOOGLE DRIVE']; }
function recTap(){ const r=recMeta(); if(!r) return; if(recHave()!==r.id) return recCheck(true); if(D&&D.id) return recSend(true); location.href='/admin/#drive'; }

const begin=()=>setTimeout(async()=>{ const k=keepLook(); await recOld(); await sync(); await k; if(A&&(A.drv||recMeta()||here2())){ (D?Promise.resolve():drvLoad()).then(()=>{ tell(); recCheck(); drvGo(); goneSay(); },()=>{}); } },600);
if(A&&A.ready){ document.readyState==='complete'?begin():addEventListener('load',begin); document.addEventListener('visibilitychange',()=>{ if(!document.hidden) sync(); }); addEventListener('online',()=>sync()); }
return {waiting,recNew,recGone,recState,recTap,auth:{pass,get uid(){ return A?A.uid:''; }},signIn,finish,find,first,open,signOut,sync,over,score,drvOn,drvLib,backup,change,offer,before,local,folder:here2,
  // before leaving the page with a new show: get Google's pass while there is a tap to ask with
  async drvPrep(){ if(A&&A.ready&&A.drv&&!await drvGet()) try{ await drvLib(); await drvAsk(); }catch(e){} }, mine:()=>Object.keys(PRE).some(has), dev:DEV, watch:f=>subs.push(f),get bin(){ return !!bin; },get err(){ return err; },get on(){ return !!A; },get ready(){ return !!(A&&A.ready); },get email(){ return A?A.email:''; },
  // what the status lines say
  get state(){ const x=meta()[MODE]||{}, t=Math.max(0,...[...PNAMES,'work'].map(p=>x[p]&&x[p].t||0)), due=[...PNAMES,...(here()?['work']:[])].some(p=>x[p]&&x[p].c); return {busy,err,off,due,t,drive:!!(A&&A.drv),drvErr,...bkState()}; }}; })();
