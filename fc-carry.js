/* What a new show needs before anyone uses it: its beats evened out, and the director's own work moved over from the show before it.
   Rehearsal.html runs this when it opens a show, the setup (admin/index.html) right before it publishes one, so what is sent out is what the app itself would play. */
/* THE MET STAYS EVEN: a show read from the files gets its beats evened out once, the first time it is opened (also one that was already on the device), and is kept that way (D.ev).
   6/8 bars next to 3/4 bars of the same length are counted in 3 like them: the quarter note goes on, where the Met would click eighths (twice as fast).
   Counts of the drill with no music of their own get a beat too (b[6]=1), where the Met would be silent. Nothing moves in time: every count stays where it is. */
function evenBeats(D){ D.ev=2; const B=D.beats, st=D.steady; if(!B||!B.length) return; const t=c=>{ const i=Math.floor(c)-1, f=c-Math.floor(c), g=k=>k<0?st[0]+k*(st[1]-st[0]):k<st.length?st[k]:st[st.length-1]+(k-st.length+1)*(st[st.length-1]-st[st.length-2]); return g(i)+(g(i+1)-g(i))*f; };
  const bars=[]; B.forEach(b=>{ const l=bars[bars.length-1]; if(l&&b[3]===l.n+1&&b[1]===l.mv&&b[2]===l.m&&Math.abs(b[0]-l.p-l.n)<1e-6) l.n++; else bars.push({p:b[0],n:b[3]===1?1:-99,mv:b[1],m:b[2],full:b[4],ts:b[5]}); });
  bars.forEach(x=>{ x.ok=x.n===x.full; x.d=x.ok?t(x.p+x.n)-t(x.p):0; }); const six=x=>x.ok&&x.ts==='6/8'&&x.n===2, like=(x,y)=>y&&y.ok&&y.ts==='3/4'&&y.n===3&&y.mv===x.mv&&Math.abs(y.d/x.d-1)<.02;
  for(let i=0;i<bars.length;i++) if(six(bars[i])){ let z=i; while(z+1<bars.length&&six(bars[z+1])&&bars[z+1].mv===bars[i].mv) z++; if(like(bars[i],bars[i-1])||like(bars[z],bars[z+1])) if(!/^[26]$/.test(((D.ans||{}).six3||{}).v)) for(let k=i;k<=z;k++) bars[k].in3=1; i=z; }
  const in3=new Map(bars.filter(x=>x.in3).map(x=>[x.p,x])), has=new Set(B.map(b=>b[0])), out=[]; let skip=-1;
  B.forEach(b=>{ if(in3.has(b[0])){ for(let k=0;k<3;k++) out.push([+(b[0]+k*2/3).toFixed(4),b[1],b[2],k+1,3,'3/4',0,'6/8']); skip=b[0]+1; } else if(b[0]!==skip) out.push(b); });
  const last=D.sets[D.sets.length-1].s, fill=[]; for(let c=D.sets[0].s+1;c<=last;c++) if(!has.has(c)){ const g=fill[fill.length-1]; if(g&&g.z===c-1) g.z=c; else fill.push({a:c,z:c}); }
  fill.forEach(g=>{ const o=[...out].reverse().find(b=>b[0]<g.a), w=o||out.find(b=>b[0]>g.z), N=g.z-g.a+1, two3=o&&in3.has(Math.round(o[0]-(o[3]-1)*2/3))&&N%2===0, n=two3?N*1.5:N; g.b=[]; for(let k=0;k<n;k++) g.b.push([two3?+(g.a+k*2/3).toFixed(4):g.a+k,w[1],w[2],o?(o[3]+k)%w[4]+1:((k-n)%w[4]+w[4])%w[4]+1,w[4],w[5],1]); });
  D.beats=out.concat(...fill.map(g=>g.b)).sort((a,b)=>a[0]-b[0]);
  (D.mm||[]).forEach((m,i)=>{ if(!m||!i) return; const A=D.sets[i-1].s, Z=D.sets[i].s, l=bars.filter(x=>x.in3&&x.p+x.n>A+1&&x.p<=Z); if(!l.length) return; m.cv=1; const M=new Set(l.filter(x=>x.mv===m.mv).map(x=>x.m)); (m.ts||[]).forEach(q=>{ if(q[0]==='6/8'&&M.has(q[1])) q[0]='3/4'; }); if(m.bar===2){ m.bar=3; m.nb=Math.round(m.nb*1.5); } }); }
