/* ================= REHEARSAL =================
   One button in the blue bar of Settings, for the director and for everyone in the band. Tap = on, tap again = off; it never turns itself off and nothing else shows it.
   On a device signed in as the director it LEADS: picking another song, set, measure, or Drill / Music sends that spot. On a phone that joined the band it FOLLOWS: the phone goes to that spot.
   It only turns the page. Nothing plays on a follower, and a phone whose own metronome plays is left alone until it stops.
   THE MET: this file never touches the clock, the clicks or the count. While the metronome plays it only notes that it plays; a block the director taps then is sent once, and the show moving on by itself sends nothing.
   The spot is named by the set ("4A" + how many counts after it), never by its place in the list, so a show with other sets in it can't land somewhere wrong: a set this phone doesn't have = it stays.
   NO SERVICE: the button goes away and nothing is listened for. It comes back by itself, still on if it was on, and the phone goes to where the director is by then.
   Runs on a PUBLISHED show only (fc-publish.js: the band's code, who owns it, the version number). Never in the Demo, the free version or while this phone is a Remote. */
window.FCReh=(()=>{
const btn=document.getElementById('rehBtn');

/* ---------- the blue bar: a long band name gets smaller, then two lines ---------- */
const name=document.getElementById('bhName');
function fit(){ btn.classList.toggle('wide',name.closest('.bandhead').clientWidth>=480); name.classList.remove('two'); let z=25; name.style.removeProperty('font-size'); const size=()=>name.style.setProperty('font-size',z+'px','important'); while(z>21&&name.scrollWidth>name.clientWidth+1){ z--; size(); } if(name.scrollWidth>name.clientWidth+1){ name.classList.add('two'); z=20; size(); } }
new MutationObserver(fit).observe(name,{childList:true,characterData:true,subtree:true}); new ResizeObserver(fit).observe(name.parentNode);

if(METONLY||SBX.demo){ btn.hidden=true; return {}; }
const raw=SBX.raw, rj=k=>{ try{ return JSON.parse(raw.get(k)||'null'); }catch(e){ return null; } }, wj=(k,v)=>v==null?raw.del(k):raw.set(k,JSON.stringify(v));

/* ---------- THE SERVER: the only part that knows which one it is. To move to another one, write these two again ----------
   send(code,spot): keeps the newest spot of a band. Only the director who owns the code, or an instructor they picked for it, can (the database's rule checks it).
   listen(code,got): calls got(spot) now and after every change; returns what stops it. Every spot a phone gets is one read of the free 50,000 a day. */
const PROJECT='field-commander-caddf';
const NET={
  async send(code,spot){ const a=new AbortController(), q=setTimeout(()=>a.abort(),10000); try{ const t=await (window.FCStaff&&FCStaff.reh?FCStaff:FCSave.auth).pass(), r=await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/live/${code}`,{method:'PATCH',signal:a.signal,headers:{authorization:'Bearer '+t,'content-type':'application/json'},body:JSON.stringify({fields:{j:{stringValue:JSON.stringify(spot)}}})}); if(!r.ok) throw new Error('rehearsal '+r.status); }finally{ clearTimeout(q); } },
  listen(code,got){ let stop=null, dead=false, wait=30000, tm=0;
    const go=()=>{ if(dead) return; stop=fcWatch(PROJECT,'live/'+code,d=>{ wait=30000; let s=null; try{ s=d&&JSON.parse(d.j); }catch(e){} if(!dead&&s) got(s); },()=>{ stop=null; if(!dead){ tm=setTimeout(go,wait); wait=Math.min(wait*2,600000); } }); };
    const load=()=>{ if(window.fcWatch) return go(); const s=document.createElement('script'); s.src='/lib/fire-live.js'; s.onload=go; s.onerror=()=>{ s.remove(); if(!dead){ tm=setTimeout(load,wait); wait=Math.min(wait*2,600000); } }; document.head.appendChild(s); };
    load(); return ()=>{ dead=true; clearTimeout(tm); if(stop) stop(); }; }};

/* ---------- who this device is ---------- */
const P=()=>window.FCPub||{};
function role(){ const a=rj('fc_acct'), p=rj('fc_pub'), j=rj('fc_join'); if(!STU&&a&&p&&p.code&&p.uid===a.uid) return {lead:true,code:p.code}; return j&&j.code?{lead:!!(window.FCStaff&&FCStaff.reh),code:j.code}:null; }   // an instructor the director picked leads too
const isRemote=()=>!!(window.fcRemote&&fcRemote.isRemote());
let on=raw.get('fc_rehon')==='1';
const live=()=>!!(playing||testing||metLive());

/* ---------- is there service? ----------
   A phone with a weak signal says it is connected and nothing comes through, so the site is asked for one small file. Only while it matters: REHEARSAL is on, or Settings is open. Never while the metronome plays */
let sig=navigator.onLine!==false, asking=false, askedAt=0, open=false;
const SET=document.getElementById('settings');
function signal(y){ if(y===sig) return; sig=y; btn.hidden=!y; if(y) retry=0; listen(y); }
async function look(){ if(asking||document.hidden) return; asking=true; askedAt=Date.now(); let y=false; const a=new AbortController(), q=setTimeout(()=>a.abort(),5000);
  if(navigator.onLine!==false) try{ y=(await fetch('/manifest.webmanifest?fcc='+Date.now(),{cache:'no-store',signal:a.signal})).ok; }catch(e){} clearTimeout(q); asking=false; signal(y); }
addEventListener('offline',()=>signal(false)); addEventListener('online',look);
const watch=()=>{ if(live()) return; const o=SET.open; if(o&&!open||(o||on)&&Date.now()-askedAt>(sig?20000:8000)) look(); open=o; };

/* ---------- LEAD ---------- */
const SETTLE=800;   // stepping through five sets is one change, not five
let base=null, was=false, pend=null, due=0, sent='', busy=false, retry=0, picked=null;
const setName=i=>({s:SETS[i].l,...(SETS[i].added?{x:1}:{})});
function runOf(id){ if(!id||id==='move') return null; if(id==='show'||id.startsWith('p:')) return id; const [a,z]=rangeOf(id); return [setName(a),setName(z)]; }
const at=p=>{ const i=setIdxAtCount(p+1e-6); return {...setName(i),o:Math.round((p-SETS[i].s)*100)/100}; };
// where the director is. Nothing loaded, or a practice chain of their own: no spot
function spot(){ if(!SETS.length||ZERO&&!D.fromFiles||FC.mode!=='field'||(FC.metChain&&!RUN.id)||dlState()==='own') return null; const met=!onDrill(), id=FC.metChain?RUN.id:prefs.run||'show';
  if(!FC.metChain&&(met||(!MU.on&&dlState()==='none'))) return null; const r=runOf(id); if(!r) return null;
  return {r,...at(count),m:MU.on?'music':'drill'}; }
const want=s=>{ pend=s; due=Date.now()+SETTLE; };
function lead(){ const now=Date.now();
  if(picked!=null){ const p=picked; picked=null; const r=runOf(RUN.id); if(r){ base=null; want({r,...at(p),m:MU.on?'music':'drill'}); } }
  if(live()) was=true;
  else { const s=spot(), k=s&&JSON.stringify(s);
    was=false;   // it just stopped: every screen stands where it stopped, so go there
    if(k&&k!==base){ base=k; want(s); } }
  if(sig&&pend&&now>=due&&!busy&&now>=retry) push(); }
async function push(){ const w=role(); if(!w||!w.lead) return; const s=pend, k=JSON.stringify(s); if(k===sent){ pend=null; return; } busy=true;
  try{ await NET.send(w.code,{on:1,t:Date.now(),n:P().n||0,...s}); sent=k; if(pend===s) pend=null; }catch(e){ retry=Date.now()+5000; look(); } busy=false; }
// a block or measure picked on the Met, also while it plays
{ const _r=runFromBeat; runFromBeat=function(j){ const v=_r.apply(this,arguments); if(on&&C2.on&&BT[j]) picked=Math.max(j>0?BT[j-1].p:SETS[0].s,BT[j].p-1); return v; }; }

/* ---------- FOLLOW ---------- */
let stop=null, todo=null, tried=0, mode=null;
const OPENED=P().n||0, mark=s=>s.t+'|'+OPENED;   // a spot counts as done only for the show this page opened with: when a newer show opens the page again, the same spot is gone to again
const find=q=>q&&typeof q.s==='string'?SETS.findIndex(x=>x.l===q.s&&!!x.added===!!q.x):-1;
const covered=()=>document.body.classList.contains('mobuild')||FC.mode!=='field'||!!document.querySelector('#fcPop,#rmPop')||isRemote();
function got(s){ if(!s.on||mark(s)===raw.get('fc_rehseen')) { todo=null; return; } todo=s; follow(); }
async function follow(){ const s=todo; if(!s||live()||covered()) return;   // waits: looked at again every second until it can
  if(s.n>(P().n||0)&&tried!==s.n&&P().check){ tried=s.n; try{ if(await P().check({now:true})) return; }catch(e){} if(todo!==s||live()||covered()) return; }   // a newer show was published: it comes first (the page opens again with it, and gets this spot again)
  todo=null; raw.set('fc_rehseen',mark(s)); try{ apply(s); }catch(e){ console.error(e); } }
function apply(s){ const i=find(s); if(i<0) return;
  let id=null; if(s.r==='show') id='show'; else if(typeof s.r==='string'&&PARTS.includes(s.r.slice(2))) id=s.r; else if(Array.isArray(s.r)){ const a=find(s.r[0]), z=find(s.r[1]); if(a>=0&&z>a) id=`v:${a}:${z}`; } if(!id) return;
  // Drill or Music goes along when the director changes it, so a player who likes the other one keeps it. No music for this phone (the guard): it stays on the Drill
  if(s.m!==mode){ mode=s.m; raw.set('fc_rehmode',mode); if(s.m==='drill'?MU.on:!MU.on&&window.fcPart&&fcPart.can()) fcRehearsal(s.m); }
  if(!FC.metChain||RUN.id!==id) metLoadRun(id,true);
  const full=document.body.classList.contains('mufull'), up=!MU.on&&isPhoneDev()&&nIH()>nIW(), top=i+1<NS?SETS[i+1].s-.01:SETS[i].s, o=Math.max(0,+s.o||0);
  // an upright phone has no Drill: its Met marks the block that starts there
  if(up){ if(onDrill()) fcGo('met'); mcGo('sets'); } else if(!onDrill()&&!full) fcGo('drill');
  cur=i; count=o?Math.min(top,SETS[i].s+o):SETS[i].s; lastPanel=-1; render(); drawLoopZone(); infoLine();   // not goSet: on an upright phone that one goes to the Met
  if(up) trMark(true); }

/* ---------- on and off ---------- */
const ui=()=>{ btn.classList.toggle('on',on); btn.setAttribute('aria-pressed',on); };
function listen(go){ if(stop){ stop(); stop=null; } const w=role(); if(go&&sig&&on&&w&&!w.lead&&!document.hidden) stop=NET.listen(w.code,got); }   // a phone in a pocket doesn't listen; it catches up when it is opened
function start(){ mode=raw.get('fc_rehmode'); base=null; sent=''; listen(true); }
btn.onclick=()=>{ const w=role(); if(!on&&!w){ FCLook.tell(STU||raw.get('fc_join')?'Join your band first.':'Rehearsal follows the show you publish. Publish your show first.'); return; }
  on=!on; raw.set('fc_rehon',on?'1':'0'); ui(); if(on){ raw.del('fc_rehseen'); raw.del('fc_rehmode'); start(); return; }
  listen(false); todo=pend=null; if(w&&w.lead) NET.send(w.code,{on:0,t:Date.now()}).catch(()=>{}); };   // off: nobody who opens the app later is taken anywhere
document.addEventListener('visibilitychange',()=>{ listen(!document.hidden); if(on) look(); });
setInterval(()=>{ watch(); if(!on) return; const w=role(); if(!w) return; if(w.lead){ if(!isRemote()) lead(); } else if(todo) follow(); },250);
btn.hidden=!sig; ui(); if(on) start();

return {get on(){ return on; },end(){ if(on) btn.click(); },role}; })();
