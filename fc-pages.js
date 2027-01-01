/* SHEET MUSIC FROM THE BAND'S OWN SCORE FILES. RUN hands each score (MusicXML) to add(); from then on every page Music shows is drawn from that file, on this device. No AI, nothing is sent anywhere, and nothing here knows any band.
   Used by the analysis (fc-show.js), by Music mode (fc-music.js) and by PUBLISH.
   A piece = one page width of one instrument in one score (or of the full score, or of a family), or one instrument's notes for PART playback, or the score file itself. Its name starts with the score's own number (h, made from
   the file's content), so a page is always the right one: another version of the score is another number. Pieces are kept zipped in IndexedDB "fc_pages", shared by Standard and the Sandbox, and the ones no show uses any more are cleared.
   A page that isn't there yet is drawn when it is asked for. Drawing waits while the metronome plays. */
window.FCPages=(()=>{
const DB='fc_pages', PW=[950,1700,2150,2550], FW=[5000,6700,8000], SW=[3000,4200], FAM=['w','b','d','f'], CHECK=1700;
/* ---------------- kept on this device ---------------- */
let dbp=null; const mem=new Map();   // mem: only when the browser won't keep anything
const db=()=>dbp||(dbp=new Promise(ok=>{ try{ const r=indexedDB.open(DB,1); r.onupgradeneeded=()=>r.result.createObjectStore('p'); r.onsuccess=()=>{ r.result.onclose=r.result.onversionchange=()=>{ try{ r.result.close(); }catch(e){} dbp=null; }; ok(r.result); }; r.onerror=r.onblocked=()=>ok(null); }catch(e){ ok(null); } }));
const tx=async(mode,f)=>{ const d=await db(); if(!d) return undefined; return new Promise((ok,no)=>{ let r; const t=d.transaction('p',mode); t.oncomplete=()=>ok(r&&r.result); t.onerror=t.onabort=()=>no(t.error||new Error('This device has no room for the sheet music.')); r=f(t.objectStore('p')); }); };
const raw=async k=>mem.get(k)||await tx('readonly',s=>s.get(k)), keep=async(k,b)=>{ if(!await db()){ mem.set(k,b); return; } await tx('readwrite',s=>s.put(b,k)); }, keys=async()=>[...mem.keys(),...(await tx('readonly',s=>s.getAllKeys())||[])], drop=async l=>{ l.forEach(k=>mem.delete(k)); if(l.length&&await db()) await tx('readwrite',s=>{ l.forEach(k=>s.delete(k)); }); };
const pipe=async(b,T)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(T)).arrayBuffer()), zip=t=>pipe(new TextEncoder().encode(t),new CompressionStream('gzip')), unzip=async b=>new TextDecoder().decode(await pipe(b,new DecompressionStream('gzip')));

/* ---------------- the instruments, by the names in the file ---------------- */
// [section, family (woodwinds, brass, drumline, front, solo), its name, what the file may call it]
const SEC=[['flute','w','Flute',/flute|picc/i],['clarinet','w','Clarinet',/clarinet/i],['solo','s','Solo',/oboe|bassoon|sop(rano)? *(sax|solo)|english horn/i],['barisax','w','Bari Sax',/bari(tone)? *sax/i],['tenorsax','w','Tenor Sax',/tenor *sax/i],['alto','w','Alto Sax',/alto *sax|^alto/i],['trumpet','b','Trumpet',/trumpet|cornet|flugel/i],['mello','b','Mello or Horn',/horn|mello/i],['trombone','b','Trombone',/trombone/i],['baritone','b','Baritone or Euphonium',/baritone|euph/i],['tuba','b','Tuba',/tuba|sousa|contra/i],
  ['snare','d','Snare',/snare/i],['tenors','d','Tenors',/tenors?( drums?)?$|quads?|quints?/i],['bass','d','Bass Drum',/^bass(es| drums?)?( line)?( \d)?$/i],['front','f','Front Ensemble',/cym|vib|marimba|xylo|glock|synth|mallet|perc|timp|aux|rack|chime|bell|piano|keyb|drum *set|guitar|bass guitar|electric bass|sampl|gong|triangle|tambourine|conga|bongo/i]];
