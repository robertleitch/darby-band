/* ================= v116: Music mode =================
   Settings > Rehearsal > Drill | Music (MU.on, remembered on this device as "fc_rmode"). The Met stays the same; the Drill's place shows the show's music.
   Everything here sits on the Drill's own screen (#dL) and uses the Met's clock: PLAY, tempo and the 1 2 3 4 boxes are the Drill's, nothing here keeps time.
   A show built by RUN (OWN) has its music in D.mus and its pages come from fc-pages.js, drawn from the band's own score files. Nothing in /m/ is used for it.
   /m/ is the music of the show that is built into the app, drawn ahead of time: muGet() is the only place that opens it. Directors can open everything; a student's drill spot picks the section. */
(function(){ if(METONLY) return;
const b=document.body, N=':not('+Array.from({length:30},(_,i)=>'#k'+i).join('')+')', $id=id=>document.getElementById(id);
const mk=(tag,id,html,to)=>{ const e=document.createElement(tag); if(id) e.id=id; if(html) e.innerHTML=html; if(to) to.appendChild(e); return e; };
const lsGet=k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } }, lsSet=(k,v)=>{ try{ if(v==null) localStorage.removeItem(k); else localStorage.setItem(k,v); }catch(e){} };
const ic=(d,w=2.6,x='')=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${x}>${d}</svg>`;
const NOTEI=ic('<path d="M9 18V5.5l11-2.2V16"/><circle cx="6.2" cy="18" r="2.8"/><circle cx="17.2" cy="16" r="2.8"/>',2.2,'class="chi"'), SPKI=ic('<path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18.300 6.300a8 8 0 0 1 0 11.400"/>',2.4),
  FULLI=ic('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), DOWNI=ic('<path d="M5 9l7 7 7-7"/>',3.2), RETI=ic('<path d="M8 5L4 9l4 4M4 9h11a5 5 0 0 1 0 10H9"/>'), XI=ic('<path d="M5 5l14 14M19 5L5 19"/>'), OKI=ic('<path d="M5 12.500l5 5 9-11"/>',3),
  PLI='<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" aria-hidden="true"><path d="M7 4.500v15l12-7.500z"/></svg>', LFI='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 4v16L5 12z"/></svg>', RTI='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4v16l13-8z"/></svg>';

/* ---------- which measure of the music goes with which count of the show ----------
   The app's beats are matched to the bars printed on the music. In Part 4 and the start of Part 5 the printed numbers are 4 higher than the app's (the app calls the first four A to D);
   the sets' counts add up exactly that way. A few sets have no beats in the app: their bars are listed in GAP, [printed bar, counts]. */
const OWN=!!D.fromFiles, MUS=OWN&&window.FCPages&&D.mus||null, sNo=k=>+k.slice(1), KEY=OWN?(MUS?MUS.mv.map((_,i)=>'s'+i):[]):['m12','m3','m4','m5'], MAIN=OWN?'s0':'m3', GAP={'36':['m4',[1,4],[2,4],[3,4],[4,4]],'40':['m4',[16,3],[17,4]],'42A':['m4',[26,4],[27,4]],'43':['m4',[28,6],[29,6]],'51A':['m4',[49,2],[50,3],[51,2],[52,3],[53,2],[54,3],[55,2],[56,3]],'56A':['m5',[13,2]]};
let POS=null, HAS=false;
function posBuild(){ if(POS) return POS; HAS=OWN?!!MUS&&MUS.mv.some(Boolean):!!MV[3]&&!MV[4]&&(MV[1].reh||[]).join()==='7,10,14,19,22,26,30,33,36,41,44,48'; POS=[]; let half=null; const own=D.fromFiles;   // own: a show read from the band's files has the printed numbers already
  BT.forEach((t,j)=>{ let n=parseInt(t.m,10)||1; if(t.mv===2&&!own) n+=4;
    if(t.mv===2&&t.ts==='2/4'&&!own){ if(half==null) half=0; n=42+(half>>2); half++; }   // set 49: the app has four 2/4 bars where the music has two of 4/4
    // a measure the director added has no music of its own: the page stays where it is
    const o=addAt(t.p)&&POS[POS.length-1], k=KEY[t.mv]||(o?o.mv:KEY[0]||'m12'); if(o) n=o.n; const add=!!addAt(t.p);
    const w=t.x&&!o&&POS[POS.length-1]; POS.push({p:t.p,mv:w?w.mv:k,n:w?w.n:n,b:w?w.b:t.b,bar:w?w.bar:t.bar,ts:t.ts,j,add}); });   // t.x: counts with no music, the page waits on the last note
  SETS.forEach((s,i)=>{ const g=!own&&GAP[s.l]; if(!g||!i) return; const A=SETS[i-1].s, tot=g.slice(1).reduce((x,y)=>x+y[1],0), k=(s.s-A)/tot; if(POS.some(q=>q.p>A+1e-6&&q.p<=s.s+1e-6)) return; let c=0;
    g.slice(1).forEach(([n,len])=>{ POS.push({p:A+1+c*k,mv:g[0],n,b:1,bar:len,ts:'',j:null}); c+=len; }); });
  POS.sort((x,y)=>x.p-y.p); let o=null, c=0;   // an added measure after printed bar 40 is 40.01, 40.02 ... (0.01 before the first bar; after bar 26 at the very end)
  POS.forEach((q,i)=>{ if(!q.add){ o=q; c=0; return; } if(q.b===1) c++; const l=o||POS.find(z=>!z.add); q.mv=l.mv; q.n=Math.round(((o?(o.mv==='m5'&&o.n>=21?26:o.n):0)+c/100)*100)/100; }); return POS; }
// the printed measures between two sets ("m. 1–53"; bare: only the numbers), or of the app's beats j1 to j2. Nothing when this show has no music here
const spanOf=(l,ends)=>{ const r=[]; l.forEach(q=>{ const x=r[r.length-1]; if(x&&x.mv===q.mv) x.z=q.n; else r.push({mv:q.mv,a:q.n,z:q.n}); }); return r.map(x=>{ const z=ends&&x.mv==='m5'&&x.z>=21?26:x.z; return x.a===z?String(z):x.a+'–'+z; }); };   // the last page goes on to m. 26 after the drill's last beat
window.fcMuWhere=(a,z,bare)=>{ const l=posBuild(); if(!HAS) return ''; const A=SETS[a].s, B=SETS[z].s, r=spanOf(l.filter(btIn(A,B)),!bare); return bare?r.join(', '):r.map(x=>'m. '+x).join(', then '); };
window.fcMuBars=(j1,j2)=>{ const l=posBuild(); return HAS?spanOf(l.filter(q=>q.j!=null&&q.j>=j1&&q.j<=j2)).join(', '):''; };
/* a song from OTHER MUSIC (fc-songs.js) has its own measures and place: isO = this name is a song's score */
const sgNow=()=>window.FCSongs&&FCSongs.on(), isO=mv=>String(mv).startsWith('om:'), has=()=>HAS||!!sgNow();
const lastPos=c=>{ const a=posBuild(); let lo=-1, hi=a.length; while(hi-lo>1){ const m=(lo+hi)>>1; if(a[m].p<=c+1e-6) lo=m; else hi=m; } return lo; };
// where the music is now: the sounding beat while it plays, else the beat PLAY would start on
function where(){ if(sgNow()) return FCSongs.where(); const a=posBuild(); let live=false, c=count, ci=false, gap=!metLive();
  if(metLive()&&ac){ const now=vNow(); let e=null; for(const x of tLog){ if(x.t<=now) e=x; else break; }
    if(e&&!e.ci){ live=true; const r=metPos(); if(r) c=r.p; else if(e.hold){ let i=a.findIndex(q=>q.j!=null&&q.p>count+1e-6); const p1=i<0?LAST:a[i].p; if(i<0) i=a.length; while(i>0&&a[i-1].j==null) i--; const p0=a[i]&&a[i].j==null?a[i].p:Math.min(count,p1); gap=true; c=p0+Math.max(0,Math.min(.999,(now-e.t)/(e.dur||1)))*(p1-p0); } }
    else ci=true, c=C2.startP!=null?C2.startP:SETS[RUN.a].s; }
  else if(playing) live=true;
  let i; if(live){ i=Math.max(0,lastPos(c)); if(!gap) while(i>0&&a[i].j==null) i--; } else { i=a.findIndex(q=>q.j!=null&&q.p>c+1e-6); if(i<0) i=a.length-1; }
  return {q:a[i],live,ci,c}; }
window.fcWhere=where;
const runId=()=>FC.metChain&&RUN.id?RUN.id:prefs.run||'show';
function span(q){ const sg=sgNow(); if(sg) return sg.pos; const f=id=>{ const r=rangeOf(id), A=SETS[r[0]].s, B=SETS[r[1]].s; return posBuild().filter(btIn(A,B)); }; let l=[]; try{ l=f(runId()); }catch(e){} if(!l.length||(q&&!l.includes(q))) l=f('show'); return l; }

/* ---------- the files ---------- */
const FILES={}, MUV=120; let INFO=null, busyFiles=0;
function muGet(name){ return FILES[name]||(FILES[name]=fetch(`/m/${name}.json?v=${MUV}`).then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); }).catch(e=>{ delete FILES[name]; throw e; })); }
const GL={}; let glSvg=null;
const shapes=g=>{ let h=''; for(const k in g) if(!GL[k]){ GL[k]=g[k]; h+=`<path id="mg${k}" transform="scale(1,-1)" d="${g[k]}"/>`; } if(h) glSvg.querySelector('defs').insertAdjacentHTML('beforeend',h); };
// one instrument's pages, or the score's, in one part of the show. OWN: kept (or drawn now) by fc-pages.js
const ownGet=(mv,kind,W)=>{ const n=mv+kind+W; return FILES[n]||(FILES[n]=FCPages.get(isO(mv)?sgNow().pg:MUS.mv[sNo(mv)],kind,W).then(o=>{ shapes(o.g); return o.s; }).catch(e=>{ delete FILES[n]; throw e; })); };
const scoreOf=(mv,fam,W)=>isO(mv)?ownGet(mv,fam,W):OWN?MUS.mv[sNo(mv)]?ownGet(mv,fam,W):null:muGet(`score-${mv}-${fam}-${W}`), partOf=async(mv,p,W)=>OWN||isO(mv)?ownGet(mv,'p'+p[5],W):(await muGet(`${p[2]}-${W}`))[mv][p[0]];
async function base(){ if(INFO) return; if(OWN){ glSvg=mk('div','muGl','<svg width="0" height="0" aria-hidden="true"><defs></defs></svg>',b); const I={}; MUS.mv.forEach((S,k)=>I['s'+k]=S?{first:S.first,last:S.last,marks:S.marks,parts:MUS.lines[k]}:{first:0,last:0,marks:[],parts:[]}); INFO=I; return; }
  const [i,g]=await Promise.all([muGet('info'),muGet('glyphs')]); Object.assign(GL,g);
  glSvg=mk('div','muGl','<svg width="0" height="0" aria-hidden="true"><defs>'+Object.keys(g).map(k=>`<path id="mg${k}" transform="scale(1,-1)" d="${g[k]}"/>`).join('')+'</defs></svg>',b); INFO=i; }
const FAMS=[['full','FULL SCORE'],['w','WOODWINDS'],['b','BRASS'],['d','DRUMLINE'],['f','FRONT']], HEADS=[['w','WOODWINDS'],['b','BRASS'],['d','DRUMLINE'],['s','SOLO'],['f','FRONT ENSEMBLE'],['pdf','PDF PAGES']];
// a line that is not in every part of the show: the one that plays in its place
const STAND={ts2:'ts',as:'as12',fl:'fl12',cl:'cl12',bcl:'cl12',hn2:'hn1',tps:'tp1',tbs:'tb1'};
const partIn=(mv,id)=>{ if(isO(mv)) return (INFO[mv]?INFO[mv].parts:[]).find(x=>x[0]===id)||null; if(OWN) return FCPages.lineIn(MUS,sNo(mv),id); const l=INFO[mv].parts; return l.find(x=>x[0]===id)||l.find(x=>x[0]===STAND[id])||null; };
const PW=[950,1700,2150,2550], near=(ws,px,want)=>ws.reduce((x,y)=>Math.abs(72*px/y-want)<Math.abs(72*px/x-want)?y:x);

/* ---------- drawing one line of music ---------- */
const X0=200, f1=v=>Math.round(v*100)/100, T1=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;');
function draw(s,W){ let h='';
  for(const k in s.p){ const [w,d]=k.split('|'); h+=`<path d="${s.p[k]}" style="fill:#000!important;stroke:#000!important;stroke-width:${w}px!important${d?`;stroke-dasharray:${d.replace(/ /g,',')}`:''}"/>`; }
  (s.l||[]).forEach(([w,d])=>{ h+=`<path d="${d}" style="fill:none!important;stroke:#000!important;stroke-width:${w}px!important"/>`; });
  (s.o||[]).forEach(o=>{ h+=`<ellipse cx="${o[0]}" cy="${o[1]}" rx="${o[2]}" ry="${o[3]}" style="fill:#000!important"/>`; });
  for(const k in s.g){ const [c,z]=k.split(' '), a=s.g[k]; for(let i=0;i<a.length;i+=2) h+=`<use href="#mg${c}" transform="translate(${a[i]},${a[i+1]}) scale(${z})"/>`; }
  (s.t||[]).forEach(([x,y,an,l])=>{ h+=`<text x="${x}" y="${y}" text-anchor="${['start','middle','end'][an]}">`+l.map(([t,z,bo,it,lz,ox,oy])=>`<tspan${ox!=null?` x="${ox}"`:''}${oy!=null?` y="${oy}"`:''} style="font-size:${z}px!important;font-weight:${bo?700:400}!important;font-style:${it?'italic':'normal'}!important;font-family:${lz?'Leipzig':'&quot;FC Text&quot;'},Inter,sans-serif!important">${T1(t)}</tspan>`).join('')+'</text>'; });
  if(s.cut) h=s.cut(h);
  return `<svg viewBox="${-X0} 0 ${W*10} ${s.h}" preserveAspectRatio="none" style="fill:#000!important">${h}</svg>`; }

/* ---------- measures the director added: cut the line after the printed bar, put the added bars on a line of their own ---------- */
const INK='#1f5fa8'; let clipN=0;
const addRuns=mv=>{ const r=[]; posBuild().forEach(q=>{ if(q.mv!==mv||!(q.n%1)||q.b!==1) return; const a=addAt(q.p), at=Math.floor(q.n), x=r.find(x=>x.at===at&&x.a===a); if(x) x.n.push(q.n); else r.push({at,a,n:[q.n],ts:q.ts}); }); return r; };
window.addBars=(mv,n)=>{ const r=addRuns(mv).filter(r=>r.at===Math.floor(n)); return r.reduce((s,x)=>s+x.n.length,0); };
const headEnd=s=>{ const g=[]; for(const k in s.g){ const c=k.split(' ')[0]; if(/^E0[56]|^E26/.test(c)) for(let i=0;i<s.g[k].length;i+=2) g.push(s.g[k][i]); } g.sort((a,b)=>a-b); let e=g[0]||0; for(const v of g){ if(v-e>720) break; e=v; } return e+190; };
const NT=h=>h.replace(/<text.*?<\/text>/g,'');
const tsG=t=>String(t).split('').map(c=>'E08'+c);
function splitAdds(d,mv,W,view){ const all=addRuns(mv), out=[]; if(!all.length||!d.length) return d;
  const box=(id,x,y,w,h)=>`<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>`, nid=()=>'muc'+(++clipN), F="font-family:'FC Text',Inter,sans-serif!important";
  // the added measures, on lines of their own in this instrument's clef and key
  const added=(s,run)=>{ const z1=view.score==='full'?2.4:view.score?1.7:1, L0=s.m[0][1], hd=headEnd(s), staves=s.s, end=s.m[s.m.length-1][2]-10, per=Math.max(1,Math.floor((W*10-1500)/1900)), top=staves[0][0], bot=staves[staves.length-1][1], perc=view.part&&/snare|tenors|bass|front/.test((partIn(mv,view.part)||[])[2]);
    for(let f=0;f<run.n.length;f+=per){ const ns=run.n.slice(f,f+per), first=!f, x0=hd+(first?480:200), full=Math.min(per,run.n.length), w=(end-hd-480)/full, up=first?420+Math.round(380*z1):420, dy=up-top, u=(c,x,y)=>`<use href="#mg${c}" transform="translate(${x},${y}) scale(0.72)" style="fill:${INK}!important"/>`, id=nid(); let g='', q='';
      staves.forEach(([t,z])=>{ const T=t+dy, sp=(z-t)/4; for(let k=0;k<5;k++) q+=`M${L0} ${T+k*sp}H${x0+w*ns.length}`; ns.forEach((v,k)=>{ q+=`M${x0+w*(k+1)-7} ${T}V${z+dy}`; if(!perc) g+=u('E4E3',x0+w*(k+.5)-100,T+sp); });
        if(first) String(run.ts||'4/4').split('/').forEach((v,r)=>tsG(v).forEach((c,k)=>{ g+=u(c,hd+(perc?130:60)+k*230-(v.length-1)*60,T+sp*(r?3:1)); })); });
      if(first){ const nm=(run.a&&(run.a.nm||run.a.l))||'', lab=(run.a&&run.a.lab)||'', bw=nm.length*230+190, room=(end-L0)/z1-bw-200, fit=lab.length*205>room?` textLength="${room}" lengthAdjust="spacingAndGlyphs"`:'';
        g+=`<g transform="translate(${L0+45},${up-370}) scale(${z1})"><rect x="0" y="-370" width="${bw}" height="370" rx="40" style="fill:${INK}!important"/><text x="${bw/2}" y="-60" text-anchor="middle"><tspan style="font-size:360px!important;font-weight:700!important;fill:#fff!important;${F}">${T1(nm)}</tspan></text><text x="${150+bw}" y="-60"${fit}><tspan style="font-size:370px!important;font-weight:700!important;fill:${INK}!important;${F}">${T1(lab)}</tspan></text></g>`; }
      out.push({h:bot+90+dy,p:s.p,l:s.l,o:s.o,t:s.t,g:s.g,m:ns.map((v,k)=>[v,k?x0+w*k:L0,x0+w*(k+1)]),s:staves.map(([t,z])=>[t+dy,z+dy]),add:true,cut:h=>box(id,-X0,top-260,hd+X0,bot-top+520)+`<g transform="translate(0,${dy})"><g clip-path="url(#${id})">${view.part?NT(h):h}</g></g><path d="${q}" style="fill:none!important;stroke:${INK}!important;stroke-width:16px!important"/>`+g}); } };
  all.filter(r=>r.at<d[0].m[0][0]).forEach(r=>added(d[0],r));
  d.forEach(s=>{ let at=0; const ats=[...new Set(all.map(r=>r.at))].filter(a=>s.m.some(m=>m[0]===a)); if(!ats.length){ out.push(s); return; }
    const hd=headEnd(s), top=s.s[0][0], bot=s.s[s.s.length-1][1];
    const piece=(i,z)=>{ const M=s.m.slice(i,z); if(!M.length) return; const cut=M[M.length-1][2], a=nid(), b2=nid(), last=z>=s.m.length;
      if(!i){ out.push(last?s:{...s,m:M,cut:h=>box(a,-X0,-400,cut+X0+8,s.h+900)+`<g clip-path="url(#${a})">${h}</g>`}); return; }
      const from=M[0][1], sh=hd-from+20; out.push({...s,m:M.map(([v,p,q],k)=>[v,k?p+sh:s.m[0][1],q+sh]),cut:h=>box(b2,-X0,top-260,hd+X0,bot-top+520)+box(a,from+8,-400,last?W*10:cut-from,s.h+900)+`<g clip-path="url(#${b2})">${view.part?NT(h):h}</g><path d="${s.s.map(([t,z])=>[0,1,2,3,4].map(k=>`M${hd-10} ${t+(z-t)/4*k}h40`).join('')).join('')}" style="fill:none!important;stroke:#000!important;stroke-width:13px!important"/><g transform="translate(${sh},0)"><g clip-path="url(#${a})">${h}</g></g>`+(INFO[mv].marks.includes(M[0][0])?'':`<text x="${s.m[0][1]}" y="${top-200}"><tspan style="font-size:360px!important;font-style:italic!important;font-weight:400!important;${F}">${M[0][0]}</tspan></text>`)}); };
    ats.sort((x,y)=>x-y).forEach(a=>{ const z=s.m.findIndex(m=>m[0]===a)+1; piece(at,z); all.filter(r=>r.at===a).forEach(r=>added(s,r)); at=z; }); piece(at,s.m.length); });
  return out; }

/* ---------- a sheet: the lines of music of what is loaded, one under the other ---------- */
class Sheet{ constructor(host){ this.host=host; this.key=''; this.want=''; this.sys=[]; this.hl=mk('i','','',host); this.hl.className='muhl'; this.els=new Map(); }
  // view: {score:'full'|'w'|... } or {part:id}.  l = the bars to show
  async set(key,view,l,px,small,done){ if(this.want===key) return; this.want=key;
    const r=[]; for(const q of l){ let x=r.find(o=>o.mv===q.mv); if(!x) r.push(x={mv:q.mv,a:q.n,z:q.n}); x.a=Math.min(x.a,q.n); x.z=Math.max(x.z,q.n); }
    r.forEach(x=>{ const own=OWN||isO(x.mv); if(own?x.a===INFO[x.mv].first+1:x.a===1) x.a=own?INFO[x.mv].first:0; if(x.z>=INFO[x.mv].last-3||(x.mv==='m5'&&x.z>=21)) x.z=INFO[x.mv].last; });
    const got=await Promise.all(r.map(async x=>{ if(view.score){ const ws=view.score==='full'?[5000,6700,8000]:[3000,4200], W=near(ws,px,view.score==='full'?11:20); return [x,W,await scoreOf(x.mv,view.score,W)]; }
      const p=partIn(x.mv,view.part), W=near(PW,px,small?28:33); return [x,W,p?await partOf(x.mv,p,W):null,p]; }));
    if(this.want!==key) return; this.key=key; this.clear(); this.sys=[]; let y=0; const none=[];
    got.forEach(([x,W,d])=>{ if(!d){ none.push(x.mv); return; } const k=px/(W*10); splitAdds(d,x.mv,W,view).forEach(s=>{ const A=s.m[0][0], Z=s.m[s.m.length-1][0]; if(Z<x.a||A>x.z) return; this.sys.push({mv:x.mv,s,W,k,y,h:s.h*k,A,Z}); y+=s.h*k+Math.round((view.score?520:small?260:420)*k)+6; }); });
    this.H=y; this.none=none; this.px=px; this.view=view; this.host.style.height=Math.ceil(y)+'px'; done&&done(); }
  clear(){ this.els.forEach(e=>e.remove()); this.els.clear(); }
  at(mv,n){ return this.sys.findIndex(s=>s.mv===mv&&n>=s.A&&n<=s.Z); }
  // only the lines on or near the screen are in the page
  show(a,z,off=0){ this.sys.forEach((s,i)=>{ const on=i>=a&&i<=z; let e=this.els.get(i); if(on&&!e){ e=document.createElement('div'); e.className='musy'; e.innerHTML=draw(s.s,s.W); this.host.appendChild(e); this.els.set(i,e); } else if(!on&&e){ e.remove(); this.els.delete(i); return; }
      if(e){ const st=`top:${f1(s.y+off)}px;height:${f1(s.h)}px;width:${f1(this.px)}px`; if(e.dataset.st!==st){ e.dataset.st=st; e.style.cssText=st; } } }); }
  mark(q,a,z,off=0){ const i=this.at(q.mv,q.n), s=this.sys[i], m=s&&i>=a&&i<=z&&s.s.m.find(m=>m[0]===q.n); let st='display:none'; if(m){ const c=s.s.s, one=!this.view.score, t=c[0][0]*s.k-14, bt=c[c.length-1][1]*s.k+(one?16:10); st=`left:${f1((m[1]+X0)*s.k)}px;width:${f1((m[2]-m[1])*s.k)}px;top:${f1(s.y+off+t)}px;height:${f1(bt-t)}px`; }
    if(this.hl.dataset.st!==st){ this.hl.dataset.st=st; this.hl.style.cssText=st; } return i; } }

/* ---------- the screen ---------- */
const css=mk('style'); css.textContent=`
@font-face{font-family:Leipzig;src:url(/leipzig.woff2) format("woff2");font-display:block}
#muP{display:none}
#muGl{position:absolute;width:0;height:0;overflow:hidden}
.musy{position:absolute;left:0;pointer-events:none}.musy svg{display:block;width:100%;height:100%;overflow:visible}
.muhl{position:absolute;background:#4f8fd6;opacity:.2;pointer-events:none;z-index:2}
html body.mumode.dLon #dLf #stage${N},html body.mumode.dLon #dLnx${N},html body.mumode.dLon #dLme${N},html body.mumode.dLon #dLname${N},html body.mumode.dLon #dLf #noteChip${N},html body.mumode.dLon .dotcard${N},html body.mumode.dLon #notePeek${N}{visibility:hidden!important;pointer-events:none!important}
html body.mumode.dLon #dLtab${N},html body.mumode.dLon #dLrail${N},html body.mumode.dLon #dLinfo .r1:not(#muInfo)${N},html body.mumode.dLon #dLinfo #dLme${N}{display:none!important}
html body:not(.mumode) #muInfo${N}{display:none!important}
html body.mumode.dLon #dL${N}{grid-template-columns:minmax(0,1fr) 0!important}
html body.mumode.dLon:not(.pc) #dLf${N}{background:#fff!important}
html body.pc.mumode.dLon #dL${N},html body.pc.mumode.dLon #dLf${N},html body.pc.mumode.dLon #dLbot${N}{background:none!important}
html body.pc.mumode.dLon main${N}{visibility:hidden!important}
html body.pc.mumode.dLon #dLbot${N}{padding-left:14px!important;padding-right:40px!important}
html body.mumode.dLon #dLf #dLbar${N}{z-index:4}
html body.mumode.dLon #muP${N}{display:block!important;position:absolute;left:12px;right:94px;top:0;bottom:4px;z-index:3}
html body.pc.mumode.dLon #dLbar${N}{display:none!important}
html body.pc.mumode.dLon #muP${N}{position:fixed;left:14px;right:auto;top:calc(74px + var(--pcT));bottom:auto;width:calc(100vw - 210px);height:calc(100vh - 226px - var(--pcT) - var(--pcB));box-sizing:border-box;border:1px solid transparent;border-image:var(--k-panel) 14 fill / 14px}
#muH{position:absolute;left:0;right:0;top:8px;height:44px;display:flex;align-items:center;gap:10px;z-index:3;pointer-events:none}
#muH>*{pointer-events:auto}
html body.pc #muH${N}{left:14px;right:14px;top:9px}
html body #muT${N}{flex:0 1 auto;min-width:0;display:flex;align-items:center;gap:8px;color:var(--k-main)!important;margin-right:auto;pointer-events:none}
html body #muT span${N}{font:italic 800 26px/30px "FC Head"!important;letter-spacing:.3px!important;text-transform:uppercase;color:inherit!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:4px}
html body.pc #muT span${N}{font-size:34px!important;line-height:38px!important}
#muT svg{width:24px;height:24px;flex:none}html body.pc #muT svg${N}{width:30px;height:30px}
html body:not(.pc) #muT${N}{margin-right:0}
html body .mubt${N}{box-sizing:border-box!important;height:44px!important;min-height:0!important;min-width:0!important;margin:0!important;padding:0 12px 4px!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:10px!important;flex:none!important;background:none!important;border:1px solid transparent!important;border-radius:0!important;box-shadow:none!important;outline:0!important;border-image:var(--k-ch) 14 fill / 14px!important;color:var(--k-main)!important;font:italic 800 20px/1 "FC Head"!important;letter-spacing:.3px!important;text-transform:uppercase!important;white-space:nowrap;cursor:pointer;touch-action:manipulation}
html body .mubt[hidden]${N},html body #muFam[hidden]${N},html body #muSP[hidden]${N}{display:none!important}
html body .mubt.act${N}{border-image:var(--k-act) 14 fill / 14px!important;color:#fff!important}
html body .mubt.go${N}{border-image:var(--k-go,var(--k-act)) 14 fill / 14px!important;color:#fff!important}
html body .mubt.go.on${N}{border-image:var(--k-stop) 14 fill / 14px!important}
html body .mubt span${N}{font:inherit!important;letter-spacing:inherit!important;color:inherit!important;margin:0!important;overflow:hidden;text-overflow:ellipsis;padding-right:3px}
html body .mubt svg${N}{width:19px!important;height:19px!important;flex:none!important;margin:0!important;position:static!important}
#muInst{width:220px}html body.pc #muInst${N}{width:230px}
html body #muFs${N}{width:56px!important;padding:0 0 4px!important}html body #muFs svg${N}{width:26px!important;height:26px!important}
.museg{display:flex;height:44px;box-sizing:border-box;border:1px solid transparent;border-image:var(--k-ch) 14 fill / 14px;flex:none}
html body .museg button${N}{flex:1 1 auto!important;min-width:0!important;min-height:0!important;height:auto!important;align-self:stretch!important;margin:0!important;padding:0 14px 4px!important;background:none!important;border:1px solid transparent!important;border-image:none!important;border-radius:0!important;box-shadow:none!important;outline:0!important;color:var(--k-main)!important;font:italic 800 19px/1 "FC Head"!important;letter-spacing:.3px!important;text-transform:uppercase!important;white-space:nowrap;cursor:pointer;touch-action:manipulation}
html body .museg button.on${N}{color:#fff!important;border-image:var(--k-actm) 14 fill / 14px!important;margin:-1px 0!important}
html body .museg button.on:first-child${N}{border-image:var(--k-actl) 14 fill / 14px!important;margin:-1px 0 -1px -1px!important}
html body .museg button.on:last-child${N}{border-image:var(--k-actr) 14 fill / 14px!important;margin:-1px -1px -1px 0!important}
#muSP{width:180px}
#muS{position:absolute;left:0;right:0;top:50px;bottom:0;overflow-x:hidden;overflow-y:auto;background:#fff;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;box-sizing:border-box}
html body.pc #muS${N}{left:14px;right:14px;top:62px;bottom:14px;border:1px solid #cfdcec;padding:8px 8px 0}
#muC{position:relative}#muC.sc{cursor:pointer}
#muM{position:absolute;inset:56px 0 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:10px 20px;background:#fff;box-sizing:border-box}
#muM[hidden]{display:none}html body.pc #muM${N}{inset:62px 14px 14px;border:1px solid #cfdcec}
html body #muM b${N}{font:italic 800 28px/1.1 "FC Head"!important;color:var(--k-main)!important;letter-spacing:.3px;text-transform:uppercase}
html body #muM p${N}{font:500 17px/1.35 "FC Text",Inter,sans-serif!important;color:#1c2733!important;margin:0;max-width:420px}
html body #muInfo${N}{width:100%}
/* the iPad in Music mode stands in the computer's places, under its status bar; upright, the buttons are a row and the numbers sit in the panel */
html body.pc.mupad{--pcT:env(safe-area-inset-top,0px);--pcB:min(10px,env(safe-area-inset-bottom,0px))}
html body.pcu{--pcPlay:190px}
html body.pcu.fc-field #dLvp${N}{left:14px;right:14px;top:calc(70px + var(--pcT));width:auto;flex-direction:row!important;gap:8px!important}
html body.pcu.fc-field #dLvp>button${N}{flex:1 1 0!important;width:auto!important;height:50px!important;justify-content:center!important;padding:0 0 5px!important}
html body.pcu.fc-field #dLvp>#dLzo${N}{display:none!important}
html body.pcu.fc-field #dLvp>#dLg${N}{position:fixed!important;right:14px;top:calc(6px + var(--pcT));width:64px!important;flex:none!important;padding:0 7px 5px 0!important}
html body.pcu.fc-field.met #fieldWrap${N}{top:calc(126px + var(--pcT))!important;width:100vw!important;height:calc(100vh - 278px - var(--pcT) - var(--pcB))!important}
html body.pcu.fc-field #c2Beats${N}{width:calc(100vw - 30px)!important}
html body.pcu.fc-field.met #fGo2${N}{right:14px!important}
html body.pcu.fc-field.met #nudgeBar${N}{width:calc(100vw - 42px - var(--pcPlay))!important}
html body.pcu.mumode.dLon #muP${N}{top:calc(138px + var(--pcT));width:calc(100vw - 28px);height:calc(100vh - 290px - var(--pcT) - var(--pcB))}
html body.pcu.mumode.dLon #muS${N},html body.pcu.mumode.dLon #muM${N}{bottom:78px}
html body.pcu.mumode.dLon #muP.fams #muS${N}{top:114px}
html body.pcu.mumode.dLon #muFam${N}{position:absolute;left:0;right:0;top:53px}
@media (max-width:1130px){html body.pc:not(.pcu).mumode.dLon #muP.fams #muS${N}{top:114px}html body.pc:not(.pcu).mumode.dLon #muFam${N}{position:absolute;left:0;right:0;top:53px}}
html body.pcu.mumode.dLon #dLinfo${N}{display:none!important}
html body.pcu.mumode.dLon #dLbot${N}{grid-template-columns:1fr 1fr .6fr .9fr .6fr var(--pcPlay)!important;padding-left:14px!important;padding-right:14px!important}
html body.pcu.mumode #muP>#muInfo${N}{position:absolute;left:14px;width:auto!important;right:14px;bottom:14px;height:54px;box-sizing:border-box;padding:4px 14px 7px;border:1px solid transparent;border-image:var(--k-ch) 14 fill / 14px;display:grid!important;grid-template-columns:repeat(7,1fr)!important}
html body.pcu.mumode #muP>#muInfo>div${N}{display:flex;flex-direction:column;align-items:center;min-width:0}
html body.pcu.mumode #muP>#muInfo span${N}{font:italic 800 14px/15px "FC Head"!important;color:var(--k-sec-ink,#406a96)!important}
html body.pcu.mumode #muP>#muInfo b${N}{font:italic 800 27px/27px "FC Head"!important;color:var(--k-main)!important;white-space:nowrap}
html body.pc.mumode.fc-field.dLon #dLvp>#dLzo${N}{visibility:hidden!important}
html body.mumode:not(.pc).dLon #dLvp>#dLzo.on${N}{border-image:var(--k-ch) 14 fill / 14px!important;color:var(--k-main)!important}
/* a phone held upright: buttons on top, the music, the numbers in the panel, PLAY where the Met has it (v117) */
html body.muup.dLon #dL${N}{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr) auto!important;padding:max(12px,env(safe-area-inset-top,0px)) 14px max(12px,env(safe-area-inset-bottom,0px))!important;gap:10px!important}
html body.muup.mumode.dLon:not(.pc) #dL${N},html body.muup.mumode.dLon:not(.pc) #dLf${N},html body.muup.mumode.dLon:not(.pc) #dLbot${N}{background:none!important;border:0!important}html body.muup.dLon main${N},html body.muup.dLon #topBar${N}{visibility:hidden!important}
html body.muup.dLon #dLvp>#dLg${N}{padding-right:0!important}
/* the tab at the edge: what is on the other side, and which way it slides. As wide as the margin, so it covers nothing (v123) */
.mugo{display:none}
html body .mugo.on${N}{display:flex;position:fixed;top:46%;margin-top:-66px;width:24px;height:132px;z-index:31;background:var(--k-main);color:#fff;flex-direction:column;align-items:center;justify-content:center;gap:9px;cursor:pointer;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
html body #muGo_met${N}{left:0;clip-path:polygon(0 0,calc(100% - 8px) 0,100% 8px,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%)}
html body #muGo_drill${N}{right:0;clip-path:polygon(8px 0,100% 0,100% 100%,8px 100%,0 calc(100% - 8px),0 8px)}
html body .mugo b${N}{writing-mode:vertical-rl;font:italic 800 18px/20px "FC Head"!important;letter-spacing:1px!important;text-transform:uppercase;color:#fff!important}html body #muGo_met b${N}{transform:rotate(180deg)}
.mugo svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}
body.mumode #muS,body.mumode #muP,body.mumode #fieldWrap{touch-action:pan-y}
html.musl::view-transition-group(root){animation:none}html.musl::view-transition-image-pair(root){isolation:auto}
html.musl::view-transition-old(root),html.musl::view-transition-new(root){animation:none;mix-blend-mode:normal;opacity:1}
html body.muup.dLon #dLf${N}{grid-column:1!important;grid-row:1!important}
html body.muup.dLon #dLvp${N}{left:0!important;right:0!important;top:0!important;bottom:auto!important;width:auto!important;height:58px!important;display:flex!important;flex-direction:row!important;gap:6px!important;align-items:stretch!important}
html body.muup.dLon #dLvp>button${N}{flex:1 1 0!important;width:auto!important;min-width:0!important;height:58px!important;margin:0!important;padding:3px 0 7px!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:2px!important;font-size:16px!important}
html body.muup.dLon #dLvp>button svg${N}{width:20px!important;height:20px!important;margin:0!important}
html body.muup.dLon #dLvp>#dLg fc-i${N}{width:26px!important;height:26px!important;margin:0!important}
html body.muup.dLon #dLvp>#dLg svg${N}{width:26px!important;height:26px!important}
html body.muup.dLon #muP${N}{left:0;right:0;top:68px;bottom:0;border:1px solid transparent;border-image:var(--k-panel) 14 fill / 14px;box-sizing:border-box}
html body.muup #muH${N}{left:10px;right:10px;top:8px}
html body.muup.dLon #muS${N}{left:10px;right:10px;top:60px;bottom:70px;border:1px solid #cfdcec;padding:6px 6px 0}
html body.muup.dLon #muM${N}{inset:60px 10px 70px;border:1px solid #cfdcec}
html body.muup #muInst${N}{margin-left:auto!important;width:auto!important;min-width:150px!important;max-width:200px!important}
html body.muup #muP>#muInfo${N}{position:absolute;left:10px;right:10px;bottom:10px;width:auto!important;height:52px;box-sizing:border-box;padding:4px 4px 7px;border:1px solid transparent;border-image:var(--k-ch) 14 fill / 14px;display:grid!important;grid-template-columns:repeat(7,1fr)!important}
html body.muup #muP>#muInfo>div${N}{display:flex;flex-direction:column;align-items:center;min-width:0}
html body.muup #muP>#muInfo span${N}{font:italic 800 12px/14px "FC Head"!important;color:var(--k-sec-ink,#406a96)!important}
html body.muup #muP>#muInfo b${N}{font:italic 800 21px/24px "FC Head"!important;color:var(--k-main)!important;white-space:nowrap}
html body.muup.dLon #dLinfo${N}{display:none!important}
html body #mcBar>#mAU${N}{position:absolute;right:58px;top:8px;z-index:7;box-sizing:border-box;width:var(--auw,80px)!important;min-width:0!important;height:24px!important;min-height:0!important;margin:0!important;padding:0 0 3px!important;display:flex;align-items:center;justify-content:center;gap:3px;background:none!important;border:1px solid transparent!important;border-radius:0!important;box-shadow:none!important;outline:0!important;border-image:var(--k-ch) 14 fill / 14px!important;color:var(--k-main)!important}
html body.lay-phoneP #mcBar>#mAU${N}{top:44px!important}html body.lay-phoneP #mcBar.auUp>#mAU${N}{top:11px!important;right:8px;width:76px!important}html body.lay-phoneP #mcBar.auUp>#mcNm${N}{right:92px!important}html body #bMusic.on${N}{border-image:var(--k-sec) 14 fill / 14px!important;color:#fff!important}html body #mcBar>#mAU[hidden]${N}{display:none!important}html body #mcBar>#mAU.on${N}{border-image:var(--k-sec) 14 fill / 14px!important;color:#fff!important}
html body #mcBar>#mAU span${N}{font:italic 800 14px/1 "FC Head"!important;letter-spacing:.2px!important;color:inherit!important}html body #mcBar>#mAU svg${N}{width:15px;height:15px;flex:none}
html body #mcBar>#mAU${N}::after{content:'';position:absolute;inset:-8px -3px}
html body.muup.dLon #dLbot${N}{grid-column:1!important;grid-row:2!important;grid-template-columns:1.3fr .7fr 1fr .7fr 1.3fr!important;grid-template-rows:50px 66px!important;gap:10px 8px!important;padding:0!important}
html body.muup.dLon #dLbot>#dLp${N}{order:1}html body.muup.dLon #dLbot>#dLmi${N}{order:2}html body.muup.dLon #dLbot>#dLsp${N}{order:3}html body.muup.dLon #dLbot>#dLpl${N}{order:4}html body.muup.dLon #dLbot>#dLn${N}{order:5}
html body.muup.dLon #dLbot>#dLgo${N}{order:6;grid-column:1 / -1!important;font-size:32px!important}
html body.muup.dLon #dLbar${N},html body.muup.dLon #dLtab${N}{display:none!important}
html body.mumode #muP${N}{touch-action:pan-y}
/* full screen */
#muF{position:fixed;inset:0;z-index:99900;background:#fff;overflow:hidden;display:none;touch-action:manipulation}
#muF.on{display:block}
html body.mumode.munone #dLzo${N}{visibility:hidden!important}
#muF{--t:max(6px,env(safe-area-inset-top,0px));--l:max(8px,env(safe-area-inset-left,0px));--r:max(8px,env(safe-area-inset-right,0px));--bm:env(safe-area-inset-bottom,0px)}
#muFC{position:absolute;left:var(--l);right:var(--r);top:0}
html body #muF .t${N}{position:absolute;top:var(--t);height:44px;font:italic 800 20px/44px "FC Head"!important;color:var(--k-main)!important;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:.3px}
html body #muFn${N}{left:calc(var(--l) + 62px);max-width:calc(50vw - var(--l) - 108px);padding-right:4px}
html body #muFp${N}{left:0;right:0;text-align:center;font-size:24px!important;pointer-events:none}
html body #muF .i${N}{position:absolute;top:var(--t);width:44px!important;height:44px!important;min-height:0!important;min-width:0!important;margin:0!important;padding:0!important;display:flex!important;align-items:center;justify-content:center;background:none!important;border:0!important;border-image:none!important;box-shadow:none!important;outline:0!important;color:#7d92ab!important;cursor:pointer}
html body #muF .i svg${N}{width:26px!important;height:26px!important}
#muFx{right:var(--r)}#muFc{right:calc(var(--r) + 48px)}
html body #muF .ar${N}{position:absolute;width:52px!important;height:52px!important;min-height:0!important;min-width:0!important;margin:0!important;padding:0!important;display:flex;align-items:center;justify-content:center;border-radius:50%!important;border:2px solid rgba(46,139,87,.5)!important;border-image:none!important;background:rgba(46,139,87,.2)!important;box-shadow:none!important;outline:0!important;color:rgba(46,139,87,.85)!important;cursor:pointer;z-index:4;touch-action:manipulation}
html body #muF .ar[hidden]${N}{display:none!important}
html body #muF .ar svg${N}{width:30px!important;height:30px!important}
html body #muF .ar.c${N}{border-color:rgba(214,48,40,.5)!important;background:rgba(214,48,40,.2)!important;color:rgba(214,48,40,.85)!important}
#muA{right:var(--r);bottom:calc(max(10px,var(--bm)) + var(--fb,0px))}#muB{right:var(--r);top:calc(var(--t) + 46px)}#muCt{left:var(--l);top:calc(var(--t) - 4px)}
#muF.sys #muCt{left:calc(var(--l) + 64px)}html body #muF.sys #muFn${N}{left:calc(var(--l) + 124px);max-width:calc(50vw - var(--l) - 170px)}
#muFb{position:absolute;left:0;right:0;bottom:0;display:none;gap:8px;padding:8px max(12px,var(--r)) calc(10px + var(--bm)) max(12px,var(--l));background:#f1f3f5;border-top:2px solid var(--k-main);box-sizing:border-box;z-index:3}
#muF.ctl #muFb{display:flex}
html body #muFb .mubt${N}{flex:1.3 1 0!important;height:52px!important;padding:0 2px 5px!important;font-size:22px!important;gap:6px!important}
html body #muFb .mubt.n${N}{flex:.7 1 0!important}html body #muFb .mubt.go${N}{flex:2 1 0!important;font-size:27px!important}
#muFi{position:absolute;top:var(--t);left:calc(var(--l) + 62px);z-index:4}html body #muFi${N}{display:none!important}html body #muF.ctl #muFi:not([hidden])${N}{display:flex!important;max-width:calc(50vw - var(--l) - 108px)}
#muF.ctl.list #muFn{visibility:hidden}
@media (max-width:500px){html body #muFb${N}{gap:5px;padding-left:8px;padding-right:8px}html body #muFb .mubt${N}{font-size:17px!important;gap:3px!important;padding:0 0 4px!important;letter-spacing:0!important}html body #muFb .mubt svg${N}{width:13px!important;height:13px!important;margin:0!important}html body #muFb .mubt.n${N}{flex:.62 1 0!important}html body #muFb #muFsp${N}{flex:.95 1 0!important}html body #muFb .mubt.go${N}{flex:1.75 1 0!important;font-size:21px!important;gap:6px!important}html body #muF.ctl #muFi:not([hidden])${N}{left:var(--l);max-width:calc(50vw - var(--l) - 42px)}html body #muF.sys.ctl #muFi${N}{left:calc(var(--l) + 62px)}html body #muF .t${N}{font-size:18px!important}html body #muFp${N}{font-size:22px!important}html body #muFi${N}{padding:0 6px 4px!important;font-size:16px!important}html body #muFi svg${N}{width:14px!important;height:14px!important}}
/* the list of instruments (directors) */
#muL{position:fixed;inset:0;z-index:99950;background:rgba(15,32,56,.5);display:flex;align-items:center;justify-content:center;padding:max(10px,env(safe-area-inset-top,0px)) 12px max(10px,env(safe-area-inset-bottom,0px));box-sizing:border-box}
#muL .cd{box-sizing:border-box;width:100%;max-width:920px;max-height:100%;overflow-y:auto;padding:14px 14px 18px;border:1px solid transparent;border-image:var(--k-panel) 14 fill / 14px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;align-items:start;overscroll-behavior:contain}
#muL .co{display:flex;flex-direction:column;gap:10px}
#muL .bx{border:1px solid transparent;border-image:var(--k-field,var(--k-ch)) 14 fill / 14px;padding:0 0 6px}
html body #muL .hd${N}{font:italic 800 20px/40px "FC Head"!important;color:var(--k-main)!important;padding:0 14px;white-space:nowrap;letter-spacing:.3px}
html body #muL button${N}{display:flex!important;align-items:center;justify-content:space-between;width:100%!important;height:39px!important;min-height:0!important;margin:0!important;padding:0 12px 0 14px!important;border:0!important;border-top:1px solid #cfdcec!important;border-image:none!important;border-radius:0!important;box-shadow:none!important;outline:0!important;background:none!important;color:#1c2733!important;font:600 15px/1.1 "FC Text",Inter,sans-serif!important;text-align:left;letter-spacing:0!important;text-transform:none!important;cursor:pointer}
html body #muL button.on${N}{background:var(--k-main)!important;color:#fff!important}
html body #muL button svg${N}{width:18px!important;height:18px!important;flex:none}
@media (max-width:700px){#muL .cd{grid-template-columns:repeat(2,minmax(0,1fr))}}
`; document.head.appendChild(css);

const P0=mk('div','muP'), dLf=$id('dLf'); dLf.appendChild(P0);
const H=mk('div','muH','',P0), TT=mk('div','muT','',H), RET=mk('button','muRet',RETI+'<span>RETURN</span>',H), INS=mk('button','muInst','<span></span>'+DOWNI,H), FAM=mk('div','muFam','',H), SP=mk('div','muSP','<button data-v="score">SCORE</button><button data-v="part">PART</button>',H), FS=mk('button','muFs',FULLI,H);
const S=mk('div','muS','',P0), C=mk('div','muC','',S), M=mk('div','muM','',P0); M.hidden=true;
[RET,INS,FS].forEach(e=>e.className='mubt'); RET.classList.add('act'); FAM.className=SP.className='museg'; FS.setAttribute('aria-label','Full screen'); FAM.innerHTML=FAMS.map(([k,t])=>`<button data-v="${k}">${t}</button>`).join('');
const IN=mk('div','muInfo',[['MARK','a'],['MEAS','b'],['BEAT','c'],['METER','d'],['BPM','e'],['PART','f'],['NEXT','g']].map(([l,k])=>`<div><span>${l}</span><b data-k="${k}">–</b></div>`).join('')); IN.className='r1'; $id('dLinfo').insertBefore(IN,$id('dLinfo').firstChild);
const page=new Sheet(C);
const phone=()=>!b.classList.contains('pc');
const V={view:lsGet('fc_mview')==='part'?'part':'score', fam:'full', back:null};

/* ---------- whose music ---------- */
const SEC={Flute:'flute',Clarinet:'clarinet',Sax:'alto','Tenor Sax':'tenorsax','Bari Sax':'barisax',Trumpet:'trumpet',Mello:'mello',Trombone:'trombone',Baritone:'baritone',Tuba:'tuba',Snare:'snare',Tenor:'tenors','Bass Drum':'bass'};
const ONE=STU&&!(window.FCStaff&&FCStaff.on);   // a student: only their own section's parts. An instructor picks from all of them
function mySec(){ const ct=lsGet('fc_cat'); if(ct&&ct!=='front') return 'any'; if(lsGet('fc_front')) return 'front'; const k=window.fcSpot?fcSpot.at():-1; if(OWN) return k<0?null:MUS&&MUS.who[P[k].n]||'none'; return k<0?null:SEC[P[k].n]||'none'; }
// every line there is (for a student: the section's), named as in the part of the show you are in
function lines(mv,l){ if(isO(mv)) return INFO[mv]?INFO[mv].parts:[]; const sec=ONE?mySec():null, out=[], order=[mv,...KEY.filter(k=>k!==mv&&(!l||l.some(q=>q.mv===k)))]; if(STU) KEY.forEach(k=>{ if(!order.includes(k)) order.push(k); });
  order.forEach(k=>INFO[k].parts.forEach(p=>{ if((!ONE||sec==='any'||p[2]===sec)&&!out.some(o=>o[0]===p[0])) out.push(p); }));
  const at=p=>{ for(const k of KEY.slice().reverse()){ const i=INFO[k].parts.findIndex(x=>x[0]===p[0]); if(i>=0) return i; } }; return out.sort((x,y)=>at(x)-at(y)); }
function myPart(mv){ const id=lsGet('fc_mpart'), l=lines(mv); if(l.some(p=>p[0]===id)) return id; if(isO(mv)){ let s=null; for(const k of KEY){ const q=id&&INFO[k]&&INFO[k].parts.find(x=>x[0]===id); if(q) s=q; } return ((s&&(l.find(p=>p[1]===s[1])||l.find(p=>p[2]===s[2])))||l[0]||[null])[0]; } return ONE?(l.length===1?l[0][0]:null):OWN?l.length?l[0][0]:null:'tp1'; }
const partName=(mv,id)=>{ const p=partIn(mv,id); if(p) return p[1]; for(const k of KEY){ const q=INFO[k].parts.find(x=>x[0]===id); if(q) return q[1]; } return ''; };
function pickPart(l,now,done){ if(ONE){ const o=FCLook.popup(`<div class="lb big">${mySec()==='any'?'Which part do you want to see?':'Which part do you play?'}</div><p class="sub">You can change it any time from the button on your music.</p><div class="gr" style="--n:2">${l.map((p,i)=>`<button data-i="${i}" class="${p[0]===now?'go':''}">${c2Esc(p[1])}</button>`).join('')}</div>`,()=>{});
    o.querySelectorAll('[data-i]').forEach(e=>e.onclick=()=>{ const p=l[+e.dataset.i]; o.fcEnd(null); lsSet('fc_mpart',p[0]); done&&done(p[0]); }); return; }
  const old=$id('muL'); if(old) old.remove(); const o=mk('div','muL'), g=k=>l.filter(p=>p[3]===k), box=k=>g(k).length?`<div class="bx"><div class="hd">${HEADS.find(h=>h[0]===k)[1]}</div>${g(k).map(p=>`<button data-id="${p[0]}" class="${p[0]===now?'on':''}"><span>${c2Esc(p[1])}</span>${p[0]===now?OKI:''}</button>`).join('')}</div>`:'';
  o.innerHTML=`<div class="cd" role="dialog" aria-label="Instrument"><div class="co">${box('w')}</div><div class="co">${box('b')}</div><div class="co">${box('d')}${box('s')}</div><div class="co">${box('f')}${box('pdf')}</div></div>`; if(l.every(p=>p[3]==='pdf')){ o.firstChild.style.cssText='grid-template-columns:1fr;max-width:340px;gap:0'; o.querySelectorAll('.co').forEach(e=>{ if(!e.children.length) e.remove(); }); } b.appendChild(o);
  o.onclick=e=>{ e.stopPropagation(); const t=e.target.closest('[data-id]'); if(t||e.target===o||!e.target.closest('.bx')) o.remove(); if(t){ lsSet('fc_mpart',t.dataset.id); done&&done(t.dataset.id); } }; }

/* ---------- what the panel says when there is no music to show ---------- */
let mKey='';
function msg(k,t,p,bt,f){ if(mKey===k) return; mKey=k; M.hidden=!k; S.style.visibility=k?'hidden':''; if(!k) return; M.innerHTML=`<b>${t}</b><p>${p}</p>`; if(bt){ const e=mk('button','',`<span>${bt}</span>`,M); e.className='mubt act'; e.onclick=f; } }
const EMPTY=['empty','Nothing loaded','Pick a song and its music shows here.','Songs',()=>moSheetOpen()], none=()=>unl()&&!playing&&!metLive()?EMPTY:null;
function problem(){ const sg=sgNow(); if(sg) return sg.pg?null:['none','No music on this phone','The song plays on the Met.']; if(!HAS) return ['none','No music for this show yet',STU?'Your director hasn’t added the scores yet.':OWN?'Put the scores (MusicXML files) in Show Music, then press RUN.':'This show has no scores.'];
  if(!ONE) return none(); const s=mySec(); if(!s) return ['spot','No drill spot picked','Pick yours in Settings and your music shows here.','Pick my spot',()=>fcSpot.pick()];
  if(s==='none') return ['guard',c2Esc(P[fcSpot.at()].n)+' has no music','Switch Rehearsal to Drill in Settings to see the field.']; return none(); }

/* ---------- music that is only a PDF: its pages as they are, one under the other. Nothing follows the met ---------- */
const PDFS=(MUS&&MUS.pdf||[]).flatMap(f=>f.w.map(w=>({id:`pdf:${f.h}:${w[1]}`,h:f.h,a:w[1],z:w[2],n:w[0]?w[0]+', '+(f.part||f.n):f.n}))), pdfNow=()=>{ if(!PDFS.length||STU||sgNow()) return null; const x=PDFS.find(x=>x.id===lsGet('fc_mpart')); return x&&(!HAS||phone()||V.view==='part')?x:HAS?null:PDFS[0]; };
let pdfKey='', pdfBox=null; async function pdfShow(x,px){ const k=x.id+'|'+px; if(pdfKey===k) return; pdfKey=k; page.want=''; page.clear(); page.key=''; page.hl.style.display='none'; page.hl.dataset.st=''; if(!pdfBox) pdfBox=mk('div','muPdf','',C); pdfBox.textContent=''; C.style.height=''; S.scrollTop=0; msg('wait','Opening your music','');
  try{ const b=await FCPages.zip(x.h+'|pdf'); if(!b) throw 0; const lib=await import('/lib/pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc='/lib/pdf.worker.min.mjs'; const doc=await lib.getDocument({data:b.slice(),verbosity:0}).promise; if(pdfKey===k) msg('');
    for(let i=x.a;i<=x.z&&pdfKey===k;i++){ while((playing||testing||metLive())&&i>x.a) await new Promise(r=>setTimeout(r,700)); const pg=await doc.getPage(i), v=pg.getViewport({scale:px/pg.getViewport({scale:1}).width*Math.min(2,devicePixelRatio||1)}), c=document.createElement('canvas'); c.width=v.width; c.height=v.height; c.style.cssText='display:block;width:100%'; await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise; if(pdfKey===k) pdfBox.appendChild(c); } doc.destroy(); }
  catch(e){ if(pdfKey===k) msg('pdf','This PDF isn’t on this device','Press RUN on this device to bring it in.'); } }
const pdfOff=()=>{ if(pdfKey){ pdfKey=''; pdfBox.textContent=''; } };

/* ---------- moving around: rehearsal marks ---------- */
function marks(l){ const seen=new Set(), out=[]; l.forEach((q,i)=>{ if(q.j==null) return; if(!out.length&&!seen.size) out.push(q); if(q.b!==1||!INFO||!INFO[q.mv].marks.includes(q.n)||seen.has(q.mv+q.n)) { seen.add(''); return; } seen.add(q.mv+q.n); if(out[0]!==q) out.push(q); }); return out; }
function goBeat(j){ const sg=sgNow(); if(sg){ if(sg.pos[j]) FCSongs.go(sg.pos[j].it); return; } if(metLive()){ if(RUN.btMap[j]!=null) runFromBeat(j); return; } if(playing) stop();
  count=Math.max(j>0?BT[j-1].p:SETS[0].s,BT[j].p-1); cur=Math.min(NS-1,setIdxAtCount(count)); lastPanel=-1; try{ render(); infoLine(); }catch(e){} }
function goMark(d){ if(!INFO) return; if(sgNow()){ const w=FCSongs.where(), i=w.q.it; FCSongs.go(d<0&&w.live&&w.q.j>sgNow().start[i]+w.q.bar?i:i+d); return; } const w=where(), l=marks(span(w.q)), at=w.q.p; const t=d<0?l.filter(q=>q.p<at-1e-6).pop():l.find(q=>q.p>at+1e-6); if(t) goBeat(t.j); }
// v118: UNLOAD empties Music like it empties the Drill, and it stays empty (also after the app is closed) until a song is picked
const unl=()=>!FC.metChain&&lsGet('rm_unl')==='1';
{ const _un=metUnload; metUnload=function(){ if(playing) stop(); lsSet('rm_unl','1'); fsClose(); const r=_un(); try{ fcUI(); }catch(e){} return r; };
  const _lr=metLoadRun; metLoadRun=function(id,q){ const r=_lr(id,q); if(FC.metChain) lsSet('rm_unl',null); return r; }; const _lc=metLoadChain; metLoadChain=function(i){ const r=_lc(i); lsSet('rm_unl',null); return r; }; }
const _ds=dlState; dlState=function(){ const s=_ds(); return MU.on&&s==='none'&&!unl()?'show':s; };   // the music is there before anything is loaded; PLAY loads it
{ const wrap=(id,f)=>{ const e=$id(id), o=e.onclick; e.onclick=x=>MU.on&&DL.on?f(x):o.call(e,x); }; wrap('dLp',()=>goMark(-1)); wrap('dLn',()=>goMark(1));
  const z=$id('dLzo'), o=z.onclick; z.onclick=e=>MU.on&&e&&e.isTrusted!==false?fsOpen():o.call(z,e); }

/* ---------- the panel's buttons ---------- */
const inst=()=>{ const pd=pdfNow(), L=PDFS.map(x=>[x.id,x.n,'pdf','pdf']); if(!HAS) return pickPart(L,pd&&pd.id,()=>{}); const w=where(); pickPart([...lines(w.q.mv,span(w.q)),...(STU?[]:L)],pd?pd.id:myPart(w.q.mv),()=>{ V.view='part'; }); };
INS.onclick=inst; FS.onclick=()=>fsOpen();
SP.querySelectorAll('button').forEach(e=>e.onclick=()=>{ V.view=e.dataset.v; V.back=null; lsSet('fc_mview',V.view); });
FAM.querySelectorAll('button').forEach(e=>e.onclick=()=>{ V.fam=e.dataset.v; });
RET.onclick=()=>{ const k=V.back; if(!k) return; V.back=null; V.view='score'; V.fam=k.fam; V.top=k.top; };
// tap an instrument's line in the score: that instrument, at that measure. RETURN goes back
C.addEventListener('click',e=>{ if(!INFO||!page.view||!page.view.score) return; const r=C.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top, s=page.sys.find(s=>y>=s.y-10&&y<=s.y+s.h+10); if(!s) return;
  const u=x/s.k-X0, v=(y-s.y)/s.k; let bi=0, bd=1e9; s.s.s.forEach(([a,z],i)=>{ const d=v<a?a-v:v>z?v-z:0; if(d<bd){ bd=d; bi=i; } });
  let k=0, p=null; for(const q of INFO[s.mv].parts.filter(q=>page.view.score==='full'||q[3]===page.view.score)){ if(bi<k+q[4]){ p=q; break; } k+=q[4]; } if(!p) return;
  const m=s.s.m.find(m=>u>=m[1]&&u<=m[2])||(u<s.s.m[0][1]?s.s.m[0]:s.s.m[s.s.m.length-1]); V.back={fam:V.fam,top:S.scrollTop}; lsSet('fc_mpart',p[0]); V.view='part';
  if(!metLive()&&!playing){ const l=span(where().q), q=l.find(q=>q.j!=null&&q.mv===s.mv&&q.n>=m[0]); if(q) goBeat(q.j); } });

/* ---------- full screen: one long page, moved by the arrows ----------
   A (bottom right) = down, the last whole line becomes the first; B = back one page; C = back to the top. */
const F=mk('div','muF',`<div id="muFC"></div><div class="t" id="muFn"></div><div class="t" id="muFp"></div><button class="i" id="muFc" aria-label="Controls">${PLI}</button><button class="i" id="muFx" aria-label="Leave full screen">${XI}</button><button class="mubt" id="muFi"><span></span>${DOWNI}</button>
 <button class="ar" id="muA" aria-label="Next page">${ic('<path d="M12 5v14M5.500 12.500l6.500 6.500 6.500-6.500"/>',2.8)}</button><button class="ar" id="muB" aria-label="Back one page">${ic('<path d="M12 19V5M5.500 11.500L12 5l6.500 6.500"/>',2.8)}</button><button class="ar c" id="muCt" aria-label="Back to the top">${ic('<path d="M5 4.500h14M12 20V9M6 14.500L12 8.500l6 6"/>',2.8)}</button>
 <div id="muFb"><button class="mubt act" data-a="dLp">${LFI}<span>MARK</span></button><button class="mubt act" data-a="dLn"><span>MARK</span>${RTI}</button><button class="mubt act n" data-a="dLmi"><span>−</span></button><button class="mubt act n" id="muFsp"><span>100%</span></button><button class="mubt act n" data-a="dLpl"><span>+</span></button><button class="mubt go" data-a="dLgo" id="muFgo"></button></div>`,b);
const full=new Sheet($id('muFC')), G={on:false,top:0,bar:null,last:-1};
F.querySelectorAll('[data-a]').forEach(e=>e.onclick=()=>{ if(e.dataset.a==='dLp') goMark(-1); else if(e.dataset.a==='dLn') goMark(1); else $id(e.dataset.a).click(); });
function pageOf(t){ const s=full.sys, safe=parseFloat(getComputedStyle($id('muFn')).top)||6, y0=safe+(t?86:50), lim=F.clientHeight-($id('muFb').offsetHeight||parseFloat(getComputedStyle(F).paddingBottom)||6); let z=t; if(!s[t]) return {y0,z:t}; while(z+1<s.length&&s[z+1].y+s[z+1].h-s[t].y+y0<=lim) z++; return {y0,z}; }
function fsTurn(t){ G.top=Math.max(0,Math.min(full.sys.length-1,t)); const s=full.sys[G.top]; G.bar=s?{mv:s.mv,n:s.A}:null; }
$id('muA').onclick=()=>{ const z=pageOf(G.top).z; fsTurn(z>G.top?z:G.top+1); }; $id('muCt').onclick=()=>fsTurn(0);
$id('muB').onclick=()=>{ let t=G.top-1; while(t>0&&pageOf(t-1).z>=G.top) t--; fsTurn(t); };
const _ka=keepAwake; keepAwake=function(on){ return _ka(on||G.on); }; document.addEventListener('visibilitychange',()=>{ if(G.on&&document.visibilityState==='visible') _ka(true); });
function fsOpen(){ if(G.on||problem()||!INFO||(STU&&!myPart(MAIN))) return; G.on=true; G.last=-1; G.fresh=true; full.want=''; F.classList.remove('ctl'); F.classList.add('on'); b.classList.add('mufull'); _ka(true);
  if(isPad&&!navigator.standalone&&document.documentElement.requestFullscreen) try{ document.documentElement.requestFullscreen().then(()=>{ G.sys=true; F.classList.add('sys'); }).catch(()=>{}); }catch(e){} }
function fsClose(){ if(!G.on) return; G.on=false; MU.left=Date.now(); F.classList.remove('on','ctl','sys'); b.classList.remove('mufull'); full.clear(); full.want=''; if(!playing&&!testing) _ka(false); if(G.sys){ G.sys=false; try{ if(document.fullscreenElement) document.exitFullscreen(); }catch(e){} } }
document.addEventListener('fullscreenchange',()=>{ if(G.sys&&!document.fullscreenElement) fsClose(); });
$id('muFx').onclick=fsClose; $id('muFc').onclick=()=>F.classList.toggle('ctl'); $id('muFi').onclick=inst;
document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ const l=$id('muL'); if(l) l.remove(); else if(G.on&&!$id('fcPop')) fsClose(); } });

/* ---------- on every frame: the numbers, the measure, the page ---------- */
const tx=(e,v)=>{ if(e.textContent!==v) e.textContent=v; }, cls=(e,k,on)=>{ if(e.classList.contains(k)!==on) e.classList.toggle(k,on); }, hid=(e,on)=>{ if(e.hidden!==on) e.hidden=on; };
/* ---------- held upright: Music is beside the Met. A swipe (or a tap on the tab at the edge) slides from one to the other (v117, v123) ---------- */
const upTouch=()=>MU.on&&!isPC&&FC.mode==='field'&&nIH()>nIW();
const busy=()=>b.classList.contains('mufull')||b.classList.contains('mobuild')||!!document.querySelector('dialog[open],#fcPop,#muL,#rmPop')||(window.moSheetBusy&&moSheetBusy())||(window.fcPlanIsOpen&&fcPlanIsOpen());
const TAB={}; for(const [k,w,d] of [['met','Met','M9 5l7 7-7 7'],['drill','Music','M15 5l-7 7 7 7']]){ const c=`<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`; TAB[k]=mk('div','muGo_'+k,c+`<b>${w}</b>`+c,b); TAB[k].className='mugo'; TAB[k].setAttribute('role','button'); TAB[k].setAttribute('aria-label',w); TAB[k].onclick=()=>{ if(!sl&&upTouch()&&!busy()) slide(k).end(true); }; }
// which layout and which tab: every frame, and once more in the middle of a switch, before the new screen is drawn
function sideUI(){ const m=onDrill(), t=upTouch()&&isPhoneDev()&&!(window.fcRemote&&fcRemote.isRemote())&&(m||(freeOn&&view==='met'))&&!busy(); cls(b,'muup',MU.on&&DL.on&&isPhoneDev()&&nIH()>nIW()); cls(TAB.met,'on',t&&m); cls(TAB.drill,'on',t&&!m); }
/* The browser keeps a picture of the old screen and draws it beside the new one (view transition), and the finger moves both. The switch itself is the same fcGo as always, so the clicks are not touched.
   Let go early and it goes back. A browser without view transitions switches first and slides the new screen in. */
var sl=null;
function slide(k){ const dir=k==='met'?1:-1, met=k==='met', keep={p:fPage,m:fMix,s:FC.side,y:S.scrollTop,g:[...document.querySelectorAll('#setGrid,#c2Run,#c2Strip')].map(e=>[e,e.scrollTop])};
  const go=()=>{ fcGo(k); dlApply(); try{ layoutField(); }catch(e){} sideUI(); }, me={k,f:0,done:null,an:null};
  const back=()=>{ fcGo(met?'drill':'met'); if(!met){ FC.side=keep.s; fPage=keep.p; fMix=keep.m; freePages(); fcUI(); try{ mcUI(); }catch(e){} } dlApply(); try{ layoutField(); }catch(e){} sideUI(); if(met) S.scrollTop=keep.y; else keep.g.forEach(([e,y])=>{ e.scrollTop=y; }); };
  const over=()=>{ if(sl===me) sl=null; if(me.an) me.an.forEach(a=>a.cancel()); lastSwipe=Date.now(); document.documentElement.classList.remove('musl'); };
  sl=me; lastSwipe=Date.now();
  if(!document.startViewTransition){ me.move=f=>{ me.f=f; }; me.end=yes=>{ if(!yes) return over(); go(); const e=met?document.querySelector('main'):$id('dL'), a=e.animate([{transform:`translateX(${-dir*100}%)`},{transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.8,.3,1)'}); a.onfinish=a.oncancel=over; }; return me; }
  document.documentElement.classList.add('musl');
  const vt=document.startViewTransition(go), put=()=>{ if(me.an) me.an.forEach(a=>{ a.currentTime=me.f*1000; }); };
  const settle=()=>{ const f0=me.f, f1=me.done?1:0, ms=Math.max(120,260*Math.abs(f1-f0)), t0=performance.now(); (function st(now){ if(sl!==me) return; const t=Math.min(1,Math.max(0,(now-t0)/ms)); me.f=f0+(f1-f0)*(1-(1-t)**3); put();
    if(t<1) return requestAnimationFrame(st); if(!me.done) back(); vt.skipTransition(); })(t0); };
  vt.ready.then(()=>{ const an=(w,from,to)=>{ const a=document.documentElement.animate([{transform:`translateX(${from}%)`},{transform:`translateX(${to}%)`}],{duration:1000,fill:'both',pseudoElement:`::view-transition-${w}(root)`}); a.pause(); return a; };
    me.an=[an('old',0,dir*100),an('new',-dir*100,0)]; put(); if(me.done!==null) settle(); }).catch(()=>{ if(me.done===false&&sl===me) back(); });
  vt.finished.catch(()=>{}).finally(over);
  me.move=f=>{ if(me.done===null){ me.f=f; put(); } }; me.end=yes=>{ if(me.done!==null) return; me.done=yes; if(me.an) settle(); }; return me; }
{ // not from the screen's edge (that swipe is the phone's own), the dial, VOICE (it is held), or a row that slides sideways by itself
  const free=t=>{ if(!t||!t.closest||t.closest('#wheel,#dLv,.vcbtn,input,textarea')) return false; for(let e=t;e&&e!==b;e=e.parentElement) if(e.scrollWidth>e.clientWidth+4&&/auto|scroll/.test(getComputedStyle(e).overflowX)) return false; return true; };
  document.addEventListener('touchstart',e=>{ const el=e.target; if(sl||!upTouch()||e.touches.length>1||busy()) return; const p=e.changedTouches[0], tab=el.closest&&el.closest('.mugo'); if(!tab&&(p.clientX<20||p.clientX>nIW()-20||!free(el))) return;
    const m=onDrill(); if(!m&&!(freeOn&&view==='met')) return; const dir=m?1:-1, k=m?'met':'drill', x0=p.clientX, y0=p.clientY, t0=Date.now(), late=testing&&!metLive()&&!chainLive();   // the plain metronome is clicking, and Music stops it: only when the finger lets go
    let me=null, from=0, dead=false, hist=[[t0,x0]];
    const move=v=>{ if(dead) return; const q=v.changedTouches[0], dx=q.clientX-x0, dy=Math.abs(q.clientY-y0); if(v.touches.length>1){ stop(v); return; } hist.push([Date.now(),q.clientX]); if(hist.length>6) hist.shift();
      if(!me){ if(dy>14&&dy>Math.abs(dx)){ dead=true; return; } if(late||dx*dir<14||Math.abs(dx)<dy*1.6||busy()) return; me=slide(k); from=dx; }
      me.move(Math.max(0,Math.min(1,(dx-from)*dir/nIW()))); };
    const off=()=>{ el.removeEventListener('touchmove',move); el.removeEventListener('touchend',end); el.removeEventListener('touchcancel',stop); };
    const stop=()=>{ off(); dead=true; if(me) me.end(false); };
    const end=v=>{ off(); if(dead) return; const q=v.changedTouches[0], dx=(q.clientX-x0)*dir, dy=Math.abs(q.clientY-y0), h=hist[0], sp=(q.clientX-h[1])*dir/Math.max(1,Date.now()-h[0]);
      const yes=sp>-.1&&(dx>nIW()*.45||(dx>=60&&(Date.now()-t0<900||sp>.3))); if(me) me.end(yes); else if(yes&&dx>=dy*1.6&&!busy()) slide(k).end(true); };
    // on the thing that was touched, not the page: it may leave the page while the finger is still down
    el.addEventListener('touchmove',move,{passive:true}); el.addEventListener('touchend',end,{passive:true}); el.addEventListener('touchcancel',stop,{passive:true}); },{passive:true}); }

let loadErr=false, retry=0; const trouble=()=>{ loadErr=true; page.want=full.want=''; };
function numbers(w,l){ const sg=sgNow(); if(sg){ const q=w.q, b=sg.B[q.it], nx=sg.B[q.it+1], it=sg.chain.items[q.it], x=sg.blocks[it.id], v=w.bpm||x.a*(C2.on||!onDrill()?CHF:speed()); [b.nm,q.n+'/'+(sg.pg?sg.pg.last:sg.B[sg.B.length-1].m+sg.B[sg.B.length-1].bars-1),(w.live?q.b:'–')+'/'+q.bar,q.ts,String(Math.round(v)),'–',nx?nx.nm:'–'].forEach((t,i)=>tx(IN.children[i].lastChild,t)); return; } const q=w.q, k=IN.children, own=dlState()!=='show', set=(i,v)=>tx(k[i].lastChild,own?'–':v), mm=INFO&&HAS?INFO[q.mv].marks:[], past=mm.filter(m=>m<=q.n), nx=mm.find(m=>m>q.n), n=+q.bar||4;
  set(0,past.length?String(past[past.length-1]):'–'); set(1,q.n%1?`+${Math.round(q.n%1*100)}/${window.addBars(q.mv,q.n)}`:INFO?`${q.n}/${INFO[q.mv].last}`:String(q.n)); const k2=q.j==null?null:w.live?cnt(w.c)||cnt(0,q.j):cnt(0,q.j); if(k2){ set(2,(w.live?k2.col+1:'–')+'/'+k2.n); set(3,k2.pr); } else { set(2,(w.live?q.b:'–')+'/'+(q.ts?q.ts.split('/')[0]:n)); set(3,q.ts||'–'); }
  let v=0; try{ const n=q.j!=null&&BT[q.j+1], d=n?T(n.p)-T(q.p):beatAt(q.p); v=Math.round(60/d*(metLive()?CHF:speed())); }catch(e){} set(4,v>0&&v<400?String(v):'–'); set(5,String((SETS[Math.min(NS-1,targetIdx(q.p))]||{}).p||'–').replace(/^Part\s*/i,'')); set(6,nx&&l.some(x=>x.mv===q.mv&&x.n>=nx)?String(nx):'–'); }
let spKey='', lastSys=-1, lastLive=false;
// the Met and Music always have the same chain: what Music shows is loaded, so the Met has it too (v117; before, Music showed the last chain by name with nothing loaded)
let sameNo='', onAt=0; function same(){ if(sl||playing||testing||unl()||FC.mode!=='field'||(window.fcChainMine&&fcChainMine())) return; const id=String(prefs.run||'show'); if((FC.metChain&&RUN.id===id&&!C2UI.unl)||sameNo===id) return;
  const at=cur; if(!runBuild(id)){ if(id!=='show'&&!FC.metChain) metLoadRun('show',true); else sameNo=id; return; } metLoadRun(id,true); if(at>RUN.a&&at<=RUN.z) goSet(at); }
(function tick(){ requestAnimationFrame(tick); sideUI(); if(!MU.on) return; if(!DL.on&&!G.on){ onAt=0; return; } if(!INFO){ if(!busyFiles&&Date.now()>retry){ busyFiles=1; base().then(()=>{ loadErr=false; }).catch(()=>{ loadErr=true; retry=Date.now()+4000; }).finally(()=>{ busyFiles=0; }); } }
  posBuild(); const pd=pdfNow(); if(pd){ const cs=getComputedStyle(S), px=S.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight); if(DL.on&&px>50) pdfShow(pd,Math.round(px)); hid(SP,!HAS||phone()); hid(FAM,true); hid(RET,true); hid(FS,true); hid(INS,PDFS.length<2&&!HAS); cls(P0,'fams',false); tx(INS.firstChild,pd.n); SP.querySelectorAll('button').forEach(e=>cls(e,'on',e.dataset.v==='part')); spKey=''; if(!HAS) return; if(HAS){ const w=where(); numbers(w,span(w.q)); } return; } pdfOff();
  { const sg=sgNow(); if(sg&&sg.pg&&INFO&&!INFO[sg.mv]) INFO[sg.mv]={first:sg.pg.first,last:sg.pg.last,marks:sg.pg.marks,parts:sg.lines}; }
  if(!has()){ msg(...problem()); [SP,FAM,INS,RET,FS].forEach(e=>hid(e,true)); cls(P0,'fams',false); cls(b,'munone',true); return; }   // no scores: none of the music buttons do anything, so none show
  if(!DL.on||$id('splash')) onAt=0; else if(!onAt) onAt=Date.now(); else if(Date.now()-onAt>200) same();   // not while the app is still opening: it opens as a plain metronome
  const w=where(), l=span(w.q); numbers(w,l);
  const u=b.classList.contains('pcu')||b.classList.contains('muup'), to=u?P0:$id('dLinfo'); if(IN.parentNode!==to) to.insertBefore(IN,u?null:to.firstChild);
  { const k=dlState()==='own'||FC.metChain?fcChainName():''; if(TT.dataset.k!==k){ TT.dataset.k=k; TT.innerHTML=k?songIcon(dlState()==='own'?'':prefs.run)+'<span>'+c2Esc(k)+'</span>':''; } }
  if(!INFO){ if(loadErr) msg('net','No signal','Your music is not saved on this device yet. It opens by itself when there is a signal.'); return; }
  const bad=problem(), ph=phone(), sc=!STU&&!ph&&V.view==='score', id=bad?null:sc?null:myPart(w.q.mv), ask=!bad&&!sc&&!id, L=lines(w.q.mv,l), one=L.length<2;
  hid(SP,STU||ph); hid(FAM,!sc); hid(INS,sc||!!bad||one||ask); hid(RET,!V.back||sc||ph); hid(FS,ph||isPC||sc||!!bad||ask); cls(P0,'fams',sc); cls(b,'munone',!!bad||ask);
  const sk=V.view+V.fam; if(spKey!==sk){ spKey=sk; SP.querySelectorAll('button').forEach(e=>cls(e,'on',e.dataset.v===V.view)); FAM.querySelectorAll('button').forEach(e=>cls(e,'on',e.dataset.v===V.fam)); }
  if(id) tx(INS.firstChild,partName(w.q.mv,id));
  if(bad) return msg(...bad); if(ask) return msg('part','Which part do you play?','Pick it once. This device remembers it.','Pick my part',()=>pickPart(L,null));
  const view=sc?{score:V.fam}:{part:id}, vk=JSON.stringify(view)+'|'+l[0].mv+l[0].n+'|'+l[l.length-1].mv+l[l.length-1].n;
  if(DL.on&&!G.on){ const cs=getComputedStyle(S), px=S.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight), k=vk+'|'+px;
    if(page.want!==k&&px>50) page.set(k,view,l,px,ph,()=>{ loadErr=false; lastSys=-1; cls(C,'sc',!!view.score); if(V.top!=null){ S.scrollTop=V.top; lastSys=-2; V.top=null; } ahead(id,ph); }).catch(trouble);
    if(page.want===k&&page.key===k&&!loadErr){ msg(page.sys.length?'':'rest',partName(w.q.mv,id||''),'has no music in this part of the show.');
      const t=S.scrollTop, h=S.clientHeight, sy=page.sys, c=page.at(w.q.mv,w.q.n);
      if(c>=0&&(c!==lastSys||w.live!==lastLive)){ const s=sy[c], back=lastSys===-2, in0=s.y>=t-6, in1=s.y+s.h<=t+h+6, nxt=sy[c+1], more=nxt&&nxt.y+nxt.h>t+h+6;
        if(!back){ if(view.score){ if(lastSys<0||c!==lastSys) if(!in0||s.y>t+h*.6||lastSys>=0) S.scrollTop=lastSys>=0&&sy[lastSys]?s.y+Math.max(0,Math.min(t-sy[lastSys].y,s.h-h)):Math.max(0,s.y-4); } else if(!in0||!in1||(w.live&&more&&c>0)) S.scrollTop=Math.max(0,s.y-4); }
        lastSys=c; lastLive=w.live; }
      const t2=S.scrollTop; let a=sy.findIndex(s=>s.y+s.h>t2-h*.6); if(a<0) a=0; let z=a; while(z+1<sy.length&&sy[z+1].y<t2+h*1.6) z++; page.show(a,z); page.mark(w.q,a,z); }
    else if(loadErr){ msg('net',OWN||isO(w.q.mv)?'The score isn’t on this device':'No signal',isO(w.q.mv)?'The app reads it from Google Drive again when there is a signal.':OWN?'Your scores haven’t reached this device yet. Open the app with a signal, or press RUN here.':'This music is not saved on this device yet. Open it once with a signal.','Try again',()=>{ loadErr=false; if(isO(w.q.mv)) FCSongs.redo(FCSongs.cur); }); } else if(!page.key) { const own=OWN||isO(w.q.mv); msg('wait'+(own&&FCPages.hold.f()?1:0),own&&FCPages.hold.f()?'Your music isn’t drawn yet':'Opening your music',own?FCPages.hold.f()?'It gets drawn as soon as the met stops.':'The first time takes a few seconds.':''); } }
  if(G.on){ const px=$id('muFC').clientWidth, h=F.clientHeight, small=h<500, k=JSON.stringify({part:id||myPart(w.q.mv)})+'|'+vk+'|'+px;
    if(full.want!==k&&px>50) full.set(k,{part:id||myPart(w.q.mv)},l,px,small,()=>{ G.last=-1; const i=G.fresh||!G.bar?-1:full.at(G.bar.mv,G.bar.n); G.fresh=false; G.top=0; if(i>=0) fsTurn(i); }).catch(()=>{ trouble(); fsClose(); });
    tx($id('muFn'),partName(w.q.mv,id||myPart(w.q.mv))); tx($id('muFi').firstChild,$id('muFn').textContent); hid($id('muFi'),one); cls(F,'list',!one); tx($id('muFp'),sgNow()?sgNow().name:'PART '+IN.children[5].lastChild.textContent);
    tx($id('muFsp').firstChild,$id('tVal').textContent); { const g=$id('fGo2'), st=/STOP/i.test(g.textContent), e=$id('muFgo'), v=st?'STOP':g.classList.contains('tap')?'GO':(g.textContent.match(/PLAY.*/)||['PLAY'])[0]; if(e.dataset.v!==v){ e.dataset.v=v; e.innerHTML=(st?'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 5h14v14H5z"/></svg>':RTI)+`<span>${v}</span>`; cls(e,'on',st); } }
    F.style.setProperty('--fb',F.classList.contains('ctl')?$id('muFb').offsetHeight+'px':'0px');
    if(full.key===k){ const c=full.at(w.q.mv,w.q.n), sy=full.sys; let g=pageOf(G.top);
      if(c>=0&&c!==G.last){ if(c<G.top||c>g.z) fsTurn(c>g.z&&G.last<0&&!w.live?c:c); else if(w.live&&c===g.z&&c>G.top&&g.z<sy.length-1) fsTurn(c); G.last=c; g=pageOf(G.top); }
      const off=sy.length?g.y0-sy[G.top].y:0; full.show(G.top,g.z,off); full.mark(w.q,G.top,g.z,off); hid($id('muA'),g.z>=sy.length-1); hid($id('muB'),G.top===0); hid($id('muCt'),G.top===0); } } })();
// the same music for the other way of holding this device, so turning it (or losing the signal) never waits
/* a show from files: every page not drawn yet is drawn by itself, this instrument's first. It waits while the metronome plays. A phone never shows the full score, so it skips those */
// the Demo brings its pages along, one file for each page width (demo-music/, tools/make-demo.js): [length of the list][{piece:[start,length]}][the pieces]. The widths this device uses are read a few seconds after the Demo opens, so they are also there with no signal
const DEMOMU=MUS&&SBX.demo&&MUS.mv.some(S=>S&&DEMO_BASE.fc_show.includes(S.h));
if(DEMOMU){ const F={}, file=w=>F[w]||(F[w]=fetch(`/demo-music/${w}.bin`).then(async r=>{ if(!r.ok) throw new Error('no pages'); const b=new Uint8Array(await r.arrayBuffer()), n=new DataView(b.buffer).getUint32(0); return {b:b.subarray(4+n),at:JSON.parse(new TextDecoder().decode(b.subarray(4,4+n)))}; }).catch(e=>{ delete F[w]; throw e; }));
  FCPages.source=async k=>{ try{ const d=await file(k.split('|')[2]||'notes'), x=d.at[k]; return x?d.b.slice(x[0],x[0]+x[1]):null; }catch(e){ return null; } };
  setTimeout(()=>['notes',...(isPhoneDev()?[950,2150]:[1700,2150])].forEach(w=>file(w).catch(()=>{})),4000); }
function ownAhead(id){ if(!MUS||DEMOMU||(STU&&FCPages.source)) return; const mine=(S,k)=>{ const l=id&&partIn('s'+MUS.mv.indexOf(S),id); return l&&k==='p'+l[5]?2:k[0]==='p'?1:0; }; FCPages.ready(MUS,{scores:!STU&&!isPhoneDev(),first:mine}).catch(()=>{}); }
if(MUS){ FCPages.show=MUS; FCPages.part=()=>{ try{ return INFO?myPart(where().q.mv):lsGet('fc_mpart'); }catch(e){ return null; } }; FCPages.hold.f=()=>!!(playing||testing||metLive()); setTimeout(()=>{ FCPages.tidyUp().catch(()=>{}); if(!STU) ownAhead(null); },6000); }
const got=new Set(); function ahead(id,ph){ const sg=sgNow(); if(sg){ const k=sg.mv+'|'+(id||'s'); if(!got.has(k)){ got.add(k); setTimeout(()=>FCPages.ready({mv:[sg.pg],lines:[sg.lines],stand:{}},{scores:!isPhoneDev(),first:(S,q)=>{ const l=id&&sg.lines.find(x=>x[0]===id); return l&&q==='p'+l[5]?2:q[0]==='p'?1:0; }}).catch(()=>{}),1500); } return; } if(OWN){ if(!got.has(id||'s')){ got.add(id||'s'); setTimeout(()=>ownAhead(id),1500); } return; } if(!id) return; setTimeout(()=>{ KEY.forEach(mv=>{ const p=partIn(mv,id); if(p) (isPhoneDev()?[950,2150]:isPad?[1700,2150]:[]).forEach(W=>{ const n=`${p[2]}-${W}`; if(!got.has(n)){ got.add(n); muGet(n).catch(()=>got.delete(n)); } }); }); },1500); }
addEventListener('online',()=>{ loadErr=false; retry=0; });

/* ---------- Drill | Music ---------- */
const muH0=$id('dLmu').innerHTML, zoH0=$id('dLzo').innerHTML, SETT0=['dLp','dLn'].map(i=>$id(i)), DRI=NAVI.drill;
const word=(e,a,z)=>{ const t=document.createTreeWalker(e,4); let n; while(n=t.nextNode()) if(n.data.includes(a)) n.data=n.data.replace(a,z); };
function mode(){ const on=MU.on; b.classList.toggle('mumode',on); b.classList.toggle('mupad',on&&isPad); if(!on) fsClose();
  FCSCR.field[1][1]=on?'Music':'Drill'; NAVI.drill=on?NOTEI:DRI; $id('dLzo').innerHTML=on?FULLI+'<span>FULL</span>':zoH0; $id('dLzo').setAttribute('aria-label',on?'Full screen':'Follow');
  if(!STU) $id('dLmu').innerHTML=on?SPKI+'<span>AUDIO</span>':muH0; SETT0.forEach(e=>on?word(e,'SET','MARK'):word(e,'MARK','SET'));
  if(on&&RV==='sets') RV='music'; fcKey=''; mcKey=''; if(window.fcPcSet) fcPcSet(); fcUI(); try{ c2RenderGrid(); metTitle(); mcUI(); setGridUI(); layoutField(); runChips(); }catch(e){} }
// a student who just picked a spot is asked which part they play, when their section has more than one (Trumpet 1, 2, 3)
window.fcMuSpot={has:()=>{ posBuild(); return HAS; },ask:()=>{ if(!MU.on) return; posBuild(); if(!HAS) return; base().then(()=>{ const s=mySec(); if(!s||s==='none') return; const l=lines(MAIN); if(l.length>1&&!l.some(p=>p[0]===lsGet('fc_mpart'))) pickPart(l,null); }).catch(()=>{}); }};
/* ---------- the AUDIO button: OFF, SCORE, PART ----------
   PART plays one instrument: a student's own (drill spot, and which part), a director's the one picked on Music. /m/notes.json holds every instrument's notes on the show's counts; the Met's playback (metMusic) plays them like the rest.
   The app's own notes stop at Part 4, and have no drums: SCORE takes those from the same file. */
const AU=mk('button','mAU',SPKI+'<span>OFF</span>',$id('mcBar')); AU.hidden=true; AU.onclick=()=>$id('bMusic').click();
const famG=(id,p)=>OWN?({w:0,s:0,b:/^(trumpet|mello)$/.test(p[2])?1:2})[p[3]]??3:/^(tp|hn)/.test(id)?1:/^(tb|btb|bar|tu|bs|bcl)/.test(id)?2:/^(vb|mb|sy|ms|sop)/.test(id)?3:0;
let NB=null, nbPart=false, nbMine=false, nbBusy=false, nbAt=0, nKey='', asked=false, couldPart=null, nbTold=false;
const canPart=()=>{ posBuild(); return HAS&&!(ONE&&mySec()==='none'); }, partNow=()=>INFO&&canPart()?myPart(MAIN):null;
// a student's phone plays the lines it has right away, so PART sounds with no signal, and gets the others after that
function nbLoad(){ if(nbBusy||Date.now()<nbAt) return; const more=NB&&nbPart&&navigator.onLine!==false&&!(playing||testing||metLive()), mine=!NB&&OWN&&STU&&!nbMine; if(NB&&INFO&&!more) return; nbBusy=true; if(mine) nbMine=true;
  Promise.all([NB&&!more?null:OWN?ownNotes(mine):muGet('notes').then(n=>({n})),base()]).then(([x])=>{ if(x&&(!mine||Object.values(x.n).some(m=>Object.keys(m).length))){ NB=x.n; nbPart=!!x.part; } })
  .catch(()=>{ nbAt=Date.now()+(more?60000:5000); if(!NB&&mus.on&&mus.part&&!nbTold){ nbTold=true; vShow('No sound for PART yet','It needs a signal the first time',true); } }).finally(()=>{ nbBusy=false; fcPart.notes(); }); }
/* each instrument's notes on the show's counts, from its own notes in the score ([measure, quarter, length, midi]) and the show's beats. A measure that plays twice sounds twice; a note the drill cuts off isn't there;
   one that leads into counts the music waits on rings through them */
async function ownNotes(here){ let part=false; const out={}, H=new Set(MUS.hold||[]); await Promise.all(MUS.mv.map(async(S,k)=>{ const O=out['s'+k]={}; if(!S) return; const at=new Map(); let was=null; (D.beats||[]).forEach(b=>{ if(b[1]!==k||b[6]) return; const mi=parseInt(b[2],10)-S.first; if(b[3]===1||!was||was.mi!==mi||b[3]!==was.k+1||b[0]-was.c>1.01){ was={mi,c:b[0],n:b[4],ts:b[5],b:new Map()}; if(!at.has(mi)) at.set(mi,[]); at.get(mi).push(was); } was.b.set(b[3]-1,b[0]); if(was.b.size>1) was.sp=(b[0]-was.c)/1; was.c=b[0]; was.k=b[3]; });
  await Promise.all(MUS.lines[k].map(async p=>{ if(here&&!await FCPages.zip(`${S.h}|n${p[5]}`)){ part=true; return; } const l=await FCPages.notes(S,p[5]), o=O[p[0]]=[], seen=new Set(); l.forEach(([mi,q,d,m])=>(at.get(mi)||[]).forEach(x=>{ const [u,v]=x.ts.split('/').map(Number), w=(S.q&&S.q[mi]||4*u/v)/x.n, i=Math.floor(q/w+1e-6), c=x.b.get(i); if(c===undefined) return; const sp=x.sp||1, a=f4(c+(q/w-i)*sp); let z=a+d/w*sp; let h=Math.ceil(z-1e-6); if(H.has(h)){ while(H.has(h)) h++; z=h; } const key=a+'|'+m; if(seen.has(key)) return; seen.add(key); o.push([a,f4(Math.max(a+.05,z)),m]); })); o.sort((a,b)=>a[0]-b[0]); })); })); return {n:out,part}; }
const f4=v=>Math.round(v*1e4)/1e4;
// a note's counts once the director's added measures are in: the same move the app's own notes get
const moved=n=>{ let a=newCount(n[0]), z=newCount(n[1]); for(const s of ADDS){ const c0=s.s-s.c; if(a<=c0+.99&&z>c0+1) z=Math.min(z,c0+1); } return [a,z]; };
function m17(l){ const x=SC.find(i=>i.ctl.t==='m17'), two=x&&chOf(x)==='twice', out=[]; for(const n of l){ if(n[0]>=65&&n[0]<69){ if(two){ out.push(n,[n[0]+4,n[1]+4,n[2]]); continue; } if(n[1]>=68.99&&n[2]>0){ out.push([n[0],73,n[2]]); continue; } } out.push(n); } return out; }
window.fcPart={can:canPart,
  build(n){ if(!NB&&mus.on&&mus.part&&!pv.on&&canPart()) return []; if(!NB) return n; posBuild(); if(!HAS) return n; const put=(l,g)=>l.map(q=>[...moved(q),q[2],g]);
    if(mus.on&&mus.part&&!pv.on){ const id=partNow(); if(!id) return []; const out=[]; KEY.forEach(mv=>{ const p=partIn(mv,id), l=p&&NB[mv][p[0]]; if(l) out.push(...put(mv==='m12'?m17(l):l,famG(p[0],p))); }); return out; }
    const out=n.slice(), seen=new Set(); KEY.forEach(mv=>{ for(const id in NB[mv]){ const g=famG(id,OWN&&partIn(mv,id)); for(const q of put(NB[mv][id],g)){ if(q[2]>0){ if(mv!=='m4') break; const k=q[0]+'|'+q[2]+'|'+g; if(seen.has(k)) continue; seen.add(k); } out.push(q); } } }); return out; },
  // which notes play now; now = the button was just tapped, so make them at once
  notes(now){ if(mus.on) nbLoad(); const k=[!!NB,nbPart,mus.on&&mus.part&&!pv.on?'p:'+partNow():'s'].join(); if(k===nKey&&!now) return; const ch=k!==nKey; nKey=k; if(!ch) return; NOTES=buildNotes(); nNote=firstNoteFrom(count+.05); if(!now){ try{ mzStop(); }catch(e){} } },
  ui(){ const w=audWord(); [$id('dLmu'),$id('bMusic'),AU].forEach(e=>{ if(!e) return; let t=e.querySelector('span:not(.nt)')||[...e.childNodes].reverse().find(x=>x.nodeType===3); if(t&&t.textContent!==w){ t.textContent=w; } const l='Audio: '+w.toLowerCase(); if(e.getAttribute('aria-label')!==l) e.setAttribute('aria-label',l); });
    const c=canPart(); if(c!==couldPart){ couldPart=c; setMusicUI(); return; }
    cls(AU,'on',mus.on); const h=!(!$id('dLmu').getClientRects().length&&FC.metChain&&RUN.id&&(OWN||!SBX.zero)&&(D.notes||[]).length); if(AU.hidden!==h) AU.hidden=h;
    // beside the loop button; on a phone with no room there, right above it
    if(!h){ const B=$id('mcBar'), l=$id('lpB'), m=$id('mcSw'), tf=getComputedStyle(m).transform, w=l.offsetLeft-m.offsetLeft-(tf==='none'?0:new DOMMatrix(tf).e)-m.offsetWidth-8; if(l.offsetWidth){ const up=b.classList.contains('lay-phoneP')&&w<60; cls(B,'auUp',up); const v=Math.min(80,Math.max(60,w))+'px'; if(!up&&AU.style.getPropertyValue('--auw')!==v) AU.style.setProperty('--auw',v); } } else cls($id('mcBar'),'auUp',false); } };
// PART with no instrument yet: ask for the drill spot or the part. Closed without an answer: back to OFF
function askPart(){ if(!mus.on||!mus.part||!INFO){ asked=false; return; } if(!canPart()){ setMusic(scoreSrc()); return; } if(partNow()){ asked=false; return; }
  if(document.querySelector('dialog[open],#fcPop,#muL,#rmPop')) return; if(asked==='x'){ asked=false; setMusic('off'); return; }
  if(!mySec()){ if(asked==='spot'){ asked=false; setMusic('off'); return; } asked='spot'; fcSpot.pick(); return; }
  asked='x'; pickPart(lines(MAIN),null); }
setInterval(()=>{ fcPart.notes(); fcPart.ui(); askPart(); },250);
window.fcRehearsal=v=>{ if((v==='music')===MU.on) return; MU.on=v==='music'; lsSet('fc_rmode',MU.on?'music':null); mode(); if(STU&&MU.on&&!playing&&!testing&&!metLive()) fcGo('drill'); };
{ const row=segRow('modeRow','Drill or Music','Drill shows the field. Music shows '+(STU?'your music':'the scores')+' in its place.',[['drill','Drill'],['music','Music']],()=>MU.on?'music':'drill',fcRehearsal,$id('spotRow')||$id('setTabs')); row.dataset.tab='field'; }
addEventListener('resize',()=>{ if(window.fcPcSet) fcPcSet(); });
if(MU.on) mode();
// a student in Music mode starts on the music, not the Met (v123)
if(STU&&MU.on&&!/[?&]rc=/.test(location.search)&&!sessionStorage.getItem('fc_rm')) setTimeout(()=>{ if(FC.mode==='field') fcGo('drill'); },0);
})();
