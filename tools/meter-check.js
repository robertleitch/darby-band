// Meter checker for Field Commander. Run it before every release that touches the met, the music, the Drill or publishing.
// It makes a small show of its own (a score and some dots) in every meter, reads it the way the app reads a band's files, and plays it
// with every answer the app offers: in the director's Drill, music and Met, and in a published copy. It fails when
//   the clicks aren't where they should be · the music isn't on them (bunches up) · the drill moves backward · the count skips or goes backward · METER says something else than the score.
//
// Run:  node tools/meter-check.js            all of it, about 2 minutes
//       node tools/meter-check.js 6/8        only the lines with 6/8 in them
//       node tools/meter-check.js 1of2       half of it (2of2: the other half)
//       SITE=/path/to/another/copy           checks that copy of the site
const {chromium}=require('playwright'), http=require('http'), fs=require('fs'), path=require('path');
const ROOT=process.env.SITE||path.join(__dirname,'..'), MIME={html:'text/html',js:'text/javascript',mjs:'text/javascript',json:'application/json',woff2:'font/woff2',png:'image/png'}, ONLY=process.argv[2]||'', BPM=140;
// [meter, the meter around it, answer, clicks in a bar, counts shown in a bar, which counts click softer/not at all every third, Show Setup change]
const C=[['6/8','3/4','2',2,6,1],['6/8','3/4','6',6,6,0],['6/8','3/4','3',3,3,0],['6/8','3/4','',3,3,0],['6/8','4/4','2',2,6,1],['6/8','4/4','6',6,6,0],['6/8','4/4','',2,6,1],['9/8','4/4','2',3,9,1],['9/8','3/4','6',9,9,0],['12/8','4/4','2',4,12,1],['12/8','4/4','6',12,12,0],
  ['3/8','3/4','',1,3,1],['2/2','4/4','',2,2,0],['2/4','4/4','',2,2,0],['3/4','4/4','',3,3,0],['4/4','3/4','',4,4,0],['5/4','4/4','',5,5,0],['6/4','3/4','',6,6,0],['5/8','4/4','',5,5,0],['7/8','4/4','',7,7,0],
  ['3/4','4/4','',2,6,1,'6/8'],['3/4','4/4','6',6,6,0,'6/8'],['4/4','3/4','',2,2,0,'2/2']];
const runs=[]; C.forEach(c=>{ runs.push({c,as:'director',at:'drill'},{c,as:'published',at:'drill'}); if(c[2]!==''||c[6]) runs.push({c,as:'director',at:'met'}); if(c[1]==='3/4'||c[6]) runs.push({c,as:'director',at:'music'}); });
const name=r=>`${r.c[0]} beside ${r.c[1]}${r.c[6]?`, changed to ${r.c[6]} in Show Setup`:''}, ${r.c[2]?`answer ${r.c[2]}`:'not answered'}, ${r.as}, ${r.at}`, part=/^(\d)of(\d)$/.exec(ONLY), list=runs.filter((r,i)=>part?i%+part[2]===+part[1]-1:name(r).includes(ONLY));

// everything below `page` runs in the browser
const make=async([[ts,by,ans,,,,edit],as,BPM])=>{ await anaLib(); const e8=t=>{ const [a,b]=t.split('/').map(Number); return a*8/b; }, plan=[[by,3],[ts,4],[by,3]], steps=t=>{ const [a,b]=t.split('/').map(Number); return b===8?(a%3===0&&a>3?a/3:Math.max(1,Math.floor(a/2))):a*4/b; };
  let n=0, x='', was=''; for(const [t,k] of plan) for(let q=0;q<k;q++){ n++; const [a,b]=t.split('/'); x+=`<measure number="${n}">${t!==was||n===1?`<attributes>${n===1?'<divisions>2</divisions>':''}<time><beats>${a}</beats><beat-type>${b}</beat-type></time></attributes>`:''}${n===1?`<direction><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${BPM}</per-minute></metronome></direction-type><sound tempo="${BPM}"/></direction>`:''}${Array.from({length:e8(t)},(_,i)=>`<note><pitch><step>${'CDEFGAB'[i%7]}</step><octave>4</octave></pitch><duration>1</duration><type>eighth</type></note>`).join('')}</measure>`; was=t; }
  const xml=`<?xml version="1.0"?><score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Trumpet</part-name></score-part></part-list><part id="P1">${x}</part></score-partwise>`, score=FCShow.scoreRead(xml,'M1.musicxml'); score.pg=await FCPages.add(xml,score);
  const S=[['1',0]]; let bar=0; [[by,3],[ts,2],[ts,2],[by,3]].forEach(([t,k],i)=>{ S.push([String(i+2),steps(t)*k,bar+1]); bar+=k; }); let s=0; const sets=S.map(([l,c])=>({l,c,s:s+=c}));
  const perf=Array.from({length:8},(_,k)=>({l:'T'+(k+1),n:'Trumpet',at:Object.fromEntries(S.map(([l,c],i)=>[l,{c,xy:[20+k*4+i*6,30+(i%2)*4],t:'on 50 yd ln'}]))}));
  const z=FCShow.analyze({dots:{title:'Meter check',lost:0,ex:'',perf,sets},scores:[score]}), A=ans&&!edit?{six3:{v:ans},six2:{v:ans}}:{}, D=FCShow.build(z,A), src=await FCShow.keepOf(z,'x');
  const offered=Object.fromEntries((D.deb||[]).filter(q=>/^six/.test(q.id)).map(q=>[q.id,q.o.map(o=>o[0])]));
  localStorage.clear(); localStorage.setItem('rm_prefs',JSON.stringify({ciMode:'std',ciStd:2,fdb:false})); FCShow.save(D,'',src); localStorage.setItem('fc_showprev','!app'); return offered; };
