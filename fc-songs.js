/* OTHER MUSIC: stand tunes, parade music and everything else that isn't in the show.
   The songs are the MusicXML files in the band's Other Music folder in Google Drive, and the folders inside it are the sections here, whatever they are called. CHECK FOR NEW (gdCheck in Rehearsal.html) lists the files;
   this file reads the ones that are new or changed, makes a chain of blocks out of each one, and keeps it on this device (fc_om). The sheet music is drawn by fc-pages.js like the show's. No AI, and nothing is sent anywhere.
   A song is played by the chain engine in Rehearsal.html like any chain: nothing here keeps time. It is never part of the show, a rehearsal list or BUILD.
   fc_om = {v, s:{file id: {t: changed in Drive, n: file, name, pg: the score for fc-pages.js, B: blocks, say: what to check}}}.
   A block: {nm, ts, sh, off, q0, q1, bars, m, a}: ts = the beats it has; sh, off = the bar it is a part of and how many beats into it it starts (a pickup); q0, q1 = quarter notes a minute at its start and end (null: the file says none); m = the printed number of its first measure; a = where that is in the file. */
window.FCSongs=(()=>{
const V=1, KEY='fc_om', rd=()=>{ try{ const o=JSON.parse(localStorage.getItem(KEY)||'null'); if(o&&o.v===V&&o.s) return o.s; }catch(e){} return {}; };
if(METONLY) return {cur:null,on:()=>null,blocks:{}};
let S=rd(), err={}, busy=false, left=0, again=false, cur=null, pend=null;
const isXml=n=>/\.(musicxml|mxl|xml)$/i.test(n), isSheet=n=>/\.(musicxml|mxl|xml|pdf|sibz?|musx?|mscz)$/i.test(n)&&!/^\./.test(n), base=n=>n.replace(/\.[^.]+$/,'').replace(/_/g,' ').replace(/\s+/g,' ').trim();
const keep=()=>localStorage.setItem(KEY,JSON.stringify({v:V,s:S}));
const files=()=>((GD.files||{})['Other Music']||[]).filter(f=>isSheet(f.n)), idle=()=>!(playing||testing||C2.on), remote=()=>!!(window.fcRemote&&fcRemote.isRemote()), reader=()=>!STU&&!SBX.demo&&!remote();

/* ---------------- a score becomes blocks ----------------
   A new block at every rehearsal mark, tempo, meter and rit.; with no marks at all, every 8 measures. Repeats and D.S./D.C. are written out in the order they are played, and a mark that comes again says so (A 2ND). */
const ORD=['','','2ND','3RD'], nth=n=>ORD[n]||n+'TH', gcd=(a,b)=>b?gcd(b,a%b):a;
// D.S. and D.C., "to Coda" and Fine: the measures they are in. From the file's own playback marks, else from the words and signs on the page
function jumps(text){ const x=new DOMParser().parseFromString(text,'application/xml'), R={segno:[],coda:[],to:[],fine:[],j:[]}, put=(l,i)=>{ if(!l.includes(i)) l.push(i); };
  x.querySelectorAll('score-partwise > part').forEach(p=>[...p.children].filter(m=>m.nodeName==='measure').forEach((m,i)=>{
    m.querySelectorAll('direction-type > segno').forEach(()=>put(R.segno,i)); m.querySelectorAll('direction-type > coda').forEach(()=>put(R.coda,i));
    m.querySelectorAll('sound').forEach(s=>{ const a=k=>s.hasAttribute(k); if(a('segno')) put(R.segno,i); if(a('coda')) put(R.coda,i); if(a('tocoda')) put(R.to,i); if(a('fine')) put(R.fine,i); if(a('dacapo')||a('dalsegno')) R.j.push({i,k:a('dacapo')?'dc':'ds',al:''}); });
    const w=[...m.querySelectorAll('direction-type > words')].map(e=>e.textContent.trim()).filter(Boolean); for(const t of [...w,w.join(' ')]){ const j=/\b(D\.? ?S\.?|dal segno|D\.? ?C\.?|da capo)(?=\s|$)/i.exec(t); if(j&&/^d\.? ?[sc]|^da/i.test(t)) R.j.push({i,k:/s/i.test(j[1])?'ds':'dc',al:/coda/i.test(t)?'coda':/fine/i.test(t)?'fine':''}); else if(/^to coda/i.test(t)) put(R.to,i); else if(/^fine\b/i.test(t)) put(R.fine,i); else if(/^(the )?coda$/i.test(t)) put(R.coda,i); } }));
  for(const k of ['segno','coda','to','fine']) R[k].sort((a,b)=>a-b); return R; }
// the order the measures are played in: [index in the file...], and what couldn't be worked out
function order(sc,text,lab){ const M=sc.M, J=jumps(text), say=[]; if(!J.j.length) return {ord:sc.ord,say};
  const at=Math.min(...J.j.map(j=>j.i)), js=J.j.filter(j=>j.i===at), k=js.some(j=>j.k==='ds')?'ds':'dc', al=(js.find(j=>j.al)||{}).al||'', nm=(k==='ds'?'D.S.':'D.C.')+(al?` al ${al==='fine'?'Fine':'Coda'}`:''), no=w=>{ say.push(`${nm} at m. ${lab(at)}: the file has no ${w}, so it plays straight through`); return {ord:sc.ord,say}; };
  if(new Set(J.j.map(j=>j.i)).size>1) return no('single jump (there is more than one)'); const from=k==='dc'?0:J.segno.filter(i=>i<=at).pop(); if(from===undefined) return no('segno sign');
  let out=at, to=null; if(al==='fine'){ out=J.fine.find(i=>i>=from); if(out===undefined) return no('Fine'); }
  if(al==='coda'){ const c=J.coda.find(i=>i>at), t=J.to.find(i=>i>=from&&i<=at); out=t!==undefined?t:J.coda.find(i=>i>=from&&i<=at); if(c===undefined) return no('Coda after it'); if(out===undefined) return no('“To Coda”'); to=c; }
  const last=sc.ord.lastIndexOf(at); if(last<0) return no('place for it'); const o=sc.ord.slice(0,last+1);
  // the second time through: no repeats, and the last ending
  for(let i=from;i<M.length;i++){ if(M[i].end){ let z=i+1; while(z<M.length&&!M[z].end&&!M[z-1].rb) z++; if(z<M.length&&M[z].end&&M[i].rb|M.slice(i,z).some(m=>m.rb)){ i=z-1; continue; } } o.push(i); if(al&&i===out) break; }
  if(to!==null) o.push(...sc.ord.slice(last+1).filter(i=>i>=to)); say.push(`${nm} at m. ${lab(at)}`); return {ord:o,say,to}; }
function make(sc,text){ const M=sc.M, f0=parseInt(M[0].lab)||0, run=M.every((m,i)=>+m.lab===(parseInt(M[0].lab)+i)); if(!run) M.forEach((m,i)=>m.lab=String((Number.isFinite(parseInt(M[0].lab))?f0:1)+i));   // numbers that don't run in order: counted from the first one
  const first=+M[0].lab, lab=i=>first+i, {ord,say,to=null}=order(sc,text,lab), T=[], any=M.some(m=>m.reh); let t=null; M.forEach((m,i)=>{ if(m.bpm) t=m.bpm; T[i]=t; });
  const words=(i,re)=>M[i].w.some(w=>re.test(w[0])), SLOW=/^(molto |poco )?(rit|rall)/i, FAST=/^(molto |poco )?(accel|string)/i, BACK=/^(a tempo|tempo (i|1|primo))\b/i;
  // where a rit. or an accel. goes, and to what tempo: up to the next tempo (4 measures at most, 8 when it leads to a written tempo), or the end of the song when that is near. A rit. with no tempo after it slows down 15%, like the show's
  const bend=new Map(); for(let p=0;p<ord.length;p++){ const i=ord[p], dn=words(i,SLOW), up=!dn&&words(i,FAST); if(!dn&&!up||T[i]==null||bend.has(p)) continue;
    let z=p+1; while(z<ord.length&&z-p<9&&!M[ord[z]].bpm&&!words(ord[z],BACK)) z++; const nx=z<ord.length&&M[ord[z]].bpm&&!words(ord[z],BACK)?M[ord[z]].bpm:0, hit=nx&&(dn?nx<T[i]:nx>T[i])?nx:0, far=z<ord.length&&z-p<9||z===ord.length;
    if(up&&!hit){ say.push(`accel. at m. ${lab(i)}: the file doesn’t say how fast, so it stays even`); continue; } const n=hit?z-p:far&&z-p<=4?z-p:1, b={a:T[i],b:hit||Math.round(T[i]*.85*10)/10,nm:dn?'RIT.':'ACCEL.'}; if(dn&&!hit) say.push(`rit. at m. ${lab(i)}: the file doesn’t say how much, so it slows 15%`); for(let q=p;q<p+n;q++) bend.set(q,b); }
  // the beats a measure really has. One that is short is a pickup, or the end of a bar that began with one
  const len=(i,prev)=>{ const [a,b]=M[i].ts.split('/').map(Number); let n=M[i].q*b/4, d=b, k=1; while(!Number.isInteger(Math.round(n*1e3)/1e3)&&d<32){ n*=2; d*=2; k*=2; } n=Math.max(1,Math.round(n)); if(n>=a*k) return {ts:[n,d]}; const off=prev===null?a*k-n:prev.sh&&prev.sh[0]===a*k&&prev.sh[1]===d&&prev.off+prev.ts[0]+n===a*k?prev.off+prev.ts[0]:0; return {ts:[n,d],sh:[a*k,d],off}; };
  const B=[], seen={}; let c=null, was=null, prev=null, n8=0; ord.forEach((i,p)=>{ const L=len(i,prev), b=bend.get(p), q=b?0:T[i], jump=was!==null&&i!==was+1, mark=M[i].reh, eight=!any&&c&&!L.sh&&!b&&c.n>=8, kind=JSON.stringify([L.ts,L.sh,L.off,b?'b'+[...bend].find(x=>x[1]===b)[0]:q]);
    if(!c||mark||jump||eight||kind!==c.kind||L.sh){ const pick=L.sh&&L.off&&!p; let nm=b?b.nm:pick?'PICKUP':mark?String(mark).toUpperCase():jump&&i===to?'CODA':any&&!p||any&&p===1&&c&&c.pick?'INTRO':'M. '+lab(i); if(!b&&!pick){ seen[nm]=(seen[nm]||0)+1; if(seen[nm]>1) nm+=' '+nth(seen[nm]); }
      c={kind,pick,n:0,o:{nm,ts:L.ts,...(L.sh?{sh:L.sh,off:L.off}:{}),q0:b?b.a:T[i],q1:b?b.b:T[i],bars:0,m:lab(i),a:i}}; B.push(c); }
    c.n++; c.o.bars++; was=i; prev=L; });
  const ferm=[...new Set(ord)].filter(i=>M[i].ferm&&i!==ord[ord.length-1]).map(lab); if(ferm.length) say.push(`hold over m. ${ferm.slice(0,6).join(', ')}: the metronome doesn’t wait there`);
  return {B:B.map(x=>x.o),say:[...new Set(say)]}; }

/* ---------------- reading the files ---------------- */
let wakeUp=0; const later=ms=>{ clearTimeout(wakeUp); wakeUp=setTimeout(sync,ms); }, calm=async()=>{ while(!idle()) await new Promise(r=>setTimeout(r,1500)); };
async function one(f){ const r=await FCShow.readFile(f); if(!r||!r.score) throw new Error('This file can’t be read. Export it again as MusicXML.'); await calm(); const m=make(r.score,r.text); if(!m.B.length) throw new Error('This file has no measures.'); const {...pg}=await FCPages.add(r.text,r.score); S[f.id]={t:f.t,n:f.n,name:base(f.n),pg,...m}; delete err[f.id]; }
async function sync(){ if(!reader()||!GD.id||!GD.files) return; if(busy){ again=true; return; } const want=files().filter(f=>isXml(f.n)&&GD.sel[f.id]), ids=new Set(files().map(f=>f.id)); let ch=false; if(GD.first===false) for(const id in S) if(!ids.has(id)){ delete S[id]; ch=true; }
  const todo=want.filter(f=>!S[f.id]||S[f.id].t!==f.t||S[f.id].gone); want.forEach(f=>{ const s=S[f.id]; if(s&&s.n!==f.n){ s.n=f.n; s.name=base(f.n); ch=true; } }); if(ch) try{ keep(); }catch(e){} if(!todo.length){ paint(); drawAll(); return; }
  busy=true; left=todo.length; paint(); let net=false; try{ await anaLib(); for(const f of todo){ await calm(); try{ await one(f); const c=S[f.id]; try{ keep(); }catch(e){ delete S[f.id]; throw new Error('This device has no room for more songs.'); } if(cur&&cur.id===f.id&&c) use(f.id); }catch(e){ if(/internet|Failed to fetch/i.test(e.message)) net=true; else err[f.id]=e.message; console.warn(f.n,e); } left--; paint(); } }catch(e){ net=true; }
  busy=false; left=0; paint(); if(again){ again=false; sync(); } else if(net) later(60000); else drawAll(); }
// every song's pages, drawn ahead so they are there with no signal and while the metronome plays. One after the other, after the show's own, and only while nothing plays (FCPages.hold)
let drawing=false; async function drawAll(){ if(drawing||!window.FCPages) return; drawing=true; try{ for(const id of Object.keys(S)){ const s=S[id]; if(!s||!s.pg) continue; await calm(); const m={mv:[s.pg],lines:[linesOf(s.pg)],stand:{}}, o={scores:!isPhoneDev(),tell(){}}; await FCPages.ready(m,o); } }catch(e){ console.warn(e); } drawing=false; }
// its score file is gone from this device (the browser cleared it): read it from Drive again
function redo(s){ if(!s||!S[s.id]) return; S[s.id].gone=1; sync(); }

/* ---------------- a song on the Met ---------------- */
const BL={}, name=s=>s.name, sec=id=>{ const f=files().find(f=>f.id===id); return f&&f.sub||''; }, needs=s=>s.B.some(b=>b.q0==null)&&!(GD.om&&GD.om[s.id]), r1=v=>Math.round(v*10)/10;
// its chain: the tempos in the Met's own way of counting them (Settings can say that 6/8 goes by the dotted quarter). Made again each time it is shown, so a change in Settings or a new tempo is in it
function chain(id,o){ const s=o||S[id]; if(!s) return null; const own=GD.om&&GD.om[id]||o&&o.own||120; return {id:'om:'+id,name:s.name,v2:1,om:o?o.sub||'':sec(id),items:s.B.map((b,k)=>{ const bid='om:'+id+'.'+k, f=c2Span(1,b.ts)/(240/b.ts[1]), q=v=>r1((v==null?own:v)*f); BL[bid]={id:bid,name:b.nm,ts:b.ts,a:q(b.q0),b:q(b.q1),bars:b.bars,chg:'smooth',crv:'lin',...(b.sh?{sh:b.sh,off:b.off}:{})}; return {t:'ref',id:bid,om:b}; })}; }
// the lines of its score, named the way the show's are (musicOf in fc-show.js)
const linesOf=pg=>pg.P.map((p,i)=>[p.n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),p.n,p.s||'other',p.f||'s',p.st,i]);
function use(id,o){ const s=o||S[id]; if(!s){ cur=null; return; } const ch=chain(id,o), pos=[], start=[], mv='om:'+(s.pg?s.pg.h:id); s.B.forEach((b,it)=>{ start.push(pos.length); const F=b.sh||b.ts; for(let r=0;r<b.bars;r++) for(let k=0;k<b.ts[0];k++) pos.push({mv,n:b.m+r,b:k+1+(b.off||0),bar:F[0],ts:F.join('/'),j:pos.length,p:pos.length,it}); });
  cur={id,name:s.name,chain:ch,blocks:BL,B:s.B,pg:s.pg,mv,pos,start,lines:s.pg?linesOf(s.pg):[],guest:!!o}; }
const on=()=>cur&&FC.metChain&&!RUN.id&&!C2UI.unl&&FC.mode==='field'?cur:null;
async function load(id){ const s=S[id]; if(!s) return; if(needs(s)){ const v=await FCLook.ask(`How fast is ${s.name}? The file has no tempo. Quarter notes a minute:`,'',{num:1}), n=parseFloat(v); if(!(n>=20&&n<=400)){ if(v!=null&&v.trim()) await FCLook.tell('Type a number from 20 to 400.'); return; } GD.om={...(GD.om||{}),[id]:n}; gdSave(); }
  pend=()=>use(id); metLoadChain(Math.max(0,CHS.sel)); if(s.say&&s.say.length&&!s.told){ s.told=1; try{ keep(); }catch(e){} if(!remote()) FCLook.tell('Check this with the score. '+s.say.map(x=>x[0].toUpperCase()+x.slice(1)).join('. ')+'.'); } }
// on a phone that is the remote of another one: that one sends the song along
function guest(o){ if(!o||cur&&cur.id===o.id&&cur.guest&&JSON.stringify(cur.B)===JSON.stringify(o.B)) return; pend=()=>use(o.id,o); metLoadChain(Math.max(0,CHS.sel)); }
const spec=()=>{ const c=on(), s=c&&S[c.id]; return s?{id:c.id,name:s.name,sub:sec(c.id),own:GD.om&&GD.om[c.id]||0,B:s.B}:null; };
// every other thing that gets loaded takes the song's place
{ const _c=metLoadChain; metLoadChain=function(i){ const p=pend; pend=null; cur=null; if(p) p(); return _c(i); }; const _r=metLoadRun; metLoadRun=function(){ cur=null; return _r.apply(this,arguments); }; const _u=metUnload; metUnload=function(){ cur=null; return _u(); }; }
// from here on PLAY starts with block i; while it plays it goes there
function go(i){ const c=on(); if(!c) return; i=Math.max(0,Math.min(c.B.length-1,i)); if(C2.on){ c2Jump(i); return; } C2.cueI=i; C2.cueFrom=C2.i; C2.resume=i; C2.chain=CHS.sel; c2RenderGrid(); playLabel(); }
// where the song is: the beat that sounds, else the block PLAY would start on
function where(){ const c=cur; let live=false, ci=false, e=null, q; if(C2.on&&testing&&ac){ const now=vNow(); for(const x of tLog){ if(x.t<=now) e=x; else break; } if(!e||e.ci) ci=true; else live=true; }
  if(live&&!e.hold){ const s=C2.segs[e.it], a=c.start[e.it]||0; q=c.pos[e.fdb?c.pos.length-1:Math.min(c.pos.length-1,a+Math.max(0,Math.round(e.prog*s.bars*s.ts[0])-1))]; } else q=c.pos[c.start[e&&e.it>=0?e.it:C2.on?C2.i:C2.resume!=null&&C2.chain===CHS.sel?C2.resume:0]||0]; return {q:q||c.pos[0],live,ci,c:q?q.p:0,bpm:live?e.bpm:0}; }

/* ---------------- its blocks on the Met look like the show's (picture 3 of the design) ---------------- */
{ const _s=c2Square; c2Square=function(item,s,i,mini,L){ const el=_s(item,s,i,mini,L), b=item&&item.om; if(mini||!b||!s||!s.ts) return el; const F=b.sh||b.ts, n=b.bars*b.ts[0], g=(c,t)=>`<small class="${c}">${c2Esc(t)}</small>`; el.classList.add('bk3','omb'); el.querySelector('.n').remove(); el.querySelector('.b2').remove();
    el.insertAdjacentHTML('afterbegin',g('ts',F.join('/'))+`<span class="sn">${c2Esc(b.nm)}</span>`); el.querySelector('.mid').insertAdjacentHTML('afterend',g('bc',(b.sh?'':bkN(b.bars,'bar')+', ')+bkN(n,'count'))+g('ms',bkSpan(b.m,b.m+b.bars-1))); return el; };
  const st=document.createElement('style'); st.textContent='#fieldWrap #c2Strip .c2sq.omb .sn{display:block!important;max-width:94%;overflow:hidden;text-overflow:ellipsis}#moSheet .cc.om.kid{margin-left:22px}#moSheet .cc.om.no{opacity:.55;cursor:default}#moSheet .cc.fo .r{align-items:center}#moSheet .cc.fo b{flex:1}#moSheet .cc.fo svg{width:18px;height:18px;flex:none;fill:none;stroke:var(--k-main);stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round}#moSheet .omsw{flex:none;display:flex;gap:0!important}html body #moSheet .omsw button:not(#q1#q2#q3#q4#q5#q6){flex:1 1 0!important;height:40px!important;min-height:0!important;margin:0!important;font:italic 800 20px/1 "FC Head"!important;letter-spacing:.3px!important}#moSheet .omsw[hidden]{display:none!important}'; document.head.appendChild(st); }

/* ---------------- the OTHER MUSIC side of the SONGS list (render() of #moSheet in Rehearsal.html) ---------------- */
let side=null, fold=null, paint=()=>{};
const has=()=>!STU&&!SBX.demo&&!remote(), now=()=>has()&&(side||(on()?'o':'s'))==='o';
function html(card){ const all=files(), good=new Set(all.filter(f=>isXml(f.n)).map(f=>(f.sub||'')+'/'+base(f.n).toLowerCase())), L=all.filter(f=>isXml(f.n)?GD.sel[f.id]:!good.has((f.sub||'')+'/'+base(f.n).toLowerCase())), subs=(GD.subs||[]), c=on(); if(!fold){ fold=new Set(); const o=c&&sec(c.id)||subs.find(s=>L.some(f=>f.sub===s)); if(o) fold.add(o); }
  const row=(f,kid)=>{ const s=S[f.id], k=kid?' kid':''; if(!s||s.t!==f.t&&!s.B) return card('data-x="1"',0,base(f.n),{cls:' om no'+k,sub:!isXml(f.n)?`${/\.pdf$/i.test(f.n)?'PDF':/\.sibz?$/i.test(f.n)?'Sibelius':/\.musx?$/i.test(f.n)?'Finale':'MuseScore'} · needs MusicXML`:err[f.id]?'can’t be read':busy?'getting it ready':'not read yet',strip:' ',d:err[f.id]});
    const ch=chain(f.id); return card(`data-o="${c2Esc(f.id)}"`,c&&c.id===f.id,s.name,{cls:' om'+k,ch,tempo:needs(s)}); };
  const arrow=o=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${o?'M5 9l7 7 7-7':'M9 5l7 7-7 7'}"/></svg>`;
  let h=L.filter(f=>!f.sub).map(f=>row(f)).join(''); subs.forEach(s=>{ const l=L.filter(f=>f.sub===s), o=fold.has(s); h+=`<div class="cc fo" data-fo="${c2Esc(s)}" role="button" aria-expanded="${o}"><div class="r"><b>${c2Esc(s)}</b><span>${l.length} song${l.length===1?'':'s'}</span>${arrow(o)}</div></div>`+(o?l.map(f=>row(f,1)).join(''):''); });
  return h||`<div class="none">${GD.id?'No songs yet. Put MusicXML files in the Other Music folder in Google Drive, then tap CHECK FOR NEW in APP SETUP.':'Add your Google Drive folder in APP SETUP first. Songs come from its Other Music folder.'}</div>`; }

// "play fight song": a song by its whole name, unless the show or a chain has that name
{ const _v=runVoice, eq=x=>String(x).toLowerCase().replace(/[^a-z0-9]/g,''); runVoice=function(raw){ const m=/^\s*(?:start|run|play|go)\s+(?:the\s+)?(.+?)[.!?]*\s*$/i.exec(String(raw)), q=m&&eq(m[1]), id=q&&has()&&!showChains().some(i=>eq(runName(i))===q)&&!CHS.list.some(c=>!c.sub&&eq(c.name)===q)&&Object.keys(S).find(k=>eq(S[k].name)===q);
    if(!id) return _v(raw); if(needs(S[id])){ load(id); return S[id].name; } if(!freeOn||view!=='met'){ setView('met'); setFree(true); } const told=S[id].told; S[id].told=1; load(id); if(!told) delete S[id].told; c2Start(0); return S[id].name; }; window.runVoice=runVoice; }

if(window.FCPages&&reader()){ const h=FCPages.hold.f; FCPages.hold.f=()=>h()||!idle(); }
addEventListener('load',()=>later(8000)); addEventListener('online',()=>later(3000));
return {V,on,load,guest,spec,use,go,where,sync,redo,make,html,has,now,chain,blocks:BL,set side(v){ side=v; },get cur(){ return cur; },get songs(){ return S; },get left(){ return left; },set paint(f){ paint=f; },flip(s){ fold.has(s)?fold.delete(s):fold.add(s); }}; })();