/* WHAT IS SHOWN AND WHAT IS CLICKED IN 6/8 (9/8, 12/8) are two things: every count of the bar is shown, and the met clicks the big beats (1 and 4) or all of them, as the director said.
   The stretches of the show in such a meter: i0-i1 = its beats, f-b = its measures, three = there is 3/4 of the same length beside it, v = the answer it plays by ('2' the big beats, '6' all, '3' three quarter notes: evenBeats made those beats already).
   One beat of D.beats is a big beat there (b[4]*3 is the top number). The Met, the music, the Drill and a published copy all go by this */
const sixBeat=b=>{ const q=/^(\d+)\/(8|16)$/.exec(b[5]||''); return !!q&&b[4]*3===+q[1]; };
function sixRuns(D){ const B=D.beats||[], st=D.steady||[], out=[], A=D.ans||{}, t=c=>{ const i=Math.max(0,Math.floor(c)-1), f=c-Math.floor(c); return (st[i]||0)+((st[i+1]||st[i]||0)-(st[i]||0))*f; };
  if(D.ev===1){ const cv=(D.mm||[]).map((m,i)=>m&&m.cv&&i?[D.sets[i-1].s,D.sets[i].s]:null).filter(Boolean); B.forEach((b,i)=>{ const n=B[i+1]; if(b[3]===1&&b[5]==='3/4'&&b[0]%1===0&&n&&n[3]===2&&Math.abs(n[0]-b[0]-2/3)<.01&&cv.some(([a,z])=>b[0]>a&&b[0]<z+1)) for(let k=0;k<3&&B[i+k]&&B[i+k][3]===k+1;k++){ B[i+k][6]=B[i+k][6]||0; B[i+k][7]='6/8'; } }); }   // evened out before the written meter was kept
  B.forEach((b,i)=>{ const w=b[7]||(sixBeat(b)?b[5]:''); if(!w) return; const l=out[out.length-1]; if(l&&l.i1===i-1&&l.ts===w&&l.mv===b[1]&&!l.in3===!b[7]&&b[0]-B[i-1][0]<1.01){ l.i1=i; l.b=b[2]; } else out.push({i0:i,i1:i,f:b[2],b:b[2],ts:w,mv:b[1],in3:!!b[7]}); });
  out.forEach(r=>{ const n=B[r.i0][4], bar=(i,k)=>{ const l=B.slice(i,i+k); return i>=0&&l.length===k&&l[0][3]===1&&l.every(b=>b[5]==='3/4'&&b[1]===r.mv)?t(B[i+k]?B[i+k][0]:l[k-1][0]+1)-t(l[0][0]):0; }, d=B[r.i0+n]?t(B[r.i0+n][0])-t(B[r.i0][0]):0, like=x=>x>0&&d>0&&Math.abs(x/d-1)<.02;
    r.three=r.in3||r.ts==='6/8'&&(like(bar(r.i0-3,3))||like(bar(r.i1+1,3))); r.id=r.three?'six3':'six2'; const v=(A[r.id]||{}).v; r.v=r.in3?'3':v==='6'?'6':'2'; }); return out; }
// how many quarter notes each count lasts: 1 in 4/4, 1½ in 6/8 marched in two
const clenOf=D=>{ const m=new Map(); (D.beats||[]).forEach(b=>{ const [n,d]=(b[5]||b[4]+'/4').split('/').map(Number); m.set(b[0],n&&d&&b[4]?n*4/d/b[4]:1); }); return c=>m.get(c)||1; };
/* WHERE THE DRILL SLOWS AND WHERE THE SCORE DOES: the drill writer's taps next to the score's rits. The debrief asks with it and the met plays by it, so both always mean the same places.
   own/nw: a count of this show without the director's added measures, and back. Gives rits: [[the rit, how much the drill slows there in percent]], add: where only the drill slows {c, a, mv, m, set, d}. r5: how much, the way it is played */