const play=async([[ts,by],at])=>{ document.querySelectorAll('dialog[open]').forEach(d=>d.close()); window.CL=[]; window.NT=[]; const ck=click; click=function(t,k,v){ if(v!=='ci') CL.push(t); return ck(t,k,v); }; const pn=playNote; playNote=function(t){ NT.push(t); return pn.apply(this,arguments); }; mus.on=true; mus.src='synth';
  if(at==='music'){ fcRehearsal('music'); at='drill'; window.__mu=1; } metLoadRun('show'); fcGo(at); if(at==='met') runFromSet(1); else { goSet(0); if(!drillPlayOnMet()) return {err:'nothing played'}; } const F=[]; let go=1; const col=()=>{ const k=[...document.querySelectorAll('#c2Beats>i')]; return [k.length,k.findIndex(e=>e.classList.contains('on')),k.filter(e=>e.classList.contains('q')).length]; };
  const all=D.beats.length, t0=Date.now(); (function f(){ if(!go) return; const r=metPos(); if(r&&!r.ci) F.push([vNow(),r.p,...col(),window.__mu?document.querySelector('#muInfo [data-k=d]').textContent:document.getElementById('dLts')?.textContent||'',window.__mu?document.querySelector('#muInfo [data-k=c]').textContent:'']); requestAnimationFrame(f); })();
  await new Promise(ok=>{ const q=setInterval(()=>{ if(!C2.on||Date.now()-t0>45000){ clearInterval(q); ok(); } },100); }); go=0; return {CL,NT,F,S:SETS.map(s=>s.s),deb:!!D.deb,stu:STU}; };

