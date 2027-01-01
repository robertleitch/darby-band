/* THE SHOW ANALYSIS: reads the band's own files into a show, lines the drill up with the music, asks the director what the files don't say, and builds it.
   Used by the app (APP SETUP) and by the director setup (Analyze). Loaded only when it is needed. It runs on this device: no AI, no tokens, nothing is sent anywhere.
   Reads: Pyware drill (.3dz/.3dj): people, sets, counts, instructions, measures and the drill writer's taps. NOT the dots: Pyware stores those scrambled.
          Coordinate sheets (.pdf, made by Pyware): the dots.    Scores (.musicxml .xml .mxl): measures, meters, tempos, marks, notes. */
(function(){
const td=new TextDecoder();
/* ---------------- files ---------------- */
const url=id=>'https://www.googleapis.com/drive/v3/files/'+id+'?'+new URLSearchParams({alt:'media',supportsAllDrives:'true',key:FCK});
async function bytes(id,from,to){ let r; const part=from!==undefined; try{ r=await fetch(url(id),part?{headers:{Range:`bytes=${from}-${to}`}}:{}); }catch(e){ throw new Error('Could not reach Google Drive. Check the internet connection.'); }
  if(!r.ok) throw new Error('Google Drive would not open the file ('+r.status+')'); const b=new Uint8Array(await r.arrayBuffer());
  return part&&r.status===200?b.subarray(from<0?Math.max(0,b.length+from):from,to===''?undefined:to+1):b; }
async function sizeOf(id){ const j=await gGet('drive/v3/files/'+id,{fields:'size',supportsAllDrives:'true'}); return +j.size; }
async function inflate(b){ return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
// one file out of a zip, reading only the end of the zip (its list) and that file: a 60 MB drill needs about 6 MB
async function unzip(get,size,want){ const at=Math.max(0,size-66000), tail=await get(at,size-1), v=new DataView(tail.buffer,tail.byteOffset,tail.length); let e=tail.length-22; while(e>=0&&v.getUint32(e,true)!==0x06054b50) e--;
  if(e<0) throw new Error('The file is not a zip this can open'); let n=v.getUint16(e+10,true), len=v.getUint32(e+12,true), off=v.getUint32(e+16,true), dir=off>=at?tail.subarray(off-at):await get(off,off+len-1), d=new DataView(dir.buffer,dir.byteOffset,dir.length), o=0;
  for(;n--;){ const nl=d.getUint16(o+28,true), name=td.decode(dir.subarray(o+46,o+46+nl)); if(want(name)){ const m=d.getUint16(o+10,true), cs=d.getUint32(o+20,true), lo=d.getUint32(o+42,true);
      const h=await get(lo,Math.min(size,lo+30+1000+cs)-1), hv=new DataView(h.buffer,h.byteOffset,h.length), s=30+hv.getUint16(26,true)+hv.getUint16(28,true), c=h.subarray(s,s+cs); return m?await inflate(c):c; }
    o+=46+nl+d.getUint16(o+30,true)+d.getUint16(o+32,true); }
  return null; }
const inMem=b=>[async(a,z)=>b.subarray(a,z+1),b.length];
async function readFile(f){ const n=f.n.toLowerCase();
  if(/\.3dz$/.test(n)){ const size=await sizeOf(f.id), b=await unzip((a,z)=>bytes(f.id,a,z),size,x=>/\.3d[aj]$/i.test(x)); if(!b) throw new Error('No drill inside this Pyware file'); return {drill:drillRead(b)}; }
  if(/\.3d[aj]$/.test(n)) return {drill:drillRead(await bytes(f.id))};
  if(/\.pdf$/.test(n)) return pdfRead(await bytes(f.id));
  if(/\.mxl$/.test(n)){ const b=await bytes(f.id), x=await unzip(...inMem(b),x=>/\.(musicxml|xml)$/i.test(x)&&!/^META-INF/i.test(x)); if(!x) throw new Error('No score inside this file'); return {score:scoreRead(td.decode(x),f.n)}; }
  if(/\.(musicxml|xml)$/.test(n)){ const b=await bytes(f.id), t=b[0]===0xfe||b[0]===0xff?new TextDecoder(b[0]===0xfe?'utf-16be':'utf-16le').decode(b):td.decode(b); return {score:scoreRead(t,f.n)}; }
  return null; }

/* ---------------- Pyware drill: a run of chunks, each a 4-letter name, a length and the data ---------------- */
function drillRead(b){ const v=new DataView(b.buffer,b.byteOffset,b.length), tag=o=>String.fromCharCode(b[o],b[o+1],b[o+2],b[o+3]), got={};
  if(tag(0)!=='3DJV') throw new Error('This Pyware file is a kind the app can’t read yet');
  let o=4; while(o<400&&tag(o)!=='PRP1') o++;
  for(;o+8<b.length&&/^[A-Z0-9]{4}$/.test(tag(o));o+=8+v.getUint32(o+4)) got[tag(o).slice(0,3)]=[o+8,v.getUint32(o+4)];
  if(!got.CST||!got.PTB) throw new Error('This Pyware file is a kind the app can’t read yet');
  let p; const str=w=>{ const l=w===4?v.getUint32(p):v.getUint16(p); if(l>1e5||p+l>b.length) throw new Error('This Pyware file is a kind the app can’t read yet'); const s=td.decode(b.subarray(p+w,p+w+l)); p+=w+l; return s; };
  p=got.CST[0]; let n=v.getUint16(p); p+=2; const cast=[]; for(;n--;){ p+=8; cast.push({l:str(4),n:str(2).trim(),sub:str(2)}); p+=4; }
  p=got.PTB[0]+2; n=v.getUint16(p); p+=2; const sets=[]; let main=0, sub=0;
  for(;n--;){ p+=8; const s=v.getUint16(p); p+=3; const part=str(2), m=str(2), i=str(4), nt=str(2), isSub=v.getUint8(p+9)===1; p+=14;
    if(isSub&&main) sub++; else { main++; sub=0; } sets.push({l:main+(sub?String.fromCharCode(64+sub):''),s,c:sets.length?s-sets[sets.length-1].s:0,p:part.trim().replace(/^PART\b/,'Part'),m,i,n:nt}); }
  if(sets.length<2||sets.some((s,k)=>k&&s.c<=0)) throw new Error('The sets in this Pyware file didn’t read cleanly');
  let title='',credit=''; if(got.PRF){ p=got.PRF[0]; title=str(2); } if(got.PRP){ p=got.PRP[0]; credit=str(2).split('\n').map(s=>s.trim()).join(' · '); }
  // the taps: the time of every count in the show's recording
  let taps=null; for(let k=b.length-8;k>b.length-4e6&&k>0;k--) if(b[k]===83&&tag(k)==='SYNC'){ let q=k+10+2*v.getUint16(k+8); const c=v.getUint16(q); q+=2; if(c>8&&c<20000&&q+8*c<=b.length){ taps=[]; for(let j=0;j<c;j++) taps.push(+v.getFloat64(q+8*j).toFixed(3)); if(taps.some((t,j)=>!(t>=0)||(j&&t<=taps[j-1]))) taps=null; } break; }
  return {title,credit,cast,sets,taps}; }

/* ---------------- coordinate sheets ---------------- */
let PDFJS=null; const pdfLib=()=>PDFJS||(PDFJS=import('/lib/pdf.min.mjs').then(m=>{ m.GlobalWorkerOptions.workerSrc='/lib/pdf.worker.min.mjs'; return m; }));
// "SIDE 2: 2.0 steps inside 35 yd ln" + "5.5 steps in front of Visitor Hash (HS)" → yards from the 50 (side 2 is +) and from the front sideline. 8 steps are 5 yards
const HASH={HS:[17.5,35],NCAA:[20,32.5],CH:[20,32.5],COLLEGE:[20,32.5]};
function spot(t){ const a=/^(?:SIDE ([12]): )?(?:([\d.]+) steps (inside|outside) |On )(\d+) yd ln/i.exec(t), b=/(?:([\d.]+) steps (in front of|behind) |On )(Home|Visitor) (side line|Hash(?: \((\w+)\))?)\s*$/i.exec(t); if(!a||!b) return null;
  const st=.625, yd=+a[4], off=(+a[2]||0)*st*(a[3]==='inside'?-1:1), x=(50-yd+off)*(a[1]==='1'?-1:1), h=HASH[(b[5]||'HS').toUpperCase()]||HASH.HS, home=b[3]==='Home', y=(/side/.test(b[4])?(home?0:52.5):h[home?0:1])+(+b[1]||0)*st*(b[2]==='behind'?1:-1);
  return [+x.toFixed(4),+y.toFixed(4)]; }
async function pdfRead(b){ const lib=await pdfLib(), doc=await lib.getDocument({data:b,verbosity:0}).promise; try{ const t=(await (await doc.getPage(1)).getTextContent()).items.map(i=>i.str).join(' '); return /Performer:/.test(t)?{dots:await dotsRead(doc)}:/\bSet #\S/.test(t)?{charts:await chartsRead(doc,lib)}:{dots:null}; }finally{ try{ doc.destroy(); }catch(e){} } }
async function dotsRead(doc){ const perf=new Map(); let title='';
  for(let k=1;k<=doc.numPages;k++){ const pg=await doc.getPage(k), it=(await pg.getTextContent()).items.filter(i=>i.str.trim()).map(i=>({s:i.str,x:i.transform[4],y:i.transform[5]}));
    const who=it.filter(i=>/^Performer:/.test(i.s));   // one block under each: a name line, then a row for every set
    for(const w of who){ const right=Math.min(1e9,...who.filter(q=>q.x>w.x+20&&Math.abs(q.y-w.y)<40).map(q=>q.x)), low=Math.max(-1e9,...who.filter(q=>q.y<w.y-20&&Math.abs(q.x-w.x)<20).map(q=>q.y)), mine=i=>i.x>=w.x-4&&i.x<right-4;
      const line=it.filter(i=>mine(i)&&Math.abs(i.y-w.y)<2).sort((p,q)=>p.x-q.x).map(i=>i.s).join(' ').replace(/\s+/g,' ');
      const m=/Performer: ?(.*?) Symbol: ?(\S*) ?Label: ?(.*?) ?ID: ?(\d+) ?(.*)$/.exec(line); if(!m) continue; title=title||m[5].trim(); const l=/^\(unlabell?ed\)$/i.test(m[3].trim())?'':m[3].trim(), id=l||m[1].trim(); if(!perf.has(id)) perf.set(id,{l,n:m[1].trim(),at:{}}); const P=perf.get(id).at, rows=new Map();
      it.filter(i=>mine(i)&&i.y<w.y-2&&i.y>low+2).forEach(i=>{ const y=[...rows.keys()].find(q=>Math.abs(q-i.y)<1.6); if(y===undefined) rows.set(i.y,[i]); else rows.get(y).push(i); });
      for(const r of rows.values()){ const t=r.sort((p,q)=>p.x-q.x).map(i=>i.s.trim()).join(' ').replace(/\s+/g,' '), q=/^(\S+) (\d+) ((?:SIDE [12]: |On |[\d.]+ steps ).*)$/.exec(t); if(!q) continue; const xy=spot(q[3]); if(xy) P[q[1]]={c:+q[2],xy,t:q[3]}; } } }
  perf.delete('(unnamed)'); if(!perf.size) return null;   // some other PDF
  const first=[...perf.values()].sort((a,z)=>Object.keys(z.at).length-Object.keys(a.at).length)[0]; let s=0;
  return {title,perf:[...perf.values()],sets:Object.keys(first.at).sort((a,z)=>parseInt(a)-parseInt(z)||a.localeCompare(z)).map(l=>({l,c:first.at[l].c,s:s+=first.at[l].c}))}; }

/* ---------------- charts: one page for each set. The props are its gray lines: four strokes end to end make a box, and its name is written in the middle ---------------- */
const far=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]), r3=x=>Math.round(x*1e3)/1e3;
async function chartsRead(doc,lib){ const O=lib.OPS, by={}; for(let k=1;k<=doc.numPages;k++){ const pg=await doc.getPage(k), ops=await pg.getOperatorList(), tx=(await pg.getTextContent()).items.filter(i=>i.str.trim()), set=tx.map(i=>/^Set #(\S+)/.exec(i.str.trim())).find(Boolean); if(!set||by[set[1]]) continue;
    let m=[1,0,0,1,0,0], col=''; const st=[], dark=[], gray=[], seen=new Set();
    ops.fnArray.forEach((f,i)=>{ const a=ops.argsArray[i]; if(f===O.save) st.push([m,col]); else if(f===O.restore) [m,col]=st.pop()||[m,col];
      else if(f===O.transform) m=[a[0]*m[0]+a[1]*m[2],a[0]*m[1]+a[1]*m[3],a[2]*m[0]+a[3]*m[2],a[2]*m[1]+a[3]*m[3],a[4]*m[0]+a[5]*m[2]+m[4],a[4]*m[1]+a[5]*m[3]+m[5]];
      else if(f===O.setStrokeRGBColor) col=typeof a[0]==='string'?a[0].toLowerCase():'#'+[a[0],a[1],a[2]].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
      else if(f===O.constructPath&&a[0]===O.stroke){ const d=a[1]&&a[1][0]; if(!d||d.length!==6||d[0]!==0||d[3]!==1) return; const to=(x,y)=>[x*m[0]+y*m[2]+m[4],x*m[1]+y*m[3]+m[5]], l=[to(d[1],d[2]),to(d[4],d[5])]; if(col==='#404040'||col==='#3f3f3f') dark.push(l); else if(col==='#bfbfbf'||col==='#c0c0c0'){ const key=l.flat().map(v=>v.toFixed(1)).join(); if(!seen.has(key)){ seen.add(key); gray.push(l); } } } });
    // the field's own lines give the scale: goal line to goal line is 100 yards, and the front sideline is 0
    const flat=dark.filter(l=>Math.abs(l[0][0]-l[1][0])>300).flat(), up=dark.filter(l=>Math.abs(l[0][0]-l[1][0])<.3&&Math.abs(l[0][1]-l[1][1])>200).flat(); if(!flat.length||!up.length) continue;
    const x0=Math.min(...flat.map(q=>q[0]))-.3, k1=(Math.max(...flat.map(q=>q[0]))+.3-x0)/100, y0=Math.min(...up.map(q=>q[1])), yd=q=>[(q[0]-x0)/k1-50,(q[1]-y0)/k1];
    const g=gray.map(l=>l.map(yd)), box=[], line=[]; for(let i=0;i<g.length;){ const q=g.slice(i,i+4); if(q.length===4&&q.every((l,j)=>far(l[1],q[(j+1)%4][0])<.25)){ const c=q.map(l=>l[0]), e=[far(c[0],c[1]),far(c[1],c[2])], t=Math.atan2(c[1][1]-c[0][1],c[1][0]-c[0][0])*180/Math.PI+(e[0]>=e[1]?0:90);
          box.push({c:[r3((c[0][0]+c[1][0]+c[2][0]+c[3][0])/4),r3((c[0][1]+c[1][1]+c[2][1]+c[3][1])/4)],a:r3(((t%180)+180)%180),s:[Math.min(...e),Math.max(...e)],q:c.map(p=>p.map(r3))}); i+=4; } else { line.push(g[i].map(p=>p.map(r3))); i++; } }
    // names: the writing nearest the middle of a box (a turned box has it a little to the side)
    const words=[...new Map(tx.map(i=>[i.str.trim(),yd([i.transform[4]+(i.width||0)/2,i.transform[5]])])).entries()]; box.forEach(b=>b.n=words.filter(w=>/^[A-Za-z][\w-]{0,5}$/.test(w[0])).map(w=>[w[0],far([w[1][0],w[1][1]+.58],b.c)]).filter(w=>w[1]<1.8)); by[set[1]]={box,line}; }
  return Object.keys(by).length?{by}:null; }
// the same prop from set to set, in the shape the field draws: named boxes (desks), lines (panels) and one unnamed box
function propsOf(ch,sets,cast){ if(!ch) return null; const N=sets.length, prop=new Set(cast.filter(p=>!secOf(p.n)).map(p=>p.l)), who=new Set(cast.filter(p=>secOf(p.n)).map(p=>p.l)), pg=sets.map(s=>ch.by[s.l]||null), desks={}, size=[], pan=[], odd=[], one=[]; let miss=0;
  pg.forEach((g,i)=>{ if(!g){ miss++; return; } const nm=new Map(), took=new Set(); g.box.flatMap(b=>b.n.filter(x=>prop.has(x[0])||!who.has(x[0])&&x[1]<.45).map(x=>[b,...x])).sort((p,q)=>p[2]-q[2]).forEach(([b,n])=>{ if(!nm.has(b)&&!took.has(n)){ nm.set(b,n); took.add(n); } });
    g.box.forEach(b=>{ const n=nm.get(b); if(n){ (desks[n]=desks[n]||new Array(N).fill(null))[i]=[...b.c,b.a,null]; size.push(b.s); } else odd.push([i,b]); });
    const nb=odd.filter(o=>o[0]===i).map(o=>o[1]).sort((p,q)=>p.s[0]*p.s[1]-q.s[0]*q.s[1]); if(nb[0]) one[i]=nb[0].q; const more=nb.slice(1).flatMap(b=>b.q.map((c,j)=>[c,b.q[(j+1)%4]]));   // the smallest box with no name is the one drawn dotted; the others (a platform at the front) are drawn by their sides
    const free=new Set(pan.keys()); [...g.line,...more].forEach(l=>{ let best=-1, bd=6; free.forEach(t=>{ let w=null; for(let j=i-1;j>=0&&!w;j--) w=pan[t][j]; const d=w?Math.min(far(l[0],w[0])+far(l[1],w[1]),far(l[0],w[1])+far(l[1],w[0])):99; if(d<bd){ bd=d; best=t; } }); if(best<0){ pan.push(new Array(N).fill(null)); best=pan.length-1; } else { const w=pan[best].slice(0,i).filter(Boolean).pop(); if(far(l[0],w[1])+far(l[1],w[0])<far(l[0],w[0])+far(l[1],w[1])) l=[l[1],l[0]]; free.delete(best); } pan[best][i]=l; }); });
  const fill=a=>{ let f=a.find(Boolean); return a.map(x=>f=x||f); }; for(const k in desks) desks[k]=fill(desks[k]);   // a set with no page keeps the last spot
  const gone=pg.map(g=>!g), panels=sets.map((s,i)=>pan.map(t=>{ if(t[i]||!gone[i]) return t[i]; let j=i; while(j>0&&gone[j]) j--; return t[j]; })) , mid=j=>{ const a=size.map(s=>s[j]).sort((p,q)=>p-q); return a.length?r3(a[a.length>>1]):1; };
  return Object.keys(desks).length||pan.length||one.length?{deskSize:[mid(0),mid(1)],desks,panels,box:fill(sets.map((s,i)=>one[i]||null)),miss}:null; }

/* ---------------- scores ---------------- */
const NM=[[/flute|picc|clar|sax|oboe|bassoon|woodwind/i,0,'ww'],[/trumpet|cornet|horn|mello|flugel/i,1,'brass'],[/trombone|baritone|euph|tuba|sousa|contra/i,2,'brass'],[/snare|tenors?$|quad|quint|bass(es| drum)|cym|drum|perc|front|pit|marimba|vibe|xylo|synth|mallet/i,3,'perc'],[/guard|flag|rifle|sabre|saber|dance|twirl|major/i,3,'guard']];
const secOf=n=>/^bari(tone)? sax/i.test(n)?'ww':(NM.find(x=>x[0].test(n))||[0,0,''])[2], grpOf=n=>/sax/i.test(n)?0:(NM.find(x=>x[0].test(n))||[0,3])[1];
const STEP={C:0,D:2,E:4,F:5,G:7,A:9,B:11}, r4=x=>Math.round(x*1e4)/1e4;
const partName=f=>{ const m=/(?:\bpart|\bmvt?|\bmovement|\bM)[ ._]*(\d+)(?:\s*(?:-|&|and|to)\s*(\d+))?(?!\d)/i.exec(f); return m?'Part '+m[1]+(m[2]?'-'+m[2]:''):f.replace(/\.(musicxml|xml|mxl)$/ig,'').replace(/\.(musicxml|xml|mxl)$/ig,'').trim(); };
function scoreRead(text,file){ const x=new DOMParser().parseFromString(text,'application/xml'), root=x.documentElement; if(!root||root.nodeName!=='score-partwise'||x.querySelector('parsererror')) throw new Error('This score can’t be read. Export it again as MusicXML.');
  const kids=(e,n)=>[...e.children].filter(c=>c.nodeName===n), kid=(e,n)=>{ for(const c of e.children) if(c.nodeName===n) return c; return null; }, txt=(e,n)=>{ const c=e&&kid(e,n); return c?c.textContent.trim():''; };
  const names={}; kids(kid(root,'part-list'),'score-part').forEach(p=>names[p.id]=txt(p,'part-name').replace(/~\d+$/,'').trim()||p.id);
  const parts=kids(root,'part'), M=kids(parts[0],'measure').map(m=>({num:m.getAttribute('number'),q:0,w:[]})), notes=[]; let ts='4/4';
  parts.forEach((p,pi)=>{ let div=1, tr=0; const ties=new Map(), nm=names[p.id]||'', g=grpOf(nm);
    kids(p,'measure').forEach((m,mi)=>{ const R=M[mi]; if(!R) return; let pos=0, last=0, end=0;
      for(const e of m.children){ const k=e.nodeName;
        if(k==='attributes'){ const d=txt(e,'divisions'); if(d) div=+d; const t=kid(e,'time'); if(t&&!R.ts&&txt(t,'beats')) R.ts=txt(t,'beats').split('+').reduce((a,z)=>a+ +z,0)+'/'+txt(t,'beat-type'); const z=kid(e,'transpose'); if(z) tr=(+txt(z,'chromatic')||0)+12*(+txt(z,'octave-change')||0); }
        else if(k==='backup') pos-=+txt(e,'duration')/div; else if(k==='forward') pos+=+txt(e,'duration')/div;
        else if(k==='direction'||k==='sound'){ e.querySelectorAll('rehearsal').forEach(q=>R.reh=R.reh||q.textContent.trim());
          e.querySelectorAll('words').forEach(q=>{ const w=q.textContent.trim(); if(w&&!/[\ue000-\uf8ff]/.test(w)) R.w.push([w,pi]); });
          const mt=e.querySelector('metronome'), sd=k==='sound'?e:e.querySelector('sound[tempo]'); let bpm=0;
          if(mt&&txt(mt,'per-minute')){ const u={whole:4,half:2,quarter:1,eighth:.5,'16th':.25}[txt(mt,'beat-unit')]||1; bpm=parseFloat(txt(mt,'per-minute').replace(/[^\d.]/g,''))*u*(kid(mt,'beat-unit-dot')?1.5:1); }
          else if(sd&&sd.getAttribute('tempo')) bpm=+sd.getAttribute('tempo'); if(bpm>=20&&bpm<=400&&!R.bpm) R.bpm=r4(bpm); }
        else if(k==='barline'){ const q=kid(e,'repeat'), z=kid(e,'ending'); if(q) R[q.getAttribute('direction')==='forward'?'rf':'rb']=1; if(z&&z.getAttribute('type')==='start') R.end=(z.getAttribute('number')||'').split(/[ ,]+/).map(Number); }
        else if(k==='note'){ if(kid(e,'grace')) continue; const d=+txt(e,'duration')/div||0, at=kid(e,'chord')?last:pos; if(!kid(e,'chord')){ last=pos; pos+=d; } const pt=kid(e,'pitch'); if(e.querySelector('fermata')) R.ferm=1;
          if(pt&&!kid(e,'cue')){ const mid=12*(+txt(pt,'octave')+1)+STEP[txt(pt,'step')]+Math.round(+txt(pt,'alter')||0)+tr, tt=kids(e,'tie').map(q=>q.getAttribute('type')), key=mid+'|'+txt(e,'voice'), was=tt.includes('stop')&&ties.get(key);
            if(was){ was.d+=d; if(!tt.includes('start')) ties.delete(key); } else { const n={mi,at,d,mid,g,pi}; notes.push(n); if(tt.includes('start')) ties.set(key,n); } } }
        end=Math.max(end,pos); }
      R.q=Math.max(R.q,r4(end)); }); });
  M.forEach(m=>{ ts=m.ts=m.ts||ts; const [a,b]=ts.split('/').map(Number); if(!m.q) m.q=4*a/b; });
  // the printed measure numbers follow the rehearsal marks: a mark "7" on the 8th measure means the score starts at 0
  const off={}; M.forEach((m,i)=>{ if(/^\d+$/.test(m.reh||'')){ const k=+m.reh-i; off[k]=(off[k]||0)+1; } }); const best=Object.entries(off).sort((a,b)=>b[1]-a[1])[0]; M.forEach((m,i)=>m.lab=best?String(i+ +best[0]):m.num);
  // written-out order: repeats played twice, with their endings
  let ord=[], from=0, i=0, pass=1, guard=0; while(i<M.length&&guard++<5000){ const m=M[i]; if(m.rf&&i!==from){ from=i; pass=1; } if(m.end&&m.end[0]&&!m.end.includes(pass)){ let j=i+1; while(j<M.length&&!M[j].end&&!M[j-1].rb) j++; i=j; continue; } ord.push(i); if(m.rb&&pass<(m.end?Math.max(2,...m.end)+1:2)&&pass<4){ pass++; i=from; continue; } if(m.rb){ from=i+1; pass=1; } i++; }
  return {file,part:partName(file),title:txt(kid(root,'work')||root,'work-title')||txt(root,'movement-title'),parts:parts.map(p=>names[p.id]||p.id),M,ord,notes}; }

/* ---------------- line the drill up with the music ----------------
   Every measure is a number of steps (6/8, 9/8 and 12/8 are stepped on the dotted beat). Each set takes the next steps of music; the cheapest way through the whole show wins.
   Exact fits are free. A set with more or fewer counts than its music, a set that starts inside a measure, and music with no drill all cost something, and are what the director gets asked about. */
const steps=m=>{ const [a,b]=m.ts.split('/').map(Number); if(b===8||b===16){ const e=m.q*b/4; return Math.max(1,a%3===0&&a>3?Math.round(e/3):Math.max(1,Math.floor(e/2))); } return Math.max(1,Math.round(m.q)); };
function line(sets,scores){ const F=[], edge=new Set([0]); // F: one entry for each step of music
  scores.forEach((s,mv)=>{ s.ord.forEach(mi=>{ const m=s.M[mi], n=steps(m); for(let k=0;k<n;k++) F.push({mv,mi,k,n,m}); }); edge.add(F.length); });
  const N=F.length, S=sets.length, E=[...edge].sort((a,b)=>a-b), INF=1e9, mvEnd=new Int32Array(N+1); for(let p=0,e=1;p<=N;p++){ while(e<E.length&&E[e]<=p) e++; mvEnd[p]=E[Math.min(e,E.length-1)]; }
  const fermAt=new Uint8Array(N+1); F.forEach((f,p)=>{ if(f.m.ferm){ fermAt[p]=1; if(f.k===f.n-1) fermAt[p+1]=1; } });
  const start=p=>{ if(p>=N) return 0; const f=F[p]; return (f.k?1.2:0)-(f.k===0&&f.m.reh?.35:0); };
  let cur=new Float64Array(N+1).fill(INF); cur[0]=0; const back=[];
  for(let i=1;i<S;i++){ const c=sets[i].c, want=(/^\s*(\d+)/.exec(sets[i].m||'')||[])[1], nx=new Float64Array(N+1).fill(INF), bk=new Int32Array((N+1)*2).fill(-1);
    // music with no drill, only at the start or end of a part (a pickup or a tag)
    const sk=new Int32Array(N+1).map((_,p)=>p), cs=cur.slice(); for(let e=0;e<E.length;e++) for(let d=1;d<=40;d++) for(const [a,b] of [[E[e],E[e]+d],[E[e]-d,E[e]]]) if(a>=0&&b<=N&&a>=(E[e-1]||0)&&b<=(E[e+1]||N)){ const v=cur[a]+1.6+.12*d+(b<N&&F[b].k?.8:0); if(v<cs[b]-1e-9){ cs[b]=v; sk[b]=a; } }
    for(let p=0;p<=N;p++){ const v=cs[p]; if(v>=INF) continue; const s0=start(p)-(want&&p<N&&F[p].k===0&&F[p].m.lab===want?.5:0);
      const put=(q,x)=>{ if(v+x<nx[q]-1e-9){ nx[q]=v+x; bk[2*q]=p; bk[2*q+1]=sk[p]; } };
      put(p,2.6+.1*c);
      for(let d=-12;d<=8;d++){ const g=c+d; if(g<=0||p+g>N) continue; const q=p+g; let x=s0; if(d<0){ let fm=0; for(let z=Math.max(0,p-1);z<q;z++) if(fermAt[z]) fm=1; x+=2+.15*-d-(fm?1.2:0); } else if(d>0) x+=4+.4*d; if(q>mvEnd[p]&&p<N) x+=6; put(q,x); } }
    cur=nx; back.push(bk); }
  let q=0, bestV=INF; for(let p=0;p<=N;p++){ const v=cur[p]+(N-p?1.6+.05*(N-p):0); if(v<bestV){ bestV=v; q=p; } }
  const tail=[q,N], out=new Array(S).fill(null), skips=[]; for(let i=S-1;i>0;i--){ const p=back[i-1][2*q], a=back[i-1][2*q+1]; out[i]={a:p,b:q}; if(a!==p) skips.push([a,p,i]); q=a; }
  if(q>0) skips.push([0,q,1]); if(tail[0]<N) skips.push([tail[0],N,S]);
  return {F,out,skips:skips.reverse()}; }

/* ---------------- what the files say, and what to ask ---------------- */
const PROP=/desk|box|panel|platform|prop|ramp|stage|table|flat|screen|frame|wall|stair|cube|cart|door|tarp|chair|bench|podium|backdrop|scrim|column|tower/i;
const plural=(n,w)=>n+' '+w+(n===1?'':'s'), mr=(a,b)=>a===b?'m. '+a:'m. '+a+'–'+b;
function analyze(r){ const drill=r.drill, dots=r.dots, scores=r.scores, warn=[]; if(!drill&&!dots) throw new Error('No drill to read yet. Put the Pyware file (.3dz) or the coordinate sheets (PDF) in the Drill folder.');
  const sets=drill?drill.sets:dots.sets.map(s=>({...s,p:'',m:'',i:'',n:''})), cast=drill?drill.cast:dots.perf.map(p=>({l:p.l,n:p.n,sub:''}));
  if(drill&&dots){ const L=new Set(dots.sets.map(s=>s.l)), miss=sets.filter(s=>!L.has(s.l)||dots.sets.find(d=>d.l===s.l).c!==s.c); if(miss.length) warn.push(`The coordinate sheets and the Pyware file don’t match in ${miss.length===1?'set':'sets'} ${miss.slice(0,6).map(s=>s.l).join(', ')}${miss.length>6?' and more':''}. They may be from different versions.`); }
  const A=scores.length?line(sets,scores):null, kinds={}; cast.forEach(p=>kinds[p.n]=(kinds[p.n]||0)+1);
  const Q=[], unsure=Object.keys(kinds).filter(n=>!secOf(n)&&!PROP.test(n));
  unsure.forEach(n=>Q.push({id:'who:'+n,q:`The drill has ${kinds[n]} called “${n}”. What ${kinds[n]===1?'is it':'are they'}?`,o:[['person',kinds[n]===1?'A person':'People'],['prop',kinds[n]===1?'A prop':'Props']]}));
  const lab=p=>A.F[p].m.lab;
  // where the drill and the score don't agree: which one is right? Every one of these is also a box in Show Setup (B: {id, where it is, both versions})
  const B=[], two=(id,t,m,at,i,d,s)=>{ const b={id,t,m,at,i,o:[['drill',...d],['score',...s]]}; B.push(b); return b; }, quiet=[];
  if(A){ sets.forEach((s,i)=>{ const o=A.out[i]; if(!i||!o) return; const g=o.b-o.a, d=s.c-g; if(!g) return void quiet.push(s.l); if(!d) return;
      const m=mr(lab(o.a),lab(o.b-1)), t='Set '+s.l, C=n=>plural(n,'count'), near=[]; for(let k=Math.max(0,o.a-1);k<o.b;k++) if(A.F[k].m.ferm) near.push(k); let b;
      if(d>0){ const f=near[0], h=f!==undefined; b=two('more:'+s.l,t,m,'set',i,['Drill: '+C(s.c),h?`Holds in m. ${lab(f)}`:`Silent for ${d}`,h?`The music holds in m. ${lab(f)} for the extra ${d}.`:`It is silent for the extra ${d}.`],['Score: '+C(g),h?'No hold':'No wait',`${m} plays with no ${h?'hold':'wait'}. Set ${s.l} gets ${C(g)}.`]);
        Q.push({id:b.id,box:b,set:i,ferm:f,first:h&&f===o.a-1,q:`Set ${s.l} doesn’t match. Which is right?`,o:b.o}); }
      else { b=two('less:'+s.l,t,m,'set',i,['Drill: '+C(s.c),'The music is cut short',`The music in ${m} is cut short.`],['Score: '+C(g),`All of ${m} plays`,`All of ${m} plays. Set ${s.l} gets ${C(g)}.`]); Q.push({id:b.id,box:b,set:i,q:`Set ${s.l} doesn’t match. Which is right?`,o:b.o}); } });
    if(quiet.length) warn.push(`I found no music for ${quiet.length===1?'set '+quiet[0]:quiet.length>6?`${quiet.length} sets, from ${quiet[0]} to ${quiet[quiet.length-1]}`:'sets '+quiet.join(', ')}. Is a score missing?`);
    const pre=new Map(); A.skips.forEach(([a,b,i])=>{ const f=A.F[a], sc=scores[f.mv], m=mr(lab(a),lab(b-1)), n=plural(b-a,'count'), head=f.k===0&&f.mi===sc.ord[0], x=two((head?'pre:':'skip:')+f.mv+':'+lab(a),head?'Before set '+sets[Math.min(i,sets.length-1)].l:'After set '+sets[i-1].l,m,head&&i<sets.length?'before':'after',i,
        ['Drill',`Leave ${m} out`,`${m} is left out.`],['Score',`Play ${m}: ${n}`,`${m} plays (${n}) while everyone stands.`]); x.a=a; x.b=b;
      if(head){ const k=m+n; if(!pre.has(k)) pre.set(k,[]); pre.get(k).push([sc.part,x,m]); return; }
      Q.push({id:x.id,box:x,q:`${sc.part} has music after set ${sets[i-1].l} that the drill doesn’t use. Which is right?`,o:x.o}); });
    pre.forEach(l=>{ const ps=l.map(x=>x[0]), m=l[0][2]; Q.push({id:l[0][1].id,ids:l.map(x=>x[1].id),box:l[0][1],q:`${ps.length>1?ps.slice(0,-1).join(', ')+' and '+ps[ps.length-1]+' each start':ps[0]+' starts'} with ${m}, which the drill doesn’t use. Which is right?`,o:l[0][1].o}); });
    // words that change the tempo without saying to what
    scores.forEach((s,mv)=>{ s.M.forEach((m,mi)=>{ const w=m.w.find(x=>/^(freely|rubato|ad lib|colla voce|slower|faster|broadly)\b/i.test(x[0])); if(!w) return; let e=mi+1; while(e<s.M.length&&!s.M[e].reh&&!s.M[e].bpm&&!s.M[e].w.some(x=>/tempo|cadenza/i.test(x[0]))) e++; let bpm=120; for(let k=mi;k>=0;k--) if(s.M[k].bpm){ bpm=s.M[k].bpm; break; }
      const id=`tempo:${mv}:${mi}`, i=sets.findIndex((x,k)=>{ const o=A.out[k]; return k&&o&&o.b>o.a&&A.F.slice(o.a,o.b).some(f=>f.mv===mv&&f.mi>=mi&&f.mi<e); }); B.push({id,num:1,t:s.part,m:mr(m.lab,s.M[e-1].lab),at:'set',i:Math.max(1,i),same:Math.round(bpm),word:w[0]});
      Q.push({id,num:1,mv,mi,e,q:`${s.part}, ${mr(m.lab,s.M[e-1].lab)} says “${w[0]}”, with no speed. What tempo should the app use?`,o:[['same','Stay at '+Math.round(bpm)]]}); }); }); }
  return {sets,cast,kinds,A,Q,B,warn,scores,props:r.props||propsOf(r.charts,sets,cast),drill,dots,title:drill&&drill.title||dots&&dots.title||'',name:(scores.find(s=>s.title)||{}).title||''}; }

/* ---------------- build the show, in the shape the app already plays ---------------- */
// which one was picked; answers kept by v126 and v127 said it in other words
const picked=(ans,id)=>{ const v=(ans[id]||{}).v; return v==='score'||v==='music'||v==='need'?'score':'drill'; };
function build(z,ans){ ans=ans||{}; const {A,scores}=z, sets=[], out=[];   // sets: the drill's, with the score's counts where the score was picked. Music the drill doesn't use, when it plays, is a set of its own where everyone stands
  { const extra=(b,p,i)=>{ const l=(i?z.sets[i-1].l:'')+'+', n=b.b-b.a; sets.push({l,c:n,p,m:b.m.replace(/^m\. /,''),i:`All - Hold ${n}`,n:'',mus:1,k:0}); out.push({a:b.a,b:b.b}); }, S=z.sets, B=z.B.filter(b=>b.a!==undefined&&picked(ans,b.id)==='score');
    S.forEach((s,i)=>{ B.filter(b=>b.i===i).forEach(b=>extra(b,b.at==='after'?S[i-1].p:s.p,i)); const o=A&&A.out[i], g=o?o.b-o.a:0; sets.push({...s,c:i&&g&&g!==s.c&&picked(ans,(s.c>g?'more:':'less:')+s.l)==='score'?g:s.c,k:s.s}); out.push(o||null); }); B.filter(b=>b.i>=S.length).forEach(b=>extra(b,S[S.length-1].p,S.length));
    let t=0; sets.forEach((s,i)=>{ s.s=i?t+=s.c:s.s; }); }
  const same=sets.length===z.sets.length&&sets.every((s,i)=>s.s===z.sets[i].s), from=i=>sets[i].k, D={title:z.title||'Show',name:z.name||z.title||'Show',credit:z.drill&&z.drill.credit||'',sets:sets.map(({k,...s})=>s)};
  const isProp=n=>ans['who:'+n]?ans['who:'+n].v==='prop':!secOf(n)&&PROP.test(n), at=new Map((z.dots?z.dots.perf:[]).map(p=>[p.l||p.n,p.at])), T=[], ti=new Map();
  D.perf=z.cast.filter(p=>!isProp(p.n)&&at.has(p.l||p.n)).map(p=>{ let was=[0,0,-1]; const a=at.get(p.l||p.n), xy=[], t=[]; sets.forEach(s=>{ const q=a[s.l]; if(q){ if(!ti.has(q.t)){ ti.set(q.t,T.length); T.push(q.t); } was=[...q.xy,ti.get(q.t)]; } xy.push([was[0],was[1]]); t.push(was[2]); }); const j=jobs(p.sub); return {l:p.l||p.n,n:p.n,xy,t,...(j.length?{j}:{})}; }).sort((a,b)=>a.n.localeCompare(b.n)||a.l.localeCompare(b.l,undefined,{numeric:true})); D.tt=T;
  D.sec={}; D.perf.forEach(p=>D.sec[p.n]=secOf(p.n)||'other');
  D.answers=z.Q.filter(q=>ans[q.id]).map(q=>({q:q.q,v:said(q,ans[q.id])}));
  // C: every count of the drill, and the step of music it plays (or null)
  const C=[null], mm=[null], beats=[], score=[], rits=[], notes=[]; let bpm=120;
  const speed=scores.map((s,mv)=>{ let b=0; const o=s.M.map(m=>b=m.bpm||b); s.M.forEach((m,mi)=>{ const q=ans[`tempo:${mv}:${mi}`], n=q&&parseFloat(q.t); if(n>=20&&n<=300){ const e=z.Q.find(x=>x.id===`tempo:${mv}:${mi}`).e; for(let k=mi;k<e;k++) o[k]=n; } }); return o; });
  sets.forEach((s,i)=>{ if(!i) return; const o=A&&out[i], g=o?o.b-o.a:0, row=[]; for(let k=0;k<Math.min(g,s.c);k++) row.push({f:A.F[o.a+k]});
    const x=s.c-g; if(g&&x>0){ const q=z.Q.find(q=>q.id==='more:'+s.l), v=q&&q.ferm!==undefined?'hold':'quiet', ex=[]; let r=q&&q.first&&v!=='quiet'&&o.a>0?A.F[o.a-1]:null;
      for(let k=0;k<x;k++) ex.push({f:null,hold:v==='hold'}); if(r) row.unshift(...ex); else row.push(...ex); }
    while(row.length<s.c) row.push({f:null}); C.push(...row);
    if(!g){ mm.push(null); return; } const f=A.F[o.a], e=A.F[o.b-1], qs=[], tl=[]; for(let p=o.a;p<o.b;p++){ const F=A.F[p]; qs.push(F.m.q/F.n); if(!tl.length||tl[tl.length-1][0]!==F.m.ts) tl.push([F.m.ts,F.m.lab]); }
    mm.push({mv:f.mv,a:f.m.lab,b:e.m.lab,r:r4(qs.reduce((a,b)=>a+b)/qs.length),sc:1,bar:f.n,nb:g,ts:tl}); });
  // time of every count, from the score's tempos. A count with no music keeps the last tempo; with no score at all, the drill writer's taps
  const taps=z.drill&&z.drill.taps&&same&&z.drill.taps.length>=C.length-1?z.drill.taps.slice(0,C.length-1):null, all=z.drill&&z.drill.taps, med=(a,b)=>{ const d=[]; for(let k=Math.max(1,a);k<b&&k<all.length;k++) d.push(all[k]-all[k-1]); d.sort((p,q)=>p-q); return d[d.length>>1]; };
  const sp=i=>sets[i].mus?len:med(from(i)-z.sets.find(q=>q.l===sets[i].l).c+1,from(i))||len, st=[taps?taps[0]:.5]; let len=.5; const setOf=[]; sets.forEach((s,i)=>{ for(let k=0;k<s.c;k++) setOf.push(i); });
  for(let c=1;c<C.length;c++){ const f=C[c].f, i=setOf[c-1]; if(f){ const b=speed[f.mv][f.mi]; if(b) len=f.m.q/f.n*60/b; else if(all&&c>1) len=sp(i); } else if(!mm[i]&&all&&sets[i].c>2) len=sp(i); C[c].len=len; st.push(st[c-1]+len); }
  D.steady=st.slice(0,C.length-1).map(x=>+x.toFixed(4)); if(taps) D.sync=taps; else D.sync=D.steady;
  const qAt=scores.map(s=>{ let q=0; return s.M.map(m=>{ const a=q; q+=m.q; return a; }); }), seg=scores.map(()=>[]);   // seg: stretches of music → counts, for the notes
  let last='', tm=null; D.tmap=[]; const seen=new Set(), marks=scores.map(()=>[]);
  for(let c=1;c<C.length;c++){ const x=C[c], f=x.f, i=setOf[c-1], S=sets[i].l, b=+(60/x.len).toFixed(2);
    if(!tm||Math.abs(tm.bpm-b)>.5){ tm={a:c,b:c,bpm:b,raw:b,brk:false,from:S,to:S}; D.tmap.push(tm); } else { tm.b=c; tm.to=S; }
    if(!f) continue; beats.push([c,f.mv,f.m.lab,f.k+1,f.n,f.m.ts]); const w=f.m.q/f.n; seg[f.mv].push([qAt[f.mv][f.mi]+f.k*w,w,c]); if(f.k===0&&f.m.reh&&!marks[f.mv].includes(f.m.lab)) marks[f.mv].push(f.m.lab);
    const id=f.mv+'-'+f.mi; if(f.k||seen.has(id)) continue; seen.add(id); const m=f.m, base={mv:f.mv,m:m.lab,p:c,set:S}, add=(t,o)=>score.push({id:t+id,...base,...o});
    const tn=speed[f.mv][f.mi]; if(tn&&tn+'|'+f.mv!==last){ last=tn+'|'+f.mv; add('t',{kind:'tempo',says:[['tempo','♩ = '+Math.round(tn)]],ctl:{t:'tempo',bpm:Math.round(tn)}}); }
    const pv=f.mi?scores[f.mv].M[f.mi-1].ts:''; if(m.ts!==pv) add('m',{kind:'meter',says:[['ts',m.ts]],ctl:{t:'meter',ts:m.ts}});
    if(m.w.some(y=>/^(rit|rall|molto rit|poco rit)/i.test(y[0]))){ rits.push({sc:scores[f.mv].part,m:m.lab,set:S,a:c,n:f.n,def:15}); add('r',{kind:'rit',says:[['w','rit.']],ctl:{t:'rit',rit:c}}); }
    const note=[...new Set(m.w.map(y=>y[0]))].filter(y=>/\b(face|turn|visual|horns? (up|down)|move|step|front|back)/i.test(y))[0]; if(note) add('n',{kind:'note',says:[['w',note]],ctl:{t:'note',txt:note}}); }
  scores.forEach((s,mv)=>{ const by=new Map(); seg[mv].forEach(g=>{ const k=Math.floor(g[0]); for(let j=k;j<=Math.floor(g[0]+g[1]);j++){ if(!by.has(j)) by.set(j,[]); by.get(j).push(g); } }); const keep=new Set();
    s.notes.forEach(n=>{ const q0=qAt[mv][n.mi]+n.at; (by.get(Math.floor(q0+1e-6))||[]).forEach(g=>{ if(q0<g[0]-1e-6||q0>=g[0]+g[1]-1e-6) return; const a=r4(g[2]+(q0-g[0])/g[1]); let e=a+n.d/g[1]; const last=Math.min(C.length-1,Math.ceil(e-1e-6)-1); if(C[last+1]&&C[last+1].hold&&e>=last+1-1e-6){ let h=last+1; while(C[h]&&C[h].hold) h++; e=h; }
      const key=a+'|'+n.mid; if(keep.has(key)||n.d<=0) return; keep.add(key); notes.push([a,r4(Math.max(a+.05,e)),n.mid,n.g]); }); }); });
  Object.assign(D,{beats,mm,mv:scores.map((s,k)=>({score:s.part,reh:marks[k]})),notes:notes.sort((a,b)=>a[0]-b[0]),rits,score,built:Date.now()});
  if(!D.mv.length) D.mv=[{score:'',reh:[]}];
  // the drill's own part names; without them, the scores'
  D.sets.forEach((s,i)=>{ if(!s.p) s.p=mm[i]?scores[mm[i].mv].part:i?D.sets[i-1].p:mm[1]?scores[mm[1].mv].part:'Show'; }); D.sets[0].p=D.sets[1].p;
  // the props, with the same added sets; the choices as Show Setup shows them; and where people and props meet
  if(z.props){ const at=sets.map(s=>s.mus?-1:z.sets.findIndex(q=>q.l===s.l)), run=a=>{ let w=a[0]; return at.map(i=>w=i<0?w:a[i]); }, {miss,...pr}=z.props, kind=new Map(z.cast.map(p=>[p.l,p.n])); D.props={...pr,desks:Object.fromEntries(Object.entries(pr.desks).map(([k,a])=>[k,run(a)])),panels:run(pr.panels),box:run(pr.box),names:Object.fromEntries(Object.keys(pr.desks).map(k=>[k,(kind.get(k)||'prop').toLowerCase()+' '+k.replace(/^\D+/,'')]))}; }
  const ix=i=>i>=z.sets.length?null:z.sets[i].l; D.choices=z.B.map(b=>{ const a=ans[b.id]||{}, n=parseFloat(a.t), o=b.num?[['same','Stay at '+b.same,`“${b.word}” has no speed`],['t',n?String(n):'Another tempo',n?'You typed this':'Type it in']]:b.o.map(x=>x.slice(0,3)); return {id:b.id,t:b.t,m:b.m,at:b.at,l:ix(b.i)||z.sets[z.sets.length-1].l,o,v:b.num?n?'t':'same':picked(ans,b.id),...(b.num?{num:1}:{})}; });
  D.spots=meet(D); return D; }

/* ---------------- where people and props meet: whose path goes across a prop, and who is beside or on one that moves ----------------
   Paths are straight lines from set to set. The answer comes from the drill notes when they say, and is a best guess when they don't. Nobody is asked: it is a box in Show Setup, and changing it changes the show. */
function meet(D){ const X=D.props, out=[]; if(!X||!Object.keys(X.desks).length||!D.perf.length) return out; const [W,L]=X.deskSize, S=D.sets, K=Object.keys(X.desks), sec=new Map(D.perf.map(p=>[p.l,p]));
  const at=(k,i,f)=>{ const a=X.desks[k][i-1], b=X.desks[k][i], d=((b[2]-a[2])%180+270)%180-90; return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+d*f]; }, loc=(p,q)=>{ const t=q[2]*Math.PI/180, x=p[0]-q[0], y=p[1]-q[1]; return [x*Math.cos(t)+y*Math.sin(t),-x*Math.sin(t)+y*Math.cos(t)]; }, off=(p,q)=>{ const [u,v]=loc(p,q); return Math.hypot(Math.max(Math.abs(u)-L/2,0),Math.max(Math.abs(v)-W/2,0)); };
  const thing=[...new Set(Object.values(X.names||{}).map(n=>n.replace(/ \d*$/,'').replace(/[^a-z ]/g,'.')).concat('desk','table'))].join('|');
  const word=p=>{ const c=secOf(p.n), n=p.n.toLowerCase(), pre=(/^[A-Za-z]+/.exec(p.l)||['zz'])[0]; return new RegExp(({guard:'guard|flag|rifle|dancer',ww:'wind',brass:'wind|brass',perc:'perc|drum|battery'}[c]||'zzz')+'|'+(/sax/.test(n)?'sax':n.replace(/[^a-z ]/g,'.'))+'|\\b'+p.l+'\\b|(?:^|[\\s/])'+pre+'(?=\\s*[/-])','i'); };
  const say=(i,ls,re,free)=>{ const w=ls.map(l=>word(sec.get(l))), T=(S[i].i+'\n'+S[i].n).split('\n').map(x=>x.replace(/^[*\s]+/,'').trim()); return free&&T.find(x=>free.test(x))||T.find(x=>re.test(x)&&!/don.?t|\?/i.test(x)&&(free||!/^(yes )?some /i.test(x))&&w.some(r=>r.test(x))); };
  const R=(t,f='i')=>new RegExp(t.replace(/THING/g,`(?:the |each |art |their )*(?:${thing})s?`),f), AROUND=R('around THING'), OVER=R('\\b(get|got|climb|jump)\\w* (down|up|over|on|off)\\b.*(?:'+thing+')|\\b(on|over) THING'), MOVE=R('\\bmov\\w* THING|(?:'+thing+') movers|\\bpush\\w* THING|transport'), ANY=R('(?:'+thing+') movers\\s*-');
  for(let i=1;i<S.length;i++){ const cr={}, ride={}, push={}; let moved=0; if(S[i].mus) continue;
    for(const k of K){ const a=X.desks[k][i-1], b=X.desks[k][i], mv=far(a,b); if(mv>.5) moved++;
      for(const p of D.perf){ const x=p.xy[i-1], y=p.xy[i], on0=off(x,a)<.15, on1=off(y,b)<.15; if(on0&&on1&&mv>.5){ const on=(q,d)=>{ const [u,v]=loc(q,d); return Math.abs(u)<L/2-.1&&Math.abs(v)<W/2-.1; }; (on(x,a)&&on(y,b)?ride:push)[p.l]=k; continue; } if(on0||on1) continue; if(x[0]===y[0]&&x[1]===y[1]&&mv<=.5) continue;
        if(Math.min(x[0],y[0])-L>Math.max(a[0],b[0])||Math.max(x[0],y[0])+L<Math.min(a[0],b[0])||Math.min(x[1],y[1])-L>Math.max(a[1],b[1])||Math.max(x[1],y[1])+L<Math.min(a[1],b[1])) continue;
        let inside=false, most=0; for(let f=0;f<=40;f++){ const q=[x[0]+(y[0]-x[0])*f/40,x[1]+(y[1]-x[1])*f/40], d=at(k,i,f/40), [u,v]=loc(q,d); if(Math.abs(u)<L/2-.2&&Math.abs(v)<W/2-.2) inside=true; most=Math.max(most,off(q,d)); }
        if(inside&&!cr[p.l]) cr[p.l]=k; if(mv>.5&&most<1.9) push[p.l]=k; } }
    for(const l in ride) delete push[l]; for(const l in {...ride,...push}) delete cr[l]; const C=Object.keys(cr), N=Object.keys(push), M=Object.keys(ride), l=S[i].l, nm=D.props.names[K[0]].replace(/ \d*$/,'')+'s';
    if(C.length){ const a=say(i,C,AROUND), o=!a&&say(i,C,OVER); out.push({id:'x:'+l,k:'cross',l,t:`Crossing the ${nm}`,who:people(C,sec),d:cr,o:[['over','Climb over'],['around','Go around']],v:o?'over':'around',why:a||o||''}); }
    if(moved&&N.length+M.length){ const w=say(i,[...N,...M],MOVE,ANY)||'', mix=N.length&&M.length; out.push({id:'m:'+l,k:'move',l,t:`${moved} ${moved===1?nm.slice(0,-1)+' moves':nm+' move'}`,who:mix?`${people(M,sec)} on top, ${people(N,sec)} beside them`:people([...N,...M],sec)+(M.length?' on top':' beside '+(moved===1?'it':'them')),d:{...push,...ride},...(M.length?{r:M}:{}),o:mix?[['mix',`${M.length} ride, ${N.length} push`],['push','All push'],['walk','All walk along']]:[['push','Push'],['ride','Ride'],['walk','Walk along']],v:mix?'mix':M.length?'ride':'push',why:w}); } }
  return out; }
// "8 saxes, C8, C9 and G19", or "16 people, mostly brass"
function people(ls,sec){ const by={}; ls.forEach(l=>{ const n=sec.get(l).n, k=/sax/i.test(n)?'sax':n.toLowerCase(); (by[k]=by[k]||[]).push(l); }); const g=Object.entries(by).sort((a,b)=>b[1].length-a[1].length), nat=(a,b)=>a.localeCompare(b,undefined,{numeric:true}), many=(k,n)=>n+' '+(n===1?k:/x$/.test(k)?k+'es':k+'s');
  const few=g.flatMap(([k,a])=>a.length>2?[many(k,a.length)]:a.sort(nat)); if(few.length<5) return few.length>1?few.slice(0,-1).join(', ')+' and '+few[few.length-1]:few[0];
  const c={}; ls.forEach(l=>{ const k=secOf(sec.get(l).n); c[k]=(c[k]||0)+1; }); const [k,n]=Object.entries(c).sort((a,b)=>b[1]-a[1])[0]; return ls.length+' people'+(n>ls.length*.55?', mostly '+({guard:'guards',ww:'woodwinds',brass:'brass',perc:'percussion'}[k]||'others'):''); }

/* ---------------- changing a choice later: what was read is kept beside the show (zipped), so nothing is read from Google Drive again ---------------- */
const b64=b=>{ let s=''; for(let i=0;i<b.length;i+=32768) s+=String.fromCharCode.apply(null,b.subarray(i,i+32768)); return btoa(s); };
async function keepOf(z,sig){ const o={sig,drill:z.drill,dots:z.dots?{title:z.dots.title,sets:z.dots.sets}:null,scores:z.scores,props:z.props}; return b64(new Uint8Array(await new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())); }
// src: that text; D: the show as it was saved (its dots are used again); ans: every answer
async function rebuild(src,D,ans){ const b=Uint8Array.from(atob(src),c=>c.charCodeAt(0)), o=JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); if(o.dots) o.dots.perf=D.perf.map(p=>({l:p.l,n:p.n,at:Object.fromEntries(D.sets.map((s,i)=>s.mus||p.t[i]<0?null:[s.l,{xy:p.xy[i],t:D.tt[p.t[i]]}]).filter(Boolean))})); return {D:build(analyze(o),ans),sig:o.sig}; }
// "Lift G9 in part 1, A Brass Part 2" from the Pyware cast list: [[job, parts it's for (none = all of them)]]
const jobs=t=>String(t||'').split(/[,;](?!\s*\d+\s*(?:[,;]|$))/).map(x=>{ x=x.trim(); const m=/\s*\b(?:in |on |for )?parts?\s*(\d+(?:\s*(?:[-–,&+]|and)\s*\d+)*)/i.exec(x); if(!m) return [x]; let n=m[1].match(/\d+/g).map(Number); if(n.length===2&&/[-–]/.test(m[1])&&n[1]>n[0]) n=Array.from({length:n[1]-n[0]+1},(_,i)=>n[0]+i); return [(x.slice(0,m.index)+x.slice(m.index+m[0].length)).replace(/\s+/g,' ').trim(),n]; }).filter(x=>x[0]);
const said=(q,a)=>q.box?(o=>o[1]+(o[2]&&!/:/.test(o[1])?': '+o[2]:''))(q.o.find(o=>o[0]===picked({x:a},'x'))):a.t||(q.o.find(o=>o[0]===a.v)||['',a.v])[1];

/* ---------------- one instrument: range, busiest bars, rests, and where they move ---------------- */
function partInfo(z,mv,pi){ const s=z.scores[mv], N=s.notes.filter(n=>n.pi===pi), nm=m=>['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][m%12]+(Math.floor(m/12)-1); if(!N.length) return null;
  const lo=N.reduce((a,n)=>n.mid<a.mid?n:a), hi=N.reduce((a,n)=>n.mid>a.mid?n:a), cnt=s.M.map(()=>new Set()); N.forEach(n=>cnt[n.mi].add(n.at)); let b=0, sp=s.M.map((m,i)=>{ b=m.bpm||b||120; return cnt[i].size/(m.q*60/b); });
  const held=new Set(); let q=0; const st=s.M.map(m=>{ const a=q; q+=m.q; return a; }); N.forEach(n=>{ const a=st[n.mi]+n.at, e=a+n.d; s.M.forEach((m,i)=>{ if(a<st[i]+m.q-1e-6&&e>st[i]+1e-6) held.add(i); }); });
  const runs=[]; s.M.forEach((m,i)=>{ if(held.has(i)) return; const r=runs[runs.length-1]; if(r&&r[1]===i-1) r[1]=i; else runs.push([i,i]); });
  const busy=sp.map((v,i)=>[v,i]).filter(x=>x[0]>0).sort((a,c)=>c[0]-a[0]).slice(0,3);
  let move=null; const want=s.parts[pi].replace(/^(solo|bass) /i,'').replace(/s?\s*[\d–-]+$|\s+in\s.*$/i,'').toLowerCase(), key=/alto|sop/.test(want)?'sax':/horn|mello/.test(want)?'mello':/euph|bari(?!tone sax)/.test(want)?'baritone':want; if(z.dots&&z.A){ const P=z.dots.perf.filter(p=>{ const n=p.n.toLowerCase(); return n===key||n===want||n===want+'s'||(key==='mello'&&/horn|mello/.test(n)); });
    if(P.length) move={who:P[0].n,k:P.length,rows:z.sets.map((x,i)=>{ const o=z.A.out[i]; if(!i||!o||o.a===o.b||z.A.F[o.a].mv!==mv) return null; const a=P.filter(p=>p.at[x.l]&&p.at[z.sets[i-1].l]).map(p=>Math.hypot(p.at[x.l].xy[0]-p.at[z.sets[i-1].l].xy[0],p.at[x.l].xy[1]-p.at[z.sets[i-1].l].xy[1])/.625); return a.length?{l:x.l,c:x.c,m:mr(z.A.F[o.a].m.lab,z.A.F[o.b-1].m.lab),max:Math.max(...a)}:null; }).filter(r=>r&&r.max>=1).sort((a,c)=>c.max/c.c-a.max/a.c).slice(0,4)}; }
  return {lo:nm(lo.mid)+', m. '+s.M[lo.mi].lab,hi:nm(hi.mid)+', m. '+s.M[hi.mi].lab,busy:busy.map(([v,i])=>`m. ${s.M[i].lab} (${v.toFixed(1)} notes a second)`),rests:runs.filter(r=>r[1]>r[0]).sort((a,c)=>c[1]-c[0]-a[1]+a[0]).slice(0,4).map(r=>mr(s.M[r[0]].lab,s.M[r[1]].lab)),move}; }


/* ---------------- the screens: a dialog that opens over the app or the director setup ----------------
   open({files:{Drill:[],'Show Music':[]}, band, logo, mode:'show'|'tempo'|'part', end:{say,label,go(show)}}). Answers are kept as you go, for these exact files. */
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const get=k=>{ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } };
let MEM=null, BUSY=false;   // the last files read, so opening another tool doesn't read them again
const sigOf=fs=>fs.map(f=>f.id+'@'+(f.t||'')).join('|');
const ID='#fcShow'+':not('+Array.from({length:20},(_,i)=>'#q'+i).join('')+')';
const CSS=`${ID}{border:0;padding:0;margin:auto;width:min(640px,calc(100vw - 24px));max-width:none;height:min(860px,calc(100dvh - 24px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px)));max-height:none;background:#eef2f6;color:#1c2733;overflow:hidden;flex-direction:column;font-family:"FC Text",system-ui,sans-serif;clip-path:polygon(9px 0,calc(100% - 9px) 0,100% 9px,100% calc(100% - 9px),calc(100% - 9px) 100%,9px 100%,0 calc(100% - 9px),0 9px)}
${ID}[open]{display:flex}${ID}::backdrop{background:rgba(16,26,38,.55)}
${ID} .hd{display:flex;align-items:center;gap:12px;padding:12px 14px;background:var(--k-main,#253d56);color:#fff;flex:none}${ID} .hd img{width:40px;height:40px;object-fit:contain;flex:none}${ID} .hd div{flex:1;min-width:0}
${ID} h2{margin:0;color:#fff;font:italic 800 25px/1.05 "FC Head",system-ui,sans-serif;text-transform:uppercase;letter-spacing:0}${ID} .hd small{display:block;color:#c9d7e6;font-size:12px;letter-spacing:.06em;text-transform:uppercase;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${ID} .bd{flex:1;min-height:0;overflow:auto;padding:12px;-webkit-overflow-scrolling:touch}${ID} .ft{flex:none;display:grid;gap:9px;padding:10px 12px 14px}
${ID} .c{background:none;border:1px solid transparent;border-image:var(--k-box) 14 fill/14px;padding:14px 14px 16px;margin:0 0 10px;box-sizing:border-box}
${ID} .say{font-size:17px;line-height:1.4;font-weight:600;margin:0 0 8px;text-wrap:pretty}${ID} p{margin:0 0 6px;font-size:14px;line-height:1.45;color:#4d5c6b}${ID} p:last-child{margin-bottom:0}${ID} p.w{color:#8a4b00}
${ID} .r{display:flex;gap:14px;align-items:baseline;padding:9px 0;border-top:1px solid #cfdcec;font-size:15px}${ID} .r b{flex:none;max-width:55%;font-weight:600}${ID} .r span{flex:1;text-align:right;color:#4d5c6b;font-size:14px;overflow-wrap:anywhere}
${ID} button{appearance:none;box-sizing:border-box;width:100%;min-height:46px;margin:0;padding:6px 14px 9px;background:none;border:1px solid transparent!important;border-image:var(--k-ch) 14 fill/14px!important;color:var(--k-main,#253d56);font:italic 800 18px/1.15 "FC Head",system-ui,sans-serif;text-transform:uppercase;cursor:pointer;text-align:center;letter-spacing:0;box-shadow:none!important;border-radius:0!important}
${ID} button.go{border-image-source:var(--k-act)!important;color:#fff;min-height:54px;font-size:21px}${ID} button[disabled]{opacity:.45;cursor:default}${ID} button.o{text-align:left;margin-top:8px}${ID} button.o[aria-pressed=true]{border-image-source:var(--k-act)!important;color:#fff}${ID} button.ab{padding:12px 14px 15px;margin-top:10px}${ID} button.ab span{display:block;font:500 14px/1.4 "FC Text",system-ui,sans-serif;text-transform:none;margin-top:4px;color:#4d5c6b}${ID} button.ab[aria-pressed=true] span{color:#fff}${ID} .hd button{width:auto;min-height:40px;font-size:16px;flex:none}
${ID} button:focus-visible,${ID} input:focus-visible,${ID} select:focus-visible{outline:3px solid #6fa3dc;outline-offset:1px}
${ID} input{box-sizing:border-box;width:100%;height:46px;margin-top:10px;padding:0 12px;font:500 16px "FC Text",system-ui,sans-serif;color:#1c2733;background:none;border:1px solid transparent;border-image:var(--k-field) 14 fill/14px;border-radius:0}${ID} select{width:100%;height:46px;font:600 16px "FC Text",system-ui,sans-serif;margin:0 0 8px}`;
function open(o){ if(BUSY) return; if(!document.getElementById('fcShowCss')){ const s=document.createElement('style'); s.id='fcShowCss'; s.textContent=CSS; document.head.appendChild(s); }
  const old=document.getElementById('fcShow'); if(old) old.remove(); const d=document.createElement('dialog'); d.id='fcShow'; document.body.appendChild(d); let alive=true; const files=[...(o.files.Drill||[]),...(o.files['Show Music']||[])], sig=sigOf(files);
  let z=null, qi=0, ans=((get('fc_showans')||{}).sig===sig&&get('fc_showans').a)||{}; const keep=()=>{ try{ localStorage.setItem('fc_showans',JSON.stringify({sig,a:ans})); }catch(e){} };
  const close=()=>{ alive=false; d.close(); d.remove(); }; d.addEventListener('cancel',e=>{ e.preventDefault(); close(); }); d.addEventListener('keydown',e=>e.stopPropagation());
  const page=(h,sub,body,btns)=>{ if(!alive) return; d.innerHTML=`<div class="hd">${o.logo?`<img alt="" src="${esc(o.logo)}">`:''}<div><h2>${esc(h)}</h2><small>${esc(sub)}</small></div><button data-x>Close</button></div><div class="bd">${body}</div>${btns.length?`<div class="ft">${btns.map((b,i)=>`<button data-b="${i}" class="${i?'':'go'}" ${b[2]?'disabled':''}>${esc(b[0])}</button>`).join('')}</div>`:''}`;
    d.querySelector('[data-x]').onclick=close; btns.forEach((b,i)=>d.querySelector(`[data-b="${i}"]`).onclick=b[1]); d.querySelector('.bd').scrollTop=0; };
  const row=(a,b)=>`<div class="r"><b>${esc(a)}</b><span>${esc(b)}</span></div>`, TITLE={show:'Check my show',tempo:'Tempos and holds',part:'Part or section'}[o.mode||'show'];
  async function read(){ const st=files.map(()=>'Waiting'), show=()=>page(TITLE,'Reading the files','<div class="c" role="status"><div class="say">Reading your files. This can take a minute.</div>'+files.map((f,i)=>row(f.n,st[i])).join('')+'</div>',[]);
    const got={drill:null,dots:null,charts:null,scores:[]}, bad=[]; show();
    for(let i=0;i<files.length&&alive;i++){ st[i]='Reading…'; show(); await new Promise(r=>setTimeout(r,30)); try{ const r=await readFile(files[i]), k=files[i].n; if(!r||('dots' in r&&!r.dots)||('charts' in r&&!r.charts)) st[i]='Not needed'; else if(r.charts){ if(got.charts) bad.push(k+': there is more than one set of charts. Untick the old one.'); else got.charts=r.charts; st[i]=plural(Object.keys(r.charts.by).length,'page'); } else if(r.score){ got.scores.push(r.score); st[i]=plural(r.score.M.length,'measure'); } else if(r.dots){ if(got.dots) bad.push(k+': there is more than one set of coordinate sheets. Untick the old one.'); else got.dots=r.dots; st[i]=plural(r.dots.perf.length,'person').replace('persons','people'); } else { if(got.drill) bad.push(k+': there is more than one Pyware file. Untick the old one.'); else got.drill=r.drill; st[i]=plural(r.drill.sets.length,'set'); } }
      catch(e){ st[i]='Couldn’t read it'; bad.push(files[i].n+': '+(e&&e.message||'it could not be read')); } show(); }
    if(!alive) return; const x=analyze(got); x.bad=bad; MEM={sig,z:x}; z=x; }
  const people=()=>z.cast.filter(p=>secOf(p.n)).length, props=()=>Object.keys(z.kinds).filter(n=>PROP.test(n)&&!secOf(n)).map(n=>z.kinds[n]>1?z.kinds[n]+' '+n.toLowerCase()+'s':n).join(', ');
  const notes=()=>{ const w=[...(z.bad||[]),...z.warn]; if(!z.dots) w.push('No dots yet. Pyware keeps them scrambled inside its own file, so the field will be empty. Print the coordinate sheets to a PDF in Pyware and put it in the Drill folder.'); if(!z.props&&props()) w.push('The drill has props, but there are no charts to show where they are. Print the charts to a PDF in Pyware and put it in the Drill folder.'); if(z.props&&z.props.miss) w.push(`The charts have no page for ${plural(z.props.miss,'set')}. The props stay where they were there.`); if(!z.drill) w.push('No Pyware file, so there are no instructions, measures or props from the drill.'); if(!z.scores.length) w.push('No scores yet, so no music plays. Put the MusicXML files in Show Music.'); return w.length?`<div class="c">${w.map(t=>`<p class="w">${esc(t)}</p>`).join('')}</div>`:''; };
  const jobN=()=>z.cast.filter(p=>secOf(p.n)&&jobs(p.sub).length).length;
  function found(){ const n=z.Q.filter(q=>ans[q.id]).length; page('New show found',o.band||z.title,`<div class="c"><div class="say">I read the files. Here’s what’s in them.</div>${row('Show',z.name||z.title||'No name in the files')}${row('Sets',z.sets.length)}${row('People',people())}${row('Props',props()||'None in the drill')}${jobN()?row('Special jobs',plural(jobN(),'person').replace('persons','people')):''}${row('Show music',z.scores.length?z.scores.map(s=>s.part).join(', '):'None')}${row('Things to ask you',n?`${z.Q.length} (${n} answered)`:z.Q.length)}</div>${notes()}<div class="c"><p>No tokens were used. Nothing has been changed yet.</p></div>`,[[n&&n<z.Q.length?'Keep going':'Start setup',()=>{ qi=Math.max(0,z.Q.findIndex(q=>!ans[q.id])); z.Q.length?ask():done(); }],['Not now',close]]); }
  function ask(){ const q=z.Q[qi], a=ans[q.id]||{}, on=v=>q.box?!!ans[q.id]&&picked(ans,q.id)===v:a.v===v, type=q.type||q.num, ab=!!q.box;
    const nav=()=>[['Next',()=>{ const inp=d.querySelector('input'); if(q.num&&inp&&inp.value.trim()&&!(+inp.value>=20&&+inp.value<=300)){ FCLook.tell('Type a tempo from 20 to 300.'); return; } qi<z.Q.length-1?(qi++,ask()):done(); }],['Back',()=>{ qi?(qi--,ask()):found(); }]];
    page('Set up the show',`Question ${qi+1} of ${z.Q.length}`,`<div class="c"><div class="say">${esc(q.q)}</div>${q.o.map(([v,l,,more])=>`<button class="o${ab?' ab':''}" data-v="${v}" aria-pressed="${on(v)}">${esc(l)}${more?`<span>${esc(more)}</span>`:''}</button>`).join('')}${type?`<input ${q.num?'inputmode="decimal"':''} autocomplete="off" aria-label="${q.num?'Tempo':'Type your answer'}" placeholder="${q.num?'Or type a tempo, like 72':'Or type your answer'}" value="${esc(a.t)}">`:''}${ab||q.num?'<p style="margin-top:14px">You can change this later in Show Setup.</p>':''}</div>`,nav());
    const inp=d.querySelector('input'), put=x=>{ const e={...(ans[q.id]||{}),...x}; if(Array.isArray(e.v)&&!e.v.length) delete e.v; if(!e.v) delete e.v; if(!e.t) delete e.t; (q.ids||[q.id]).forEach(id=>{ if(e.v||e.t) ans[id]=e; else delete ans[id]; }); keep(); };
    d.querySelectorAll('.o').forEach(b=>b.onclick=()=>{ const v=b.dataset.v, h=ans[q.id]||{}; put({v:h.v===v?'':v,t:''}); if(inp) inp.value=''; const e=ans[q.id]||{}; d.querySelectorAll('.o').forEach(x=>x.setAttribute('aria-pressed',e.v===x.dataset.v)); });
    if(inp) inp.oninput=()=>{ put({t:inp.value.trim(),v:''}); d.querySelectorAll('.o').forEach(x=>x.setAttribute('aria-pressed',false)); }; }
  function done(){ let D; try{ D=build(z,ans); }catch(e){ console.error(e); page('Set up the show','',`<div class="c"><div class="say">The show couldn’t be built.</div><p class="w">${esc(e.message)}</p></div>`,[['Back',found]]); return; }
    const n=z.Q.filter(q=>ans[q.id]), left=z.Q.length-n.length, sp=D.spots, gs=sp.filter(x=>!x.why).length;
    page('Show is ready',o.band||z.title,`<div class="c"><div class="say">Here’s what I set up. Check it over.</div>${row('Parts',[...new Set(D.sets.map(s=>s.p))].length)}${row('Sets',D.sets.length)}${row('People on the field',D.perf.length)}${row('Music',D.notes.length?'Plays from the scores':'None')}${z.props?row('Props on the field',Object.keys(z.props.desks).length+z.props.panels[0].length?props()||'Yes':'None'):''}${sp.length?row('People and props',plural(sp.length,'spot')):''}${row('Your answers',n.length+' of '+z.Q.length)}</div>${left?`<div class="c"><p class="w">${left===1?'1 question has':left+' questions have'} no answer yet. The app went with the drill there.</p></div>`:''}${sp.length?`<div class="c"><p>I worked out who climbs over, goes around, pushes or rides the props. ${gs?`The drill notes don’t say in ${gs} of the ${sp.length} spots, so those are my best guess. `:''}Check them in Show Setup, under Props.</p></div>`:''}${n.length?`<div class="c"><div class="say">What you told me</div>${n.map(q=>`<p><b>${esc(q.q)}</b><br>${esc(said(q,ans[q.id]))}</p>`).join('')}</div>`:''}${o.end&&o.end.say?`<div class="c"><p>${esc(o.end.say)}</p></div>`:''}`,[...(o.end?[[o.end.label,async()=>{ try{ await o.end.go(D,await keepOf(z,sig)); }catch(e){ console.error(e); FCLook.tell(/quota/i.test(e.name+e.message)?'This device is out of space for the app, so the show wasn’t saved.':'The show wasn’t saved: '+e.message); } }]]:[]),['Change an answer',()=>{ qi=0; z.Q.length?ask():found(); }]]); }
  function tempos(){ const D=build(z,ans), nm=mv=>z.scores[mv].part; let h=''; z.scores.forEach((s,mv)=>{ const l=D.score.filter(x=>x.mv===mv&&/tempo|rit|meter/.test(x.kind)); h+=`<div class="c"><div class="say">${esc(nm(mv))}</div>${l.map(x=>row('m. '+x.m+' · set '+x.set,x.says[0][0]==='tempo'?x.says[0][1]:x.says[0][0]==='ts'?x.says[0][1]:'rit.')).join('')||'<p>No tempo marks.</p>'}</div>`; });
    const bad=z.Q.filter(q=>/^(more|less|skip|pre|tempo):/.test(q.id)); page(TITLE,o.band||z.title,`<div class="c"><div class="say">${bad.length?plural(bad.length,'place')+' to look at':'Every set has the same counts as its music.'}</div>${bad.map(q=>`<p>${esc(q.q)}</p>`).join('')}</div>${h}${notes()}`,[['Done',close]]); }
  function part(){ const opts=z.scores.map((s,mv)=>`<optgroup label="${esc(s.part)}">${s.parts.map((p,i)=>`<option value="${mv}:${i}">${esc(p)}</option>`).join('')}</optgroup>`).join(''); if(!opts) return page(TITLE,o.band||'',notes(),[['Done',close]]);
    page(TITLE,o.band||z.title,`<div class="c"><select class="field" aria-label="Part">${opts}</select><div class="pi"></div></div>${notes()}`,[['Done',close]]); const s=d.querySelector('select'), box=d.querySelector('.pi');
    s.onchange=()=>{ const [mv,pi]=s.value.split(':').map(Number), i=partInfo(z,mv,pi); box.innerHTML=!i?'<p>No pitched notes in this part.</p>':row('Lowest note',i.lo)+row('Highest note',i.hi)+row('Busiest measures',i.busy.join(', '))+row('Longest rests',i.rests.join(', ')||'None longer than a measure')+(i.move&&i.move.rows.length?`<p style="margin-top:12px"><b>Biggest moves while this part plays</b> (all ${i.move.k} ${esc(i.move.who)} on the field)</p>`+i.move.rows.map(r=>row(`Set ${r.l} · ${r.m}`,`up to ${Math.round(r.max)} steps in ${r.c} counts`)).join(''):''); }; s.onchange(); }
  d.showModal(); if(!files.length){ page(TITLE,o.band||'','<div class="c"><div class="say">No show files yet.</div><p>Put the drill in the Drill folder and the scores in Show Music, then check for new files.</p></div>',[['OK',close]]); return; }
  (async()=>{ try{ if(MEM&&MEM.sig===sig) z=MEM.z; else { BUSY=true; await read(); } if(!alive) return; ({show:found,tempo:tempos,part})[o.mode||'show'](); }catch(e){ console.error(e); page(TITLE,o.band||'',`<div class="c"><div class="say">I couldn’t read this show.</div><p class="w">${esc(e.message)}</p></div>`,[['OK',close]]); }finally{ BUSY=false; } })(); }
/* keep the built show for the app (pre: 'sb:' puts it in the Sandbox from outside it). src: what rebuild() needs.
   fc_showprev: just enough of the show that was there for Rehearsal.html to move the director's work over the next time it opens (showCarry there); 'app' = the one built into the app */
const lite=D=>JSON.stringify({title:D.title,files:1,sets:D.sets.map(s=>({l:s.l,s:s.s,c:s.c,...(s.mus?{mus:1}:{})})),beats:D.beats.map(b=>b.slice(0,4)),rits:D.rits.map(r=>r.a)});
function save(D,pre,src){ pre=pre||''; const L=localStorage, was=(()=>{ try{ return JSON.parse(L.getItem(pre+'fc_show')||'null'); }catch(e){ return null; } })(), old=['fc_show','fc_showsrc'].map(k=>[k,L.getItem(pre+k)]);
  try{ L.setItem(pre+'fc_show',JSON.stringify(D)); if(src) L.setItem(pre+'fc_showsrc',src); else if(src===null) L.removeItem(pre+'fc_showsrc'); }catch(e){ old.forEach(([k,v])=>{ L.removeItem(pre+k); if(v!==null) L.setItem(pre+k,v); }); throw e; }
  if(!L.getItem(pre+'fc_showprev')) L.setItem(pre+'fc_showprev',was&&was.beats?lite(was):'app'); L.removeItem(pre+'rm_testshow'); }
const open1=pre=>localStorage.setItem((pre||'')+'fc_showopen','1');   // the next open is the first one: Drill, first set, everything showing

window.FCShow={propsOf,open,save,open1,rebuild,keepOf,meet,picked,readFile,drillRead,dotsRead,scoreRead,analyze,build,partInfo,jobs,said,spot,plural};
})();