const r5=v=>Math.max(5,Math.min(40,Math.round(v/5)*5)), slowId=(set,m)=>`slow:${set}:${m}`;
function slowSpots(D,own=c=>c,nw=c=>c){ const files=!!(D.fromFiles||D.built), none={rits:[],add:[]}; if(!D.sync||!D.steady||!D.rits||files&&D.sync.length===D.steady.length&&D.sync.every((v,i)=>Math.abs(v-D.steady[i])<1e-3)) return none;   // no taps in the drill: nothing to learn from
  const sy=D.sync0||D.sync, N=sy.length, S=D.sets, B=D.beats||[], len=clenOf(D), q=c=>files?len(nw(c)):1,   // a count that is longer because of its meter (6/8, 3/8) isn't the drill slowing down
    b=c=>60/(sy[c]-sy[c-1])*q(c), med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1], before=a=>med([0,1,2,3,4,5,6,7].map(k=>b(a-8+k))), pctAt=a=>(a<9||a+4>=N)?null:100*(1-((b(a+2)+b(a+3))/2)/before(a)),
    setOf=c=>{ const p=nw(c); for(let i=1;i<S.length;i++) if(S[i].s>=p-1e-6) return S[i].l; return S[S.length-1].l; }, btAt=c=>{ const p=nw(c); return B.find(x=>Math.abs(x[0]-p)<1e-6); },
    busy=p=>D.rits.some(r=>Math.abs(own(r.a)-p)<8)||(D.score||[]).some(y=>y.ctl&&/tempo|freely|m17|rit\+atempo|missing/.test(y.ctl.t)&&Math.abs(own(y.p)-p)<8), add=[]; let last=-99;
  for(let a=9;a<N-12;a++){ const bf=before(a), end=(b(a+2)+b(a+3))/2, af=med([0,1,2,3,4,5,6,7].map(k=>b(a+4+k))); if(!(end<0.85*bf&&af>0.92*bf&&af<1.12*bf&&b(a+3)<b(a)*0.97)) continue;
    if(a-last<=6){ last=a; continue; } last=a; let s0=a; for(const k of [0,-1,1,-2,2]){ const t=btAt(a+k); if(t&&t[3]===1){ s0=a+k; break; } }
    const t=btAt(s0); if(!t||busy(s0)) continue; add.push({c:s0,a:nw(s0),mv:t[1],m:t[2],set:setOf(s0),d:pctAt(s0)??pctAt(a)}); }
  return {rits:D.rits.map(r=>[r,pctAt(own(r.a))]),add}; }
// the choices for a bar of n eighths, in words (the debrief and the METER box in the Drill): which ones click, and the line under each choice
const sixSay=n=>{ const l=[1,4,7,10,13].slice(0,n/3), c=n===6?'Shows 1 2 3 4 5 6':`Shows 1 to ${n}`; return [l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:'1',l.length>1?`${c}. Clicks the ${l.length} big beats`:`${c}. Clicks the first one`,`${c}. Clicks every eighth note`]; };
function evenKeep(D){ if(D.ev) return; const L=localStorage, was=JSON.stringify({title:D.title,files:1,sets:D.sets.map(s=>({l:s.l,s:s.s,c:s.c,...(s.mus?{mus:1}:{})})),beats:D.beats.map(b=>b.slice(0,4)),rits:D.rits.map(r=>r.a)}), had=L.getItem('fc_showprev'); evenBeats(D);
  // Show Setup's edits and the to-dos hold beat numbers: showCarry moves them over
  try{ if(!had) L.setItem('fc_showprev',was); L.setItem('fc_show',JSON.stringify(D)); }catch(e){ if(!had) L.removeItem('fc_showprev'); console.warn(e); } }
/* A new show in the place of the old one (fc-show.js save, a choice changed in Show Setup, or PUT IT BACK): the director's work moves over by the sets' names. Runs once, before anything reads that work.
   fc_showprev = the show it was made on ('app': the one built in). Chains, the loaded run and the rehearsal's list hold set numbers; Show Setup's edits and the to-dos hold beat numbers; the rits hold counts. */