(async()=>{ const srv=http.createServer((q,r)=>{ let p=q.url.split('?')[0]; if(p.endsWith('/')) p+='index.html'; try{ const b=fs.readFileSync(ROOT+p); r.setHeader('content-type',MIME[p.split('.').pop()]||'application/octet-stream'); r.end(b); }catch(e){ r.statusCode=404; r.end(); } }); await new Promise(ok=>srv.listen(0,ok)); const base='http://localhost:'+srv.address().port;
  const br=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); let bad=0;
  const one=async r=>{ const [ts,by,ans,clicks,shown,soft,edit]=r.c, out=[], cx=await br.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'}); await cx.route(u=>u.hostname!=='localhost',x=>x.abort()); const p=await cx.newPage(); p.on('pageerror',e=>out.push('page error: '+e.message.slice(0,160)));
    try{ await p.goto(base+'/Rehearsal.html'); await p.waitForFunction(()=>typeof anaLib==='function'&&typeof cnt!=='undefined'||document.readyState==='complete'); await p.waitForTimeout(700); const off=await p.evaluate(make,[r.c,r.as,BPM]);
      if(/^(6|9|12)\/8$/.test(ts)&&ans&&!Object.values(off).some(o=>o.includes(ans))) out.push(`the debrief doesn’t offer answer ${ans}: ${JSON.stringify(off)}`);
      await p.reload(); await p.waitForTimeout(1500);
      if(edit) await p.evaluate(([m,all])=>{ const s=m.split('/').map(Number); for(const b of Object.values(runBuild('show').blocks)) if(b.key===window.__k||(!window.__k&&BT[+b.key.slice(1)].p===SETS[1].s+1)) sedSet(b.key,{ts:s,a:b.a,b:b.b,bars:b.bars,chg:'smooth',crv:'lin',...(all?{all:1}:{})},'check'); },[edit,ans==='6']);
      if(r.as==='published'){ await p.evaluate(()=>{ const s=JSON.parse(FCPub.payload().show); localStorage.clear(); localStorage.setItem('rm_prefs',JSON.stringify({ciMode:'std',ciStd:2,fdb:false})); localStorage.setItem('fc_show',JSON.stringify(s.show)); for(const k in s.keep) localStorage.setItem(k,JSON.stringify(s.keep[k])); localStorage.setItem('fc_testview','student'); }); }
      await p.reload(); await p.waitForTimeout(1800); const R=await p.evaluate(play,[r.c,r.at]); if(R.err) throw new Error(R.err); if(r.as==='published'&&(R.deb||!R.stu)) out.push('this isn’t a published copy');
      // where every click and note has to be
      const e8=t=>{ const [a,b]=t.split('/').map(Number); return a*8/b; }, E=60/BPM/2, K=[], N=[]; let t=0; for(const [m,k,c] of [[by,3,+by.split('/')[0]],[ts,4,clicks],[by,3,+by.split('/')[0]]]) for(let q=0;q<k;q++){ const d=e8(m)*E; for(let i=0;i<c;i++) K.push(t+i*d/c); for(let i=0;i<e8(m);i++) N.push(t+i*E); t+=d; }
      const z=R.CL[0], c=R.CL.map(x=>x-z), o=[...new Set(R.NT.map(x=>(x-z).toFixed(3)))].map(Number).sort((a,b)=>a-b), off1=K.map((x,i)=>Math.abs((c[i]??99)-x)), w=Math.max(...off1);
      if(c.length!==K.length) out.push(`${c.length} clicks, should be ${K.length}`); else if(w>.012) out.push(`click ${off1.indexOf(w)+1} is ${Math.round(w*1000)} ms off`);
      const miss=N.slice(1).filter(x=>!o.some(y=>Math.abs(x-y)<.03)), extra=o.filter(y=>y>.05&&!N.some(x=>Math.abs(x-y)<.03)); if(miss.length||extra.length) out.push(`music: ${miss.length} notes missing, ${extra.length} in the wrong place${extra.length?` (at ${extra.slice(0,4).map(x=>x.toFixed(2)).join(', ')} s)`:''}`);
      let back=0, jump=0; R.F.forEach((f,i)=>{ if(!i) return; const d=f[1]-R.F[i-1][1], dt=f[0]-R.F[i-1][0]; if(d<-.02) back++; if(d>dt*12+.2) jump++; }); if(back) out.push(`the drill goes backward ${back} times`); if(jump) out.push(`the drill jumps ahead ${jump} times`);
      // the counts, in the frames inside the meter being checked
      const M=R.F.filter(f=>f[1]>=R.S[1]+1.02&&f[1]<R.S[3]+.9), ns=[...new Set(M.map(f=>f[2]))], qs=[...new Set(M.map(f=>f[4]))]; if(ns.join()!==String(shown)) out.push(`shows ${ns.join(' and ')} counts, should be ${shown}`); if(qs.join()!==String(soft?shown-shown/3:0)) out.push(`${qs.join(' and ')} counts without a click, should be ${soft?shown-shown/3:0}`);
      let skip=0, last=null; M.forEach((f,i)=>{ if(f[3]<0) return; if(last!=null&&f[3]!==last&&f[3]!==(last+1)%shown&&f[0]-M[i-1][0]<E*.8) skip++; last=f[3]; }); if(skip) out.push(`the count skips or goes backward ${skip} times`);
      if(r.at==='music'){ const b=M.filter((f,i)=>i&&f[6]!==`${f[3]+1}/${shown}`&&M[i-1][6]!==`${f[3]+1}/${shown}`); if(b.length>2) out.push(`BEAT says ${b[0][6]} at count ${b[0][3]+1} of ${shown}`); }
      if(r.at!=='met'){ const m=[...new Set(M.map(f=>f[5]))].filter(Boolean); if(m.join()!==(edit||ts)) out.push(`METER says ${m.join(' and ')}, should be ${edit||ts}`); }
      if(M.length<20) out.push('too few frames to tell');
    }catch(e){ out.push('didn’t finish: '+e.message.slice(0,300)); } await cx.close(); if(out.length) bad++; console.log(`${out.length?'FAIL':'ok  '} ${name(r)}${out.map(x=>'\n       '+x).join('')}`); };
  const q=[...list]; await Promise.all(Array.from({length:+process.env.N||5},async()=>{ while(q.length) await one(q.shift()); })); await br.close(); srv.close(); console.log(bad?`${bad} of ${list.length} failed`:`All ${list.length} are right.`); process.exit(bad?1:0); })();