const secName=s=>(SEC.find(x=>x[0]===s)||[0,0,s])[2], famOf=s=>(SEC.find(x=>x[0]===s)||[0,'s'])[1];
function tidy(names){ const c=names.map(n=>n.replace(/~\d+$/,'').replace(/\s+in\s+[A-G](b|♭|#|♯)?(?=\s|$)/,'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/Sus Cym/,'Suspended Cymbal').replace(/^Solo (.+)/,'$1 Solo').replace(/Saxophone/,'Sax').replace(/(\d)-(\d)/,'$1–$2').replace(/\s+/g,' ').trim()||'No name'), n={}, k={}; c.forEach(x=>n[x]=(n[x]||0)+1);
  return c.map(x=>n[x]>1?x+' '+(k[x]=(k[x]||0)+1):x).map(n=>{ const s=SEC.find(s=>s[3].test(n)); return {n,s:s?s[0]:'',f:s?s[1]:''}; }); }

/* ---------------- a score file comes in ---------------- */
// what the pages don't use goes first: exact spots, colors, fonts, playback instruments. A 5 MB score is about 80 KB kept
const slim=t=>t.replace(/<!--[\s\S]*?-->/g,'').replace(/ (default-[xy]|relative-[xy]|color|font-family|font-style|font-size|font-weight|justify|valign|halign|id="[^"]*" xml:space|width)="[^"]*"(?=[^<>]*>)/g,'').replace(/<(instrument id|midi-device)[^>]*\/>/g,'').replace(/<(score-instrument|midi-instrument|defaults|identification)[ >][\s\S]*?<\/\1>/g,'').replace(/>\s+</g,'>\n<');
const hex=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('');
const STEP={C:0,D:2,E:4,F:5,G:7,A:9,B:11}, LET='CDEFGAB', DRUM=[30,32,34,35,36,38,40], r4=x=>Math.round(x*1e4)/1e4;
/* score = what scoreRead (fc-show.js) made of the same file: its printed measure numbers are the ones used here. Gives {h, first, last, q, marks, P:[{p,n,s,f,st}]}
   and keeps, for each instrument, its notes: [measure index, quarter, quarters long, midi (concert)]; a negative midi is a drum, -(kind*10+height). Kinds: 1 snare 2 tenor 3 bass 4 cymbal 5 cymbal roll 6 rim or tick 7 other drum */
async function add(text,score){ const t=slim(text), h=await hex(t), x=new DOMParser().parseFromString(t,'application/xml'), kids=(e,n)=>[...e.children].filter(c=>c.nodeName===n), kid=(e,n)=>{ for(const c of e.children) if(c.nodeName===n) return c; return null; }, tt=(e,n)=>{ const c=e&&kid(e,n); return c?c.textContent.trim():''; };
  const nm={}; x.querySelectorAll('part-list > score-part').forEach(p=>nm[p.id||p.getAttribute('id')]=tt(p,'part-name')); const parts=kids(x.documentElement,'part'), P=tidy(parts.map(p=>nm[p.id]||p.id)).map((o,i)=>({p:parts[i].id,...o,st:1})), M=score.M, first=parseInt(M[0].lab), run=M.every((m,i)=>+m.lab===first+i);
  const save=[], ink=[];
  parts.forEach((p,pi)=>{ const out=[], I=P[pi], tr={}, open={}, clef={}, shift={}; let div=1, want=[]; const wait=[];
    kids(p,'measure').forEach((me,mi)=>{ let pos=0, last=0, n=0, sum=0; const late=wait.splice(0);
      for(const e of me.children){ const k=e.nodeName;
        if(k==='attributes'){ if(tt(e,'divisions')) div=+tt(e,'divisions'); if(tt(e,'staves')) I.st=Math.max(I.st,+tt(e,'staves')); kids(e,'transpose').forEach(q=>tr[q.getAttribute('number')||'']=(+tt(q,'chromatic')||0)+12*(+tt(q,'octave-change')||0)); kids(e,'clef').forEach(q=>clef[q.getAttribute('number')||'1']=[tt(q,'sign'),+tt(q,'line')||2,+tt(q,'clef-octave-change')||0]); }
        else if(k==='backup') pos-=+tt(e,'duration')/div; else if(k==='forward') pos+=+tt(e,'duration')/div;
        else if(k==='direction'){ const o=e.querySelector('octave-shift'); if(o){ const s=tt(e,'staff')||'1', z=o.getAttribute('size')==='15'?14:7, ty=o.getAttribute('type'); if(ty==='stop'){ if(+tt(e,'offset')>0) late.push(s); else shift[s]=0; } else if(ty!=='continue') shift[s]=ty==='down'?-z:z; } }
        else if(k==='note'){ const d=+tt(e,'duration')/div||0, ch=kid(e,'chord'), at=ch?last:pos; if(!ch){ last=pos; pos+=d; } if(kid(e,'rest')) continue; const pt=kid(e,'pitch'), un=kid(e,'unpitched'), sf=tt(e,'staff')||'1'; if(!pt&&!un) continue;
          if(!ch) for(let i=late.length;i--;) if(late[i]&&late[i].done===sf){ shift[sf]=0; late.splice(i,1); }
          if(e.getAttribute('print-object')!=='no'){ const c=clef[sf]||clef['1']||['G',2,0], dia=pt?+tt(pt,'octave')*7+LET.indexOf(tt(pt,'step'))-c[2]*7+(shift[sf]||0):(+tt(un,'display-octave')||5)*7+Math.max(0,LET.indexOf(tt(un,'display-step')||'B')), bot=c[0]==='F'?24-(c[1]-1)*2:c[0]==='C'?28-(c[1]-1)*2:c[0]==='G'?30-(c[1]-2)*2:30; n++; sum+=dia-bot; }
          const li=late.indexOf(sf); if(li>=0) late[li]={done:sf};   // the 8va ends after this note
          if(kid(e,'grace')||kid(e,'cue')||!(d>0)) continue; const ties=kids(e,'tie').map(q=>q.getAttribute('type')), tm=e.querySelector('tremolo'), sl=tm&&tm.getAttribute('type')!=='start'&&tm.getAttribute('type')!=='stop'?+tm.textContent||0:0;
          if(un){ const nh=tt(e,'notehead'), roll=sl>=3, dia=(+tt(un,'display-octave')||5)*7+Math.max(0,LET.indexOf(tt(un,'display-step')||'B')), hi=DRUM.map((v,i)=>[Math.abs(v-dia),i]).sort((a,b)=>a[0]-b[0])[0][1], K={snare:1,tenors:2,bass:3}[I.s], cy=/cym/i.test(I.n), c=cy?(roll?-50:-40):K?(nh==='x'||nh==='cross'?-60:-(K*10+(K>1?hi:0))):roll?-50:nh==='x'?-60:-70;
            if(ties.includes('stop')&&c!==-40){ const w=out[out.length-1]; if(w&&w[3]===c) w[2]=r4(w[2]+d); continue; }
            const ty={whole:4,half:2,quarter:1,eighth:.5,'16th':.25,'32nd':.125}[tt(e,'type')]; if(sl&&!roll&&ty){ const tmod=kid(e,'time-modification'), v=ty/2**sl*(tmod?+tt(tmod,'normal-notes')/+tt(tmod,'actual-notes'):1), N=Math.max(1,Math.round(d/v)); for(let i=0;i<N;i++) out.push([mi,r4(at+d*i/N),r4(d/N),c]); } else out.push([mi,r4(at),r4(d),c]); continue; }
          const mid=12*(+tt(pt,'octave')+1)+STEP[tt(pt,'step')]+Math.round(+tt(pt,'alter')||0)+(tr[sf]!==undefined?tr[sf]:tr['']||0), key=mid+'|'+tt(e,'voice'), was=ties.includes('stop')&&open[key]; if(was){ was[2]=r4(was[2]+d); if(!ties.includes('start')) delete open[key]; } else { const q=[mi,r4(at),r4(d),mid]; out.push(q); if(ties.includes('start')) open[key]=q; else delete open[key]; } } }
      late.forEach(s=>shift[s.done||s]=0); want.push([n,sum]); });
    save.push([`${h}|n${pi}`,out]); ink.push(want); });
  await keep(`${h}|xml`,await zip(t)); await keep(`${h}|ink`,await zip(JSON.stringify(ink))); for(const [k,o] of save) await keep(k,await zip(JSON.stringify(o)));
  let ts=''; const own=M.map(m=>{ const [a,b]=m.ts.split('/').map(Number); return m.q===4*a/b?0:m.q; });
  return {h,first:run?first:null,last:first+M.length-1,n:M.length,...(own.some(Boolean)?{q:own}:{}),marks:M.map((m,i)=>m.reh?first+i:null).filter(m=>m!==null),P}; }

/* a score that is only a PDF: the pages are shown as they are. It can't be followed or played: a PDF has shapes on paper, not notes and measures. lib = pdf.js.
   Which instrument a page is for: the one instrument name at its top, or the page before it. Gives {h, n: file, pages, w:[[name, first page, last page]]}; no name = the score */
async function addPdf(b,name,lib){ const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join(''); await keep(`${h}|pdf`,b.slice()); const doc=await lib.getDocument({data:b.slice(),verbosity:0}).promise, w=[];
  try{ for(let k=1;k<=doc.numPages;k++){ const pg=await doc.getPage(k), H=pg.getViewport({scale:1}).height, it=(await pg.getTextContent()).items.filter(i=>i.str.trim()), nm=[...new Set(it.map(i=>i.str.trim()).filter(t=>t.length<40&&SEC.some(s=>s[3].test(t))))], top=it.filter(i=>i.transform[5]>H*.8&&nm.includes(i.str.trim())).map(i=>i.str.trim()), n=nm.length>4||w[0]&&!w[0][0]?'':top.length?tidy([top[0]])[0].n:null, l=w[w.length-1]; if(n===null||l&&l[0]===n){ if(l) l[2]=k; else w.push(['',k,k]); } else w.push([n,k,k]); } return {h,n:name,pages:doc.numPages,w}; }finally{ try{ doc.destroy(); }catch(e){} } }

/* ---------------- drawing ---------------- */
let W=null, wid=0, wait={}, sent=new Set(), quiet=0; const hold={f:()=>false};
function work(q){ clearTimeout(quiet); if(!W){ W=new Worker('/fc-pages-work.js?v=134'); sent=new Set(); W.onmessage=e=>{ const f=wait[e.data.id]; delete wait[e.data.id]; f&&f(e.data); }; W.onerror=e=>{ const l=wait; wait={}; W=null; for(const k in l) l[k]({err:'The drawing engine didn’t start. It needs a signal the first time.'}); }; }
  return new Promise((ok,no)=>{ q.id=++wid; wait[q.id]=r=>{ quiet=setTimeout(()=>{ if(W&&!Object.keys(wait).length){ W.terminate(); W=null; } },20000); r.err?no(new Error(r.err)):ok(r); }; W.postMessage(q); }); }   // the engine leaves when there is nothing to draw: it takes a lot of memory
let host=null; async function paper(){ if(host) return host; await Promise.all([400,500,600].map(w=>document.fonts.load(w+' 20px "FC Text"').catch(()=>{}))); const s=document.createElement('style'); s.textContent='@font-face{font-family:Leipzig;src:url(/leipzig.woff2) format("woff2")}#fcpH{position:fixed;left:-3000px;top:0;width:1000px;height:10px;overflow:hidden;visibility:hidden;pointer-events:none;contain:strict}#fcpH text,#fcpH tspan{font-family:"FC Text",Inter,sans-serif!important}#fcpH tspan[font-family="Leipzig"],#fcpH tspan[font-family="Leipzig"] *{font-family:Leipzig!important}'; document.head.appendChild(s);
  host=document.createElement('div'); host.id='fcpH'; host.setAttribute('aria-hidden','true'); document.body.appendChild(host); await document.fonts.load('20px Leipzig').catch(()=>{}); return host; }
/* one page of the engine's picture into the short form Music draws (see draw() in fc-music.js): one entry for each line of music.
   {h, p:{'width|dashes':path}, g:{'shape size':[x,y,...]}, l: open lines, o: dots, t: words, m:[[measure,x0,x1]], s:[[top,bottom] of each staff]} */
function lines(svg,G){ const out=[], r=Math.round, ink=(s,k,d)=>(s.p[k]=s.p[k]||[]).push(d);
  svg.querySelectorAll('defs [id]').forEach(d=>{ const c=d.id.split('-')[0]; if(!G[c]) G[c]=(d.tagName==='g'?[...d.querySelectorAll('path')]:[d]).map(p=>p.getAttribute('d')).join(''); });
  for(const sy of svg.querySelectorAll('g.system')){ const bb=sy.getBBox(), Y=r(bb.y), left=bb.x, s={h:r(bb.height),p:{},l:[],g:[],t:[],o:[],m:[],s:[]}, X=v=>r(+v), y=v=>r(+v)-Y, mvd=d=>d.replace(/([MLC]?)\s*(-?[\d.]+)[ ,](-?[\d.]+)/g,(a,c,u,v)=>(c||' ')+X(u)+' '+y(v)), pts=q=>'M'+q.trim().split(/\s+/).map(q=>{ const [u,v]=q.split(','); return X(u)+' '+y(v); }).join('L');
    for(const e of sy.querySelectorAll('path,rect,polygon,polyline,ellipse,use,text')){ if(e.closest('[visibility=hidden],.placeholder')) continue; const a=k=>e.getAttribute(k), sw=a('stroke-width')||'0', T=e.tagName;
      if(T==='path') ink(s,sw+(a('stroke-dasharray')?'|'+a('stroke-dasharray'):''),mvd(a('d'))); else if(T==='polygon') ink(s,'1',pts(a('points'))+'Z'); else if(T==='polyline'){ // the last bit of a long hairpin, left over at the start of a line, would look like an accent
        const xs=a('points').trim().split(/\s+/).map(q=>+q.split(',')[0]), wd=Math.max(...xs)-Math.min(...xs); if(e.closest('.hairpin')&&wd<220&&Math.min(...xs)<left+1000) continue; s.l.push([+sw,pts(a('points'))]); }
      else if(T==='rect'){ const u=X(a('x')), v=y(a('y')), w=X(a('width')), h=X(a('height')), d=`M${u} ${v}h${w}v${h}h${-w}Z`; a('fill-opacity')==='0'?s.l.push([+sw,d]):ink(s,'1',d); } else if(T==='ellipse') s.o.push([X(a('cx')),y(a('cy')),X(a('rx')),X(a('ry'))]);
      else if(T==='use'){ const t=a('transform').match(/^translate\((-?[\d.]+), ?(-?[\d.]+)\) scale\(([\d.]+)(?:, ?([\d.]+))?\)$/); if(t) s.g.push([a('xlink:href').slice(1).split('-')[0],X(t[1]),y(t[2]),+t[3]]); }
      else { const cur=[], up=(q,at,cls,yes)=>{ let n=q; while(n&&n!==sy){ const v=n.getAttribute&&n.getAttribute(at); if(v) return v===yes?1:0; if(cls.test(n.getAttribute&&n.getAttribute('class')||'')) return 1; n=n.parentNode; } return 0; };
        for(const q of [...e.querySelectorAll('tspan')].filter(q=>!q.querySelector('tspan')&&q.textContent)){ const own=q.closest('tspan[x]'), px=q.closest('[font-size]').getAttribute('font-size'); cur.push([q.textContent,parseFloat(px)||0,up(q,'font-weight',/\b(ending|fing|reh|tempo)\b/,'bold'),up(q,'font-style',/\b(dir|dynam|mNum)\b/,'italic'),q.closest('[font-family=Leipzig]')?1:0,own?X(own.getAttribute('x')):null,own&&own.getAttribute('y')!=null?y(own.getAttribute('y')):null]); }
        if(cur.length) s.t.push([X(a('x')||0),y(a('y')||0),{start:0,middle:1,end:2}[a('text-anchor')||'start'],cur]); } }
    [...sy.querySelectorAll('g.measure')].forEach((m,i)=>{ const st=[...m.querySelectorAll('g.staff')].map(g=>{ const ln=[...g.children].filter(c=>c.tagName==='path').map(c=>c.getAttribute('d').match(/M(-?[\d.]+) (-?[\d.]+) L(-?[\d.]+) (-?[\d.]+)/)).filter(Boolean); return [+ln[0][1],+ln[0][3],+ln[0][2],+ln[ln.length-1][2]]; }); if(!i) s.s=st.map(q=>[y(q[2]),y(q[3])]); s.m.push([0,r(st[0][0]),r(st[0][1])]); });
    for(const k in s.p) s.p[k]=s.p[k].join(''); for(const k of ['l','o','t']) if(!s[k].length) delete s[k]; const g={}; s.g.forEach(([c,u,v,z])=>{ (g[c+' '+z]=g[c+' '+z]||[]).push(u,v); }); s.g=g; out.push(s); }
  return out; }
// every note head on the page against the file: the same number in each measure, on the same lines and spaces
function checkNotes(sys,want,first){ const got=new Map(); sys.forEach(s=>{ for(const k in s.g){ const c=parseInt(k,16)||0, cc=parseInt(k.slice(0,4),16); if(!(cc>=0xE0A0&&cc<=0xE10F)) continue; const a=s.g[k]; for(let i=0;i<a.length;i+=2){ const m=s.m.find(m=>a[i]>=m[1]-30&&a[i]<m[2]); if(!m) continue; let b=s.s[0]; s.s.forEach(q=>{ if(Math.abs((q[0]+q[1])/2-a[i+1])<Math.abs((b[0]+b[1])/2-a[i+1])) b=q; }); const w=got.get(m[0])||[0,0]; w[0]++; w[1]+=Math.round((b[1]-a[i+1])/((b[1]-b[0])/8)); got.set(m[0],w); } } });
  const few=[], off=[]; want.forEach(([n,sum],i)=>{ const g=got.get(first+i)||[0,0]; if(g[0]!==n) few.push(first+i); else if(g[1]!==sum) off.push(first+i); }); return {few,off}; }
// S = one score as the show knows it (add() made it; in a show, D.mus.mv[i])
const room=()=>new Promise(r=>setTimeout(r,0)), free=async()=>{ while(hold.f()) await new Promise(r=>setTimeout(r,700)); };
async function source(h){ const b=await raw(`${h}|xml`); if(b) return b; const s=window.FCSave&&FCSave.score&&await FCSave.score(h).catch(()=>null); if(s){ await keep(`${h}|xml`,s); return s; } return null; }
let line=Promise.resolve(); const turn=f=>{ const p=line.then(f); line=p.catch(()=>{}); return p; };   // one drawing at a time
const nameOf=(S,kind)=>{ const P=S.P; if(kind[0]==='p') return [P[+kind.slice(1)]]; if(kind==='full') return P; return P.filter(p=>p.f===kind); };
function make(S,kind,ws){ return turn(async()=>{ const have=new Set(await keys()); ws=ws.filter(w=>!have.has(pid(S,kind,w))); if(!ws.length) return null; await free();
    if(!W||!sent.has(S.h)){ const b=await source(S.h); if(!b) throw Object.assign(new Error('The score file isn’t on this device'),{gone:true}); await work({src:await unzip(b),h:S.h,off:S.first}); sent.add(S.h); }
    const P=nameOf(S,kind), r=await work({h:S.h,ids:P.map(p=>p.p),full:kind==='full',ws,names:Object.fromEntries(P.map(p=>[p.p,p.n]))}), box=await paper(), bad=[]; let want=null;
    for(let i=0;i<ws.length;i++){ await free(); const g={}, sys=[]; for(const s of r.svgs[i]){ box.innerHTML=s.replace(/<\?xml.*?\?>/,''); if(/-21474\d{5}/.test(s.replace(/<style[\s\S]*?<\/style>/g,''))) bad.push('spot'); sys.push(...lines(box.querySelector('svg'),g)); box.textContent=''; await room(); }
      let k=S.first; sys.forEach(s=>s.m=s.m.map(q=>[k++,q[1],q[2]])); if(k-S.first!==S.n) throw new Error(`It drew ${k-S.first} measures, and the score has ${S.n}`);
      const used={}; sys.forEach(s=>{ for(const q in s.g){ const c=q.split(' ')[0]; used[c]=g[c]; } });
      if(kind[0]==='p'&&ws[i]===CHECK){ want=want||JSON.parse(await unzip(await raw(`${S.h}|ink`))); const c=checkNotes(sys,want[+kind.slice(1)],S.first); if(c.few.length) bad.push(['few',c.few]); if(c.off.length) bad.push(['off',c.off]); }
      await keep(pid(S,kind,ws[i]),await zip(JSON.stringify({g:used,s:sys}))); }
    return bad; }); }
// a family is a list of instruments that can change with the director's answers, so the list is part of its name
const pid=(S,kind,w)=>`${S.h}|${kind}${/^[wbds]$|^f$/.test(kind)?'.'+nameOf(S,kind).map(p=>S.P.indexOf(p)).join('-'):''}|${w}`;
// RUN: every instrument once, each note checked. tell(done,of). Gives what came out wrong: [[instrument, what, measures]]
async function check(S,tell,on=()=>true){ const bad=[]; if(S.first===null) return [['','numbers',[]]]; for(let i=0;i<S.P.length&&on();i++){ tell(i,S.P.length); const had=await raw(`${S.h}|c${i}`); if(had){ bad.push(...JSON.parse(await unzip(had))); continue; } let b=[]; try{ await drop([pid(S,'p'+i,CHECK)]); b=(await make(S,'p'+i,[CHECK])||[]).map(x=>x==='spot'?[S.P[i].n,'spot',[]]:[S.P[i].n,...x]); }catch(e){ if(/engine didn’t start/.test(e.message)) throw e; b=[[S.P[i].n,'no',[],e.message]]; } bad.push(...b); await keep(`${S.h}|c${i}`,await zip(JSON.stringify(b))); } return bad; }

/* ---------------- what the app asks for ---------------- */
// a page: {g: the shapes it uses, s: its lines of music}. From this device, else from the publisher (a student's phone), else drawn now
async function fetchOne(k){ if(await raw(k)) return true; const b=api.source&&await api.source(k); if(b) await keep(k,b); return !!b; }
async function get(S,kind,w){ if(typeof S==='string') return fetchOne(S); const k=pid(S,kind,w); let b=await raw(k); if(!b&&api.source){ b=await api.source(k); if(b) await keep(k,b); } if(!b){ await make(S,kind,[w]); b=await raw(k); } if(!b) throw new Error('gone'); return JSON.parse(await unzip(b)); }
async function notes(S,i){ const k=`${S.h}|n${i}`; let b=await raw(k); if(!b&&api.source){ b=await api.source(k); if(b) await keep(k,b); } if(!b){ const x=await source(S.h); if(!x) throw new Error('gone'); await add(await unzip(x),{M:S0(S)}); b=await raw(k); } return JSON.parse(await unzip(b)); }
const S0=S=>Array.from({length:S.n},(_,i)=>({lab:String(S.first+i),ts:'4/4',q:4,reh:S.marks.includes(S.first+i)?'1':''}));   // only the notes are wanted again
const plan=(mus,o={})=>mus.mv.flatMap(S=>S&&S.first!==null?[...S.P.map((p,i)=>[S,'p'+i,PW]),...(o.scores===false?[]:[[S,'full',FW],...FAM.filter(f=>S.P.some(p=>p.f===f)).map(f=>[S,f,SW])])]:[]);
// everything not drawn yet, the instrument in use first. Runs by itself after a show opens
let going=null; async function ready(mus,o={}){ mus=mus||api.show; if(!mus) return []; if(going&&o.tell) await going; if(going) return going; return going=(async()=>{ const have=new Set(await keys()), l=plan(mus,o).filter(([S,k,ws])=>ws.some(w=>!have.has(pid(S,k,w)))); if(o.first) l.sort((a,b)=>o.first(b[0],b[1])-o.first(a[0],a[1])); let n=0; const bad=[]; for(const [S,k,ws] of l){ api.left=l.length-n++; o.tell&&o.tell(n-1,l.length); try{ await make(S,k,ws); }catch(e){ bad.push([k,e.message]); if(e.gone) break; } } api.left=0; return bad; })().finally(()=>{ going=null; api.left=0; }); }
// for PUBLISH: the pieces of this show, each one sent alone. part = the instrument's line in the show (D.mus), so a phone gets its own
async function list(mus){ mus=mus||api.show; if(!mus) return []; const have=new Set(await keys()), at=(S,i)=>{ const l=mus.lines[mus.mv.indexOf(S)].find(x=>x[5]===i); return l&&l[0]; }; const out=[]; plan(mus).forEach(([S,k,ws])=>ws.forEach(w=>out.push({id:pid(S,k,w),kind:k[0]==='p'?'part':'score',part:k[0]==='p'?at(S,+k.slice(1)):null,width:w}))); mus.mv.forEach(S=>S&&S.P.forEach((p,i)=>out.push({id:`${S.h}|n${i}`,kind:'notes',part:at(S,i)}))); return out.map(x=>({...x,here:have.has(x.id)})); }
// what this device needs when there is no signal: the picked instrument, in every score
async function want(){ const id=api.part&&api.part(); return id?(await list()).filter(x=>x.kind!=='score'&&api.mine(x)).map(x=>x.id):[]; }
// the line someone reads in score k: their own, or the one the director agreed on
const lineIn=(mus,k,id)=>{ const l=mus.lines[k]||[], t=(mus.stand[id]||{})[k]; return l.find(x=>x[0]===id)||l.find(x=>x[0]===t)||null; };
// pages of scores no show on this device uses any more
async function tidyUp(){ const on=new Set(); for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(/(^|:)fc_show$/.test(k)) for(const m of (SBX.raw.get(k)||'').matchAll(/"h":"([0-9a-f]{16})"/g)) on.add(m[1]); } const l=(await keys()).filter(k=>!on.has(k.split('|')[0])); await drop(l); return l.length; }
const api={add,addPdf,check,get,notes,ready,list,drop,tidyUp,zip:raw,keep,hold,secName,famOf,tidy,SEC:SEC.map(s=>[s[0],s[1],s[2]]),secs:n=>SEC.find(s=>s[3].test(n)),PW,FW,SW,left:0,source:null,show:null,part:null,want,lineIn,mine:x=>{ const id=api.part(), k=api.show.mv.findIndex(S=>S&&x.id.startsWith(S.h+'|')), l=lineIn(api.show,k,id); return !!l&&l[0]===x.part; },xml:h=>raw(h+'|xml')};
return api; })();