function showCarry(N){ const L=localStorage, raw=L.getItem('fc_showprev'); if(!raw) return; L.removeItem('fc_showprev'); const J=k=>{ try{ return JSON.parse(L.getItem(k)||'null'); }catch(e){ return null; } }, W=(k,v)=>L.setItem(k,JSON.stringify(v)), lone=raw[0]==='!';   // '!': came with a save from another device, which already moved what goes along with the show
  const O=raw.replace('!','')==='app'?(SBX.zero?null:window.FC_OLD_SHOW):JSON.parse(raw.replace('!','')); if(!O||!N) return; const own=D=>D.sets.filter(s=>!s.mus).map(s=>s.l).join();
  if(own(O)!==own(N)){ if(!lone) ['rm_showed','rm_score','rm_rits','rm_added','rm_sections','rm_run','rm_anchors'].forEach(k=>L.removeItem(k)); return; }
  const adds=(J('rm_added')||[]), names=D=>{ const l=D.sets.map(s=>s.l); adds.forEach(a=>{ const i=a.first?-1:l.indexOf(a.after); if(a.first||i>=0) l.splice(a.first?1:i+1,0,a.l); }); return l; }, on=names(O), nn=names(N), set=i=>{ for(let k=i;k>=0;k--){ const j=nn.indexOf(on[k]); if(j>=0) return j; } return 0; };
  const id=v=>{ const m=/^v:(\d+):(\d+)$/.exec(v); return m?`v:${set(+m[1])}:${set(+m[2])}`:v; }, eq=on.join()===nn.join();
  // a count of the old show in the new one: the same set, the same way into it
  const at=p=>{ let i=O.sets.findIndex(s=>s.s>=p-1e-6); if(i<0) i=O.sets.length-1; let j=N.sets.findIndex(s=>s.l===O.sets[i].l); if(j<0) j=Math.max(0,N.sets.findIndex(s=>s.l===O.sets[Math.max(0,i-1)].l)); const a=i?O.sets[i-1].s:0, b=j?N.sets[j-1].s:0; return Math.min(N.sets[j].s,b+(p-a)); };
  const tag=D=>{ const c={}; return D.beats.map(b=>{ const k=b[1]+'|'+b[2]+'|'+b[3]; c[k]=(c[k]||0)+1; return k+'|'+c[k]; }); }, both=O.files&&(N.fromFiles||N.files), nt=both?new Map(tag(N).map((k,i)=>[k,i])):null, ot=both?tag(O):null;
  const beat=k=>{ k=+k; const b=O.beats[k]; if(!b) return k; if(nt&&nt.has(ot[k])) return nt.get(ot[k]); const p=at(b[0]); let j=N.beats.findIndex(x=>x[0]>=p-1e-6); return j<0?N.beats.length-1:j; }, key=k=>{ const m=/^(k|hL|h)(\d+)$/.exec(k); return m?m[1]+beat(m[2]):k; }, ov=o=>{ const x={}; for(const k in o) x[key(k)]=o[k]; return x; };
  if(!lone){ const s=J('rm_sections'); if(Array.isArray(s)&&!eq) W('rm_sections',s.map(x=>({...x,a:set(x.a),b:set(x.b)})).filter(x=>x.a!==x.b));
    const e=J('rm_showed'); if(e&&e.ov){ e.ov=ov(e.ov); (e.hist||[]).forEach(h=>{ if(h.key) h.key=key(h.key); if(!h.key&&h.before&&!h.add) h.before=ov(h.before); }); (e.vers||[]).forEach(v=>{ if(v.ov) v.ov=ov(v.ov); }); W('rm_showed',e); }
    const r=J('rm_rits'); if(r){ const x={}; for(const k in r){ const q=k[0]==='d'?'d'+at(+k.slice(1)):at(+k); x[q]=r[k]; } W('rm_rits',x); } }
  const pr=J('rm_prefs'); if(pr&&pr.run&&!eq){ pr.run=id(pr.run); W('rm_prefs',pr); } const run=L.getItem('rm_run'); if(run&&!eq) L.setItem('rm_run',id(run)); const h=J('fc_reh'); if(h&&h.shows&&!eq){ h.shows.forEach(x=>x.s=id(x.s)); W('fc_reh',h); }
  const pl=J('fc_plan'); if(Array.isArray(pl)){ pl.forEach(x=>{ if(x.tie&&x.tie.s===(O.title||'')){ x.tie.s=N.title||''; if(typeof x.tie.k==='number') x.tie.k=beat(x.tie.k); } }); W('fc_plan',pl); } }
// the setup's side: does both to the show that was just saved
async function carryNow(){ const p=localStorage.getItem('fc_showprev'); if(!SBX.zero&&(p==='app'||p==='!app')&&!window.FC_OLD_SHOW) await new Promise((ok,no)=>{ const s=document.createElement('script'); s.src='/old-show.js'; s.onload=ok; s.onerror=()=>no(new Error('The show before this one couldn’t be loaded. Check your signal and try again.')); document.head.append(s); });
  const D=JSON.parse(localStorage.getItem('fc_show')); evenKeep(D); D.fromFiles=true; showCarry(D); }
