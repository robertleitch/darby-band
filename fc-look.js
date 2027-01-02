/* Field Commander: the look (cut corners, raised edges, slanted headings). Colors and lettering only; no timing or behavior lives here.
   Used by the whole rehearsal app (Rehearsal.html: Met Only and the full app), its BUILD screens (fc-met.js) and the opening screen (admin/index.html).
   Use: FCLook.met() once in Met Only, FCLook.full() once in the full app (the same look plus the parts only it has) · FCLook.theme(main, second, panel) on every color theme change · FCLook.welcome() on the opening screen, FCLook.setup() on the setup and join pages behind it.
   Text symbols are swapped for drawn icons here too (DRAW).
   Fonts: Barlow Condensed 800 italic (fc-head) and Kanit (fc-text), both SIL Open Font License 1.1. */
(function(){
/* ---------------- shapes: one drawing (cut corners + thin line + optional raised edge) stretched over any box ---------------- */
const uri=s=>'url("data:image/svg+xml,'+encodeURIComponent(s)+'")';
// sides: which corners are cut, t(op) b(ottom) + l(eft) r(ight); the rest stay square, so two halves of a switch meet in one straight line
function shape(fill,line,edge,cut,w,dash,sides){ cut=cut||7; w=w||1.5; sides=sides||'tl tr br bl'; const h=w/2, r=60-h, c=k=>sides.includes(k)?cut:h;
  const p=b=>`${c('tl')},${h} ${60-c('tr')},${h} ${r},${c('tr')} ${r},${b-c('br')} ${60-c('br')},${b-h} ${c('bl')},${b-h} ${h},${b-c('bl')} ${h},${c('tl')}`;
  // the raised edge is the same outline moved down 3px, so its sides line up with the face
  return uri(`<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60">${edge?`<polygon points="${p(60)}" fill="${edge}" stroke="${edge}" stroke-width="${w}"/>`:''}${dash?`<polygon points="${p(edge?57:60)}" fill="${fill}" stroke="${fill}" stroke-width="${w}"/>`:''}<polygon points="${p(edge?57:60)}" fill="${fill}" stroke="${line}" stroke-width="${w}"${dash?` stroke-dasharray="${dash}"`:''}/></svg>`); }
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const mix=(a,b,t)=>{ const x=hex(a),y=hex(b); return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join(''); };
const lines=c=>uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 393 659" preserveAspectRatio="none" fill="none" stroke="${c}" stroke-width="1.2" opacity=".55">${[0,9,18,27,36].map(i=>`<path vector-effect="non-scaling-stroke" d="M-20 ${60+i}Q160 ${20+i} 420 ${i-90}M${230+i} 690Q${330+i} 480 ${440+i} 380"/>`).join('')}</svg>`); // the faint background lines
// chain and block tiles keep their own colors in every theme: [fill, line]
const TILE={st:['#ffffff',null],acc:['#e9f8ef','#2e9d6a'],dec:['#fbede6','#d47a3c'],stp:['#fbe9e7','#b3261e'],ci:['#fbe9e7','#b3261e'],loop:['#e3f4f4','#0f8a8a'],hold:['#eef0f2','#5d6773'],fol:['#f3eefc','#7b4fd6'],chain:['#e6edf5',null],up:['#e6effb','#3b6fb6'],mark:['#e8eef5',null],add:['#e3e6ea',null]};
const keep=[]; // the drawings, decoded ahead of time so a button never blinks the first time it lights up
function theme(main,sec,panel){ const W='#ffffff', soft=mix(main,W,.68), line=mix(sec,W,.5), pale=mix(sec,W,.72);
  const v={act:shape(main,main,soft),sec:shape(sec,sec,mix(sec,'#000000',.35)),ch:shape(W,main,soft),chs:shape(W,main,'',5),acts:shape(main,main,'',5),x:shape(W,line,'',5),
    panel:shape(panel,line,'',9),field:shape(panel,line,''),box:shape(W,line,pale,8),card:shape(W,main,soft,9),mark:shape('#e8eef5',line,'',6),off:shape(W,line,''),
    go:shape('#2e8b57','#1c5e39','#1c5e39'),stop:shape('#b3261e','#7c1f18','#7c1f18'),tap:shape('#0f8a8a','#0a5c5c','#0a5c5c'),armed:shape('#0b6b6d','#9be3e4','#0a4a4c',7,3),del:shape(W,'#b3261e','#e3b7b3'),warn:shape('#fffaf0','#a86a00','#ead3a6',8),
    loopon:shape('#2e8b57','#1c5e39','#1c5e39'),
    actl:shape(main,main,soft,7,1.5,'','tl bl'),actr:shape(main,main,soft,7,1.5,'','tr br'),actm:shape(main,main,soft,7,1.5,'','none'),sheet:shape(panel,line,'',9,1.5,'','tl tr'),slot:shape(panel,main,'',7,1.5,'5 4')};
  for(const k in TILE){ const [f,l]=TILE[k]; v['t-'+k]=shape(f,l||(k==='chain'||k==='mark'?main:line),soft,7,1.5,k==='fol'?'4 3':'');
    v['on-'+k]=shape(f,sec,mix(sec,'#000000',.35),7,3); v['cue-'+k]=shape(f,'#e8a317','#a8730a',7,3); v['rm-'+k]=shape(f,'#2e8b57','#1c5e39',7,3); }
  v.thumb=uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 28"><path d="M5 1h8l4 4v18l-4 4H5l-4-4V5z" fill="${W}" stroke="${main}" stroke-width="2"/></svg>`);
  v.bg=lines(mix(sec,W,.78));
  const st=document.documentElement.style; keep.length=0;
  for(const k in v){ st.setProperty('--k-'+k,v[k]); const im=new Image(); im.src=v[k].slice(5,-2); if(im.decode) im.decode().catch(()=>{}); keep.push(im); }
  st.setProperty('--k-main',main); st.setProperty('--k-second',sec); st.setProperty('--k-line',line); st.setProperty('--k-soft',soft); st.setProperty('--k-pale',pale); st.setProperty('--k-second-deep',mix(sec,'#000000',.35)); st.setProperty('--k-tint',panel); }

/* ---------------- style sheet helpers ---------------- */
const HEAD=`font-synthesis-style:none;font-family:"FC Head",Inter,-apple-system,system-ui,sans-serif!important;font-style:italic!important;font-weight:800!important;text-transform:uppercase!important;`;
const TEXT=`font-family:"FC Text",Inter,-apple-system,system-ui,sans-serif!important;`;
const box=k=>`background:none!important;border:1px solid transparent!important;border-radius:0!important;box-shadow:none!important;outline:0!important;border-image:var(--k-${k}) 14 fill / 14px!important;`;
const CUT=n=>`polygon(${n}px 0,calc(100% - ${n}px) 0,100% ${n}px,100% calc(100% - ${n}px),calc(100% - ${n}px) 100%,${n}px 100%,0 calc(100% - ${n}px),0 ${n}px)`;
const STRIPE=(a,b)=>`content:""!important;display:block!important;position:fixed!important;left:0;right:0;bottom:0;height:5px;z-index:99999;pointer-events:none;background:repeating-linear-gradient(115deg,${a} 0 14px,${b} 14px 42px)!important`;
// the older styles use very strong selectors, so every selector here is made stronger than all of them
const STRONG=':not('+Array.from({length:16},(_,i)=>'#k'+i).join('')+')';
const strong=css=>css.replace(/\/\*[^]*?\*\//g,'').replace(/(^|\})\s*([^{}]+)\{/g,(m,a,s)=>a+'\n'+s.split(',').map(x=>{ x=x.trim(); const i=x.indexOf('::'); return i<0?x+STRONG:x.slice(0,i)+STRONG+x.slice(i); }).join(',')+'{');
const FONTS=`@font-face{font-family:"FC Head";src:url(/fc-head.woff2) format("woff2");font-weight:800;font-style:italic;font-display:swap}`+
  [['400','400'],['500','500'],['600','600 900']].map(([f,w])=>`@font-face{font-family:"FC Text";src:url(/fc-text-${f}.woff2) format("woff2");font-weight:${w};font-display:swap}`).join('');
function add(id,css){ if(document.getElementById(id)) return; const s=document.createElement('style'); s.id=id; s.textContent=FONTS+strong(css); document.head.appendChild(s); }

/* ---------------- drawn icons. RULE (Robert, Dec 28, 2026): no text icons. Every icon is a drawing, never a text symbol or an emoji.
   A symbol such as ⚙ or ▶ is not in the app's own fonts, so each computer drew it in its own way (small and slanted on a Mac).
   Here any such symbol is swapped for a drawing before the screen is painted. The symbol itself stays behind in a hidden tag, because the app reads its own button text back.
   New icon: add its drawing to DRAW. ---------------- */
const F=d=>`<path style="fill:currentColor!important;stroke:none!important" fill-rule="evenodd" d="${d}"/>`;
const L=(d,w)=>`<path style="fill:none!important;stroke:currentColor!important;stroke-width:${w||2.2}!important;stroke-linecap:round;stroke-linejoin:round" d="${d}"/>`;
const ring=(r,f)=>{ const d=`M${12-r} 12a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`; return f?F(d):L(d); };
// a gear with 8 square teeth and a hole
const COG=(()=>{ const p=(r,a)=>`${(12+r*Math.sin(a)).toFixed(2)} ${(12-r*Math.cos(a)).toFixed(2)}`, s=Math.PI/4; let d='';
  for(let i=0;i<8;i++){ const a=i*s; d+=(i?'L':'M')+p(7.7,a-.25)+'L'+p(10.6,a-.17)+'L'+p(10.6,a+.17)+'L'+p(7.7,a+.25); }
  return d+'zM12 7.9a4.1 4.1 0 1 0 0 8.2a4.1 4.1 0 1 0 0-8.2z'; })();
const NOTE='M9 17.5a3 2.4 0 1 1-6 0a3 2.4 0 1 1 6 0z', ARR='M4 12h15M13 6l6 6-6 6', PAGE='M6 3h8l4.5 4.5V21H6zM14 3v4.5h4.5', FOLD='M3 19.5v-14h6l2 2.8h10v11.2z', turn=(deg,x)=>`<g transform="rotate(${deg} 12 12)">${x}</g>`;
const PEN=L('M3.5 20.5l1.1-4.4L16.3 4.4a2.1 2.1 0 0 1 3 0l.3.3a2.1 2.1 0 0 1 0 3L7.9 19.4zM14.3 6.4l3.3 3.3'), PAUSE=F('M5.5 4h4.5v16H5.5zM14 4h4.5v16H14z'), REL=L('M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.8 3v5h-5');
const EIGHTH=F('M12.5 17.8a3.6 2.9 0 1 1-7.2 0a3.6 2.9 0 1 1 7.2 0z')+L('M11.8 17.5V3.8c.6 3.3 5.4 3.6 5.2 8.2',1.8), BEAM=F(NOTE+'M21 15.5a3 2.4 0 1 1-6 0a3 2.4 0 1 1 6 0z')+L('M8.3 17.3V5.5l12-2v11.8',1.8);
const DRAW={
 '▶':F('M6 4l14 8-14 8z'),'▸':F('M8 5l9 7-9 7z'),'◀':F('M18 4L4 12l14 8z'),'▲':F('M12 5l8 14H4z'),'▼':F('M12 19L4 5h16z'),
 '⌄':L('M5 9l7 7 7-7',2.8),'▾':L('M5 9l7 7 7-7',2.8),'⌃':L('M5 15.5l7-7 7 7',2.8),'‹':L('M15 5l-7 7 7 7',2.8),'›':L('M9 5l7 7-7 7',2.8),
 '■':F('M4.5 4.5h15v15h-15z'),'❚❚':PAUSE,'⏸':PAUSE,'‖':PAUSE,'⏮':F('M4 4.5h3.2v15H4zM20 4.5v15L8.5 12z'),'⏏':F('M12 4l8.5 10h-17zM3.5 17h17v3h-17z'),
 '⟲':L('M4 11a7 7 0 0 1 12-5l2 2M18 3v5h-5M20 13a7 7 0 0 1-12 5l-2-2M6 21v-5h5'),'↻':REL,'⟳':REL,'⛶':L('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'),'⤡':L('M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5'),
 '⚙':F(COG),'✕':L('M5.5 5.5l13 13M18.5 5.5l-13 13',2.8),'✗':L('M5.5 5.5l13 13M18.5 5.5l-13 13',2.8),'×':L('M5.5 5.5l13 13M18.5 5.5l-13 13',2.8),'✓':L('M4.5 12.5l5 5.5L19.5 6.5',2.8),
 '✎':PEN,'⧉':L('M8.5 8.5h12v12h-12zM15.5 8.5v-5h-12v12h5'),'🗑':L('M4 6.5h16M9 6.5v-3h6v3M6 6.5l1 14h10l1-14M10 10.5v6M14 10.5v6'),'💾':L('M4 4h12.5L20 7.5V20H4zM8 4v5h7V4M7.5 20v-7h9v7'),
 '🎤':L('M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v3'),'🎚':L('M5 3v18M12 3v18M19 3v18',2)+F('M2.5 13h5v3.6h-5zM9.5 6h5v3.6h-5zM16.5 10h5v3.6h-5z'),
 '♩':F('M14.8 17.8a4 3.1 0 1 1-8 0a4 3.1 0 1 1 8 0z')+L('M14 17.3V3.5',1.8),'♪':EIGHTH,'♬':BEAM+L('M8.3 9.5l12-2',1.8),'🎵':BEAM,'🎼':BEAM,
 '🗣':F('M12.5 7.5a4 4 0 1 1-8 0a4 4 0 1 1 8 0zM2 20.5c0-5 2.5-7 6.5-7s6.5 2 6.5 7z')+L('M16 5.5a4 4 0 0 1 0 5M19 3.2a8 8 0 0 1 0 9.6',2),'🎯':ring(9)+ring(5)+ring(1.6,1),'◎':ring(8.5)+ring(3.6,1),'●':ring(7,1),'○':ring(6.5),
 '⚠':L('M12 3.8L21.5 20h-19zM12 10v4.5')+F('M10.7 17a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0z'),'⚑':F('M7.5 4h12l-3 4.2 3 4.3h-12z')+L('M6 3.5v17.5'),'▦':L('M4 4h16v16H4zM9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16',1.8),
 '∞':L('M12 12c-2-3-3.6-4.4-5.6-4.4a4.4 4.4 0 0 0 0 8.8c2 0 3.6-1.4 5.6-4.4s3.6-4.4 5.6-4.4a4.4 4.4 0 0 1 0 8.8c-2 0-3.6-1.4-5.6-4.4z',2.4),
 '→':L(ARR),'←':turn(180,L(ARR)),'↑':turn(-90,L(ARR)),'↓':turn(90,L(ARR)),'↗':L('M6 18L18 6M9 6h9v9'),'↘':L('M6 6l12 12M9 18h9V9'),'↳':L('M5 4v10h14M14 9l5 5-5 5'),
 '✦':F('M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z'),'🔒':L('M5 11h14v9.5H5zM8 11V7.5a4 4 0 0 1 8 0V11'),'✉':L('M3 5.5h18v13H3zM3.5 6l8.5 7 8.5-7'),'🔑':L('M12 8.5a4.5 4.5 0 1 1-9 0a4.5 4.5 0 1 1 9 0zM11 11.5l9 9M16 16.5l2.5-2.5'),
 '💻':L('M5 5h14v10.5H5zM2 19.5h20',1.8),'📁':L(FOLD),'📂':L(FOLD+'M3 11h18'),'📐':L('M2 6h20v12H2zM7 6v12M12 6v12M17 6v12',1.8),'🎬':L('M2.5 6h12.5v12H2.5zM15 10.5l6.5-3.5v10l-6.5-3.5z'),'📄':L(PAGE),'📝':L(PAGE+'M9 12h6.5M9 16h6.5'),
 '⬆':L('M12 15.5V4M7 8.5L12 3.5l5 5M4 15v5.5h16V15',1.8),'🔍':L('M16 10a6 6 0 1 1-12 0a6 6 0 1 1 12 0zM14.5 14.5L20.5 20.5'),'⏱':L('M20 13.5a8 8 0 1 1-16 0a8 8 0 1 1 16 0zM12 13.5V9M12 5.5V2.5M9.5 2.5h5'),
 '🎺':L('M2.5 9.5H16c2.5 0 4-1.5 5.5-3.5v11c-1.5-2-3-3.5-5.5-3.5H8a3 3 0 0 0 0 5h6a3 3 0 0 0 3-3M8 9.5V6M11 9.5V6M14 9.5V6',1.8),'𝄐':L('M3 16.5a9 9 0 0 1 18 0',2.4)+F('M10 15.5a2 2 0 1 0 4 0a2 2 0 1 0-4 0z'),'⌫':L('M8.5 5.5H21v13H8.5L3 12zM12 9.5l5 5M17 9.5l-5 5'),
 '+':L('M12 5v14M5 12h14',2.8),'−':L('M5 12h14',2.8)};
DRAW['＋']=DRAW['+'];
const SYM=new RegExp('(❚❚|['+Object.keys(DRAW).filter(k=>k!=='❚❚'&&!'+−×‹›'.includes(k)).join('')+'])\\uFE0F?','gu');
const EDGE=/^(\s*)([‹›×+−])(?=\s*$|\s+[^\d\s])|([‹›])(?=\s*$)/gu;   // these five are in the app's fonts too: an icon only when alone in a button or leading its label, never in "+10" or "‹2›"
const SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,OPTION:1,TITLE:1,'FC-T':1,text:1};
const ico=(c,raw)=>`<fc-i aria-hidden="true"><svg viewBox="0 0 24 24">${DRAW[c]}</svg><fc-t>${raw}</fc-t></fc-i>`, esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;');
function draw(n){ const t=n.data; if(!t||!/[^\x20-\x7e]|[+]/.test(t)) return; const p=n.parentNode; if(!p||SKIP[p.nodeName]) return;
  let edge=false; if(/[‹›×+−]/.test(t)){ const b=p.closest&&p.closest('button,.fx-t.plus,.c2sq.add,label.filebtn,#edge,.go,.gdgo'); edge=!!b&&(!/^\s*[+−]\s*$/.test(t)||!/\d/.test(b.textContent)); }
  // one pass over the text: keep the words, swap the symbols
  let h='',i=0,m; const hits=[]; SYM.lastIndex=0; while((m=SYM.exec(t))) hits.push([m.index,m[0],m[1]]);
  if(edge){ EDGE.lastIndex=0; while((m=EDGE.exec(t))){ const c=m[2]||m[3]; hits.push([m.index+(m[1]?m[1].length:0),c,c]); if(!m[0]) EDGE.lastIndex++; } hits.sort((a,b)=>a[0]-b[0]); }
  if(!hits.length) return;
  for(const [at,raw,c] of hits){ if(at<i) continue; h+=esc(t.slice(i,at))+ico(c,raw); i=at+raw.length; } h+=esc(t.slice(i));
  const x=document.createElement('fc-x'); x.innerHTML=h; p.replaceChild(x,n); }
function drawIn(r){ if(r.nodeType===3) return draw(r); if(r.nodeType!==1||SKIP[r.nodeName]) return; const w=document.createTreeWalker(r,4), a=[]; while(w.nextNode()) if(w.currentNode.data.length) a.push(w.currentNode); a.forEach(draw); }
const ICONCSS=`
fc-x:not(#z1#z2#z3#z4),fc-i:not(#z1#z2#z3#z4){font-family:inherit!important;font-size:inherit!important;font-style:inherit!important;font-weight:inherit!important;letter-spacing:inherit!important;text-transform:inherit!important;color:inherit!important;opacity:1!important;background:none!important;border:0!important;padding:0!important;margin:0!important;position:static!important}
fc-x{display:inline!important;line-height:inherit!important}
fc-t{display:none!important}
fc-i{display:inline-block!important;width:1em!important;height:1em!important;line-height:0!important;vertical-align:-.13em!important;flex:none!important;font-style:normal!important;transform:none!important}
fc-i>svg{display:block!important;width:100%!important;height:100%!important;margin:0!important;padding:0!important;position:static!important;transform:none!important;overflow:visible!important;max-width:none!important;max-height:none!important}
`;
function icons(){ if(window.fcIconsOn) return; window.fcIconsOn=true; add('fcIcons',ICONCSS);
  // runs right after each change and before the next paint, so a text symbol is never seen
  new MutationObserver(l=>{ for(const m of l){ if(m.type==='characterData') draw(m.target); else m.addedNodes.forEach(n=>{ if(n.nodeName!=='FC-X') drawIn(n); }); } }).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
  if(document.body) drawIn(document.body); }

/* ---------------- questions, lists and sliders. The browser's own prompt/confirm/alert boxes, dropdown lists, color picker and sliders look
   different on every computer, so the app draws its own (v90). One popup, the standard card: dimmed screen, tap outside closes it.
   FCLook.ask(label,value,{num,del}) gives the typed text, or null (closed); with del, '' means Delete was pressed.
   FCLook.yes(text,button) gives true or false. FCLook.tell(text) just says it. ---------------- */
function popup(html,done){ const old=document.getElementById('fcPop'); if(old) old.fcEnd(null);
  const o=document.createElement('div'), from=document.activeElement, tops=[...document.querySelectorAll('dialog[open]')]; o.id='fcPop'; o.innerHTML=`<div class="cd" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
  let over=false, down=false; const end=o.fcEnd=v=>{ if(over) return; over=true; o.remove(); try{ if(from&&from.isConnected) from.focus({preventScroll:true}); }catch(e){} done(v); };
  o.addEventListener('pointerdown',e=>{ down=e.target===o; }); o.addEventListener('click',e=>{ e.stopPropagation(); if(e.target===o&&down) end(null); });
  o.addEventListener('keydown',e=>{ e.stopPropagation(); if(e.key==='Escape'){ e.preventDefault(); end(null); } });   // keys stay in the popup: Space must not start the metronome
  (tops.pop()||document.body).appendChild(o); o.firstElementChild.focus({preventScroll:true}); return o; }
const ask=(label,value,x)=>new Promise(ok=>{ x=x||{}; const o=popup(`<div class="lb">${esc(String(label))}</div><input ${x.num?'inputmode="decimal"':''} autocomplete="off" aria-label="${esc(String(label)).replace(/"/g,'&quot;')}"><button class="go">OK</button>${x.del?`<button class="del">${ico('🗑','')} ${x.del}</button>`:''}`,ok), i=o.querySelector('input');
  i.value=value==null?'':value; i.focus(); i.select(); const go=()=>{ if(x.del&&!i.value.trim()) return i.focus(); o.fcEnd(i.value); };
  o.querySelector('.go').onclick=go; i.onkeydown=e=>{ if(e.key==='Enter'){ e.preventDefault(); go(); } }; if(x.del) o.querySelector('.del').onclick=()=>o.fcEnd(''); });
const yes=(text,button)=>new Promise(ok=>{ const o=popup(`<p>${esc(text)}</p><button class="yes">${button||'Yes, delete'}</button>`,v=>ok(!!v)); o.querySelector('.yes').onclick=()=>o.fcEnd(true); });
const tell=text=>new Promise(ok=>{ const o=popup(`<p>${esc(text)}</p><button class="go">OK</button>`,ok); o.querySelector('.go').onclick=()=>o.fcEnd(null); });
const fire=(e,...n)=>n.forEach(t=>e.dispatchEvent(new Event(t,{bubbles:true})));
// a dropdown's list, as buttons. A long one (the states) is marked data-plain and keeps the browser's own list
function pick(s){ if(s.disabled) return; let h=''; [...s.children].forEach(c=>{ const one=x=>{ const on=x.index===s.selectedIndex; return x.hidden?'':`<button data-i="${x.index}" class="${on?'on':''}" ${x.disabled?'disabled':''}>${on?ico('✓','')+' ':''}${esc(x.textContent)||'–'}</button>`; };
    h+=c.nodeName==='OPTGROUP'?`<div class="lb">${esc(c.label)}</div>`+[...c.children].map(one).join(''):one(c); });
  const o=popup(`<div class="ls">${h}</div>`,()=>{}); o.querySelectorAll('.ls button').forEach(b=>b.onclick=()=>{ const i=+b.dataset.i, ch=i!==s.selectedIndex; o.fcEnd(null); if(ch){ s.selectedIndex=i; fire(s,'input','change'); } });
  const on=o.querySelector('.on'); if(on){ on.scrollIntoView({block:'center'}); on.focus({preventScroll:true}); } }
// a color field: red, green and blue sliders, the same as on the sign-up pages
function color(f){ const v=hex(f.value), o=popup(`<div class="sw"></div>${['R','G','B'].map((n,i)=>`<label>${n}<input type="range" min="0" max="255" value="${v[i]}" style="--c:${['#dd0000','#00aa00','#0000dd'][i]}" aria-label="${['Red','Green','Blue'][i]}"></label>`).join('')}<button class="go">OK</button>`,()=>{});
  const r=[...o.querySelectorAll('input')], w=o.querySelector('.sw'), show=()=>{ w.style.setProperty('background',f.value,'important'); }; show();
  r.forEach(i=>i.oninput=()=>{ f.value='#'+r.map(x=>(+x.value).toString(16).padStart(2,'0')).join(''); show(); fire(f,'input'); }); o.querySelector('.go').onclick=()=>{ o.fcEnd(null); fire(f,'change'); }; }
const THUMB=`-webkit-appearance:none!important;appearance:none!important;box-sizing:border-box!important;width:18px!important;height:28px!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:var(--k-thumb) center/18px 28px no-repeat!important;border-image:linear-gradient(90deg,var(--c,var(--k-second)) 50%,var(--k-pale) 0) 0 1/10px 100vw/0 calc(100vw + 3px)!important;`;
const POPCSS=`
#fcPop{position:fixed!important;inset:0!important;z-index:99990!important;display:flex!important;align-items:center!important;justify-content:center!important;padding:20px!important;margin:0!important;background:rgba(28,39,51,.45)!important}
#fcPop .cd{${box('card')}${TEXT}box-sizing:border-box!important;width:100%!important;max-width:360px!important;max-height:100%!important;padding:18px 20px 21px!important;margin:0!important;display:flex!important;flex-direction:column!important;gap:10px!important;color:#1c2733!important;text-align:center!important;filter:drop-shadow(0 10px 14px rgba(15,32,56,.35))}
#fcPop p{${TEXT}margin:2px 0 6px!important;font-size:17px!important;line-height:1.35!important;font-weight:600!important;color:#1c2733!important}
#fcPop .lb{${HEAD}font-size:18px!important;line-height:1.15!important;letter-spacing:.3px!important;color:var(--k-main)!important;text-align:left!important}
#fcPop .cd>input{${box('field')}${TEXT}box-sizing:border-box!important;width:100%!important;height:54px!important;padding:0 14px 3px!important;margin:0!important;font-size:22px!important;font-weight:600!important;color:#1c2733!important;text-align:left!important}
#fcPop button{${box('ch')}${HEAD}box-sizing:border-box!important;flex:none!important;width:100%!important;height:56px!important;min-height:0!important;margin:0!important;padding:0 12px 4px!important;font-size:25px!important;line-height:1!important;letter-spacing:.6px!important;color:var(--k-main)!important;cursor:pointer}
#fcPop button.go.go.go.go.go{${box('act')}color:#fff!important}
#fcPop button.yes.yes.yes.yes.yes{${box('stop')}color:#fff!important}
#fcPop button.del.del.del.del.del{${box('del')}color:#b3261e!important}
#fcPop .ls{display:flex!important;flex-direction:column!important;gap:6px!important;overflow-y:auto!important;min-height:0!important;margin:0 -8px!important;padding:0 8px!important}
#fcPop .ls .lb{padding:8px 0 0!important}
#fcPop .ls button{height:auto!important;min-height:46px!important;padding:8px 12px 11px!important;font-size:19px!important;letter-spacing:.3px!important;overflow-wrap:anywhere!important}
#fcPop .ls button.on.on.on.on.on{${box('act')}color:#fff!important}
#fcPop .ls button:disabled{opacity:.45!important}
/* a grid to tap: .lb.big title, .sub line, .gr with --n across; a small line can go under each name (the student's drill spot, v115) */
#fcPop .lb.big{font-size:30px!important;line-height:1!important}
#fcPop .nfs{max-height:min(56vh,420px)!important;overflow-y:auto!important;text-align:left!important;margin:2px 0 12px!important}
#fcPop p.nf{margin:0!important;padding:5px 0!important;text-align:left!important;font-size:17px!important;font-weight:500!important;border:0!important}
#fcPop p.nh{${HEAD}font-size:16px!important;color:#b3261e!important;padding-top:10px!important}
/* choices with a line under each (.mo), two buttons side by side (.two) */
#fcPop p.wq{margin:0 0 4px!important;text-align:left!important}
#fcPop .mo{display:flex!important;flex-direction:column!important;gap:8px!important;overflow-y:auto!important;min-height:0!important}
#fcPop .mo>button{height:auto!important;min-height:58px!important;padding:8px 14px 11px!important;display:block!important;text-align:left!important}
#fcPop .mo>button span{display:block!important;font-size:22px!important;line-height:1.1!important}
#fcPop .mo>button small{${TEXT}display:block!important;font-size:14px!important;line-height:1.3!important;font-weight:500!important;font-style:normal!important;letter-spacing:0!important;text-transform:none!important;opacity:.85!important}
#fcPop.low .cd{max-width:520px!important;padding-top:12px!important;padding-bottom:14px!important}
#fcPop.low .mo>button{display:flex!important;align-items:baseline!important;gap:12px!important;min-height:46px!important;padding:9px 14px 11px!important}
#fcPop.low .mo>button span{flex:none!important;font-size:19px!important}
#fcPop .mo>button.on.on.on.on.on{${box('act')}color:#fff!important}
#fcPop .two{display:grid!important;grid-template-columns:1fr 1fr!important;gap:8px!important;margin-top:8px!important;flex:none!important}
#fcPop p.sub{margin:-4px 0 4px!important;font-size:15px!important;font-weight:500!important;color:#5d6773!important;text-align:left!important}
#fcPop .gr{display:grid!important;grid-template-columns:repeat(var(--n),minmax(0,1fr))!important;gap:8px!important;overflow-y:auto!important;min-height:0!important}
#fcPop#fcPop .gr.gr.gr button{height:52px!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:3px!important;padding:0 2px 4px!important;font-size:20px!important;letter-spacing:0!important;white-space:nowrap!important}
#fcPop .gr small{${TEXT}font-size:12px!important;line-height:1!important;font-weight:500!important;font-style:normal!important;letter-spacing:0!important;color:#5d6773!important}
#fcPop .sw{height:64px!important;clip-path:${CUT(8)}}
#fcPop label{${HEAD}display:flex!important;align-items:center!important;gap:12px!important;font-size:20px!important;color:var(--k-main)!important}
#fcPop label input{flex:1!important;min-width:0!important}
select:not([data-plain]),input[type=color]{pointer-events:none!important}
input[type=number]{-webkit-appearance:none!important;appearance:textfield!important}
input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none!important;margin:0!important}
input[type=range]{-webkit-appearance:none!important;appearance:none!important;background:none!important;border:0!important;box-shadow:none!important;height:28px!important;padding:0!important;overflow:hidden!important;cursor:pointer}
input[type=range]::-webkit-slider-runnable-track{-webkit-appearance:none!important;background:none!important;height:28px!important}
input[type=range]::-webkit-slider-thumb{${THUMB}}
input[type=range]::-moz-range-track{background:none!important}
input[type=range]::-moz-range-thumb{${THUMB}}
`;
function controls(){ if(window.fcCtlOn) return; window.fcCtlOn=true; add('fcCtl',POPCSS);
  // dropdowns and color fields let the tap through to what is behind them, so the browser never opens its own list; the app's opens here instead
  document.addEventListener('click',e=>{ if(!e.isTrusted||!e.target.querySelectorAll) return; const hit=[...e.target.querySelectorAll('select:not([data-plain]),input[type=color]')].find(s=>{ const r=s.getBoundingClientRect(); return r.width&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom; });
    if(hit){ e.preventDefault(); e.stopPropagation(); hit.nodeName==='SELECT'?pick(hit):color(hit); } },true);
  document.addEventListener('keydown',e=>{ const t=e.target; if(!/^(Enter| |ArrowDown|ArrowUp)$/.test(e.key)||!t.matches||!t.matches('select:not([data-plain]),input[type=color]')) return; e.preventDefault(); e.stopPropagation(); t.nodeName==='SELECT'?pick(t):color(t); },true); }

const PC='body:not(.lay-phoneP):not(.lay-phoneL)';
const MET=`
/* page */
body,#moBuild{background:var(--k-bg) 0 0/100% 100% no-repeat,linear-gradient(#f4f5f2,#e9eef3)!important}
body::after{${STRIPE('var(--k-main)','var(--k-second)')}}
.fxm{--main:var(--k-main);--text:#1c2733;--muted:#5d6773}
#fieldWrap,#fieldWrap *,.fxm,.fxm *,#moSet,#moSet *,#moSheet,#moSheet *,#rmPop,#rmPop *{${TEXT}}
#fieldWrap button,#fieldWrap button span,.fxm button,.fxm button span,.fxm .fx-ttl,#fieldWrap #dVal,#fieldWrap #c2Beats>i,.fx-cc b,.fx-t span,.fx-t b,.fx-mk,.fx-gl,#fieldWrap #metTitle,#fieldWrap #moTtl,#fieldWrap .nm,#fieldWrap #ulTc i,#fieldWrap #ulTc b,#fieldWrap .c2sq b,#fieldWrap .c2div span{${HEAD}}

/* top bar, shared by RUN and BUILD */
#topBar button,.fx-top button,.fx-tabs button,.fx-sortb,.fbpmrow button,#nudgeBar button,.tswrap button,#lpB,#ulX{${box('ch')}color:var(--k-main)!important;padding-bottom:6px!important}
#ulX{padding-bottom:3px!important}#lpB{padding-bottom:3px!important}
#topBar button,.fx-top button,.fx-sortb,.fx-tabs button{padding-bottom:4px!important}
#fcMode>button:first-child svg,.fx-sw>button:first-child svg{margin-left:-4px!important}
#fcMode,.fx-sw{${box('ch')}overflow:visible!important}
#fcMode>button,.fx-sw>button{border-image:none!important;background:none!important;font-size:17px!important;letter-spacing:.3px!important}
#fcMode,.fx-sw,#mcSw{padding:0!important;gap:0!important}
#fcMode>button,.fx-sw>button{flex:0 0 75px!important}
#fcMode>button.sel,.fx-sw>button.on{flex:0 0 76px!important}
#fcMode>button.sel:first-child,.fx-sw>button.on:first-child{padding-left:5px!important}
#fcMode>button.sel:last-child,.fx-sw>button.on:last-child{padding-right:5px!important}
#fcMode>button.sel,.fx-sw>button.on,#mcSw>button.sel{height:auto!important;align-self:stretch!important;color:#fff!important}
#fcMode>button.sel:first-child,.fx-sw>button.on:first-child,#mcSw>button.sel:first-child{${box('actl')}margin:-1px 0 -1px -1px!important}
#mcSw>button.sel:first-child{padding-left:2px!important}
#fcMode>button.sel:last-child,.fx-sw>button.on:last-child,#mcSw>button.sel:last-child{${box('actr')}margin:-1px -1px -1px 0!important}
#mcSw>button.sel:last-child{padding-right:2px!important}
.fx-tabs button.on{${box('act')}color:#fff!important}
#topBar #bGear,.fx-gear,.fx-ret,.fbpmrow button,#nudgeBar button,#ulX,.fx-new{${box('act')}color:#fff!important}
#topBar #bGear.moon{${box('sec')}color:#fff!important}
#moHome,.fx-fc{font-size:min(16px,calc(13.3vw - 36.3px))!important;letter-spacing:.2px!important}
.fx-tabs button{font-size:20px!important;letter-spacing:.5px!important}

/* RUN: dial side */
#free,.fx-panel{${box('panel')}}
#mcBar{background:none!important}
.fbpmrow button,#nudgeBar button{font-size:22px!important;letter-spacing:.5px!important}
.tswrap button{font-size:21px!important;letter-spacing:.5px!important}
#fTs,.fx-mtrl{scroll-snap-type:x mandatory}
#fTs>button{flex:0 0 calc((100% - 18px)/4)!important;min-width:0!important;padding-left:0!important;padding-right:0!important;scroll-snap-align:start}
.fx-mtrl button{flex:0 0 calc((100% - 12px)/3)!important;scroll-snap-align:start}
.tswrap .tsarr{font-size:26px!important;font-style:normal!important}
#fTs button.sel{${box('sec')}color:#fff!important}
#mcSw{${box('ch')}grid-auto-columns:40px!important}
#mcSw button{padding-bottom:3px!important;border-image:none!important;background:none!important;border-color:transparent!important;color:var(--k-main)!important}
#lpB.on{${box('loopon')}color:#fff!important}
.wheel{background:radial-gradient(circle closest-side,transparent 96.6%,var(--k-main) 97.2%),conic-gradient(from 20deg,transparent 0 40deg,rgba(255,255,255,.2) 40deg 62deg,transparent 62deg 220deg,rgba(255,255,255,.2) 220deg 242deg,transparent 242deg),repeating-radial-gradient(circle,rgba(255,255,255,0) 0 3px,rgba(255,255,255,.17) 3px 4px),radial-gradient(circle at 50% 38%,color-mix(in srgb,var(--k-second) 80%,#fff),var(--k-second) 72%)!important;box-shadow:0 5px 0 var(--k-soft)!important}
.wheel .t.tm{height:5.4%!important}
.wheel .knob{background:#fff!important;box-shadow:0 0 0 2px var(--k-main)!important}
.wheel .wc{background:var(--k-main)!important;box-shadow:0 0 0 3px var(--k-second),0 0 0 4.5px #fff!important}
.wheel small{color:#fff!important;opacity:.8;font-weight:600!important}
#fieldWrap #dVal{letter-spacing:-.5px!important;line-height:.95!important}
#mcLine,#mcLine *,#ulTc{color:var(--k-main)!important}
#fieldWrap #ulTc{font-size:21px!important;line-height:1!important;letter-spacing:.2px!important}

/* beat lights: plain color changes only, so lighting up stays instant */
#c2Beats>i{position:relative!important;isolation:isolate;border:0!important;border-radius:0!important;box-shadow:none!important;clip-path:${CUT(7)};background:var(--k-pale)!important;color:#9fb0c3!important;font-size:32px!important}
#c2Beats>i::before,#c2Beats>i::after{content:"";position:absolute;inset:0;z-index:-2;background:var(--k-line);clip-path:polygon(7px 0px,calc(100% - 7px) 0px,calc(100% - 0px) 7px,calc(100% - 0px) calc(100% - 10px),calc(100% - 7px) calc(100% - 3px),7px calc(100% - 3px),0px calc(100% - 10px),0px 7px)}
#c2Beats>i::after{z-index:-1;background:#fff;clip-path:polygon(7.6px 1.5px,calc(100% - 7.6px) 1.5px,calc(100% - 1.5px) 7.6px,calc(100% - 1.5px) calc(100% - 10.6px),calc(100% - 7.6px) calc(100% - 4.5px),7.6px calc(100% - 4.5px),1.5px calc(100% - 10.6px),1.5px 7.6px)}
#c2Beats>i.on{background:var(--k-second-deep)!important;color:#fff!important}
#c2Beats>i.on::before,#c2Beats>i.on::after{background:var(--k-second)}
#c2Beats.many>i{font-size:20px!important}
/* 6/8 clicked on its big beats: 1 and 4 stand out, the counts between them light up softer (no click) */
#c2Beats>i.big:not(.on){color:var(--k-main)!important}
#c2Beats>i.q:not(.on){color:#b4c0ce!important}
#c2Beats>i.q:not(.on)::after{background:#f3f6fa}
#c2Beats>i.q.on,#c2Beats>i.q.on::before,#c2Beats>i.q.on::after{background:#9fb4cb!important;background:color-mix(in srgb,var(--k-second) 52%,#fff)!important}

/* PLAY / STOP / GO */
#fGo2,.fx-go{${box('go')}color:#fff!important;font-size:27px!important;letter-spacing:1.5px!important}
#fGo2.on,.fx-go.on{${box('stop')}}
#fGo2.back{${box('act')}}
#fGo2.tap{${box('tap')}}
#fGo2.tap.armed{${box('armed')}}
#metDrBtn,#moSheet #moShBar{${box('act')}color:#fff!important;font-size:16px!important;letter-spacing:1.5px!important}

/* RUN: chain side */
#fieldWrap #metTitle,#fieldWrap #moTtl{color:var(--k-main)!important;font-size:27px!important;letter-spacing:.2px!important}
#metTitle .chi,#moTtl .chi{vertical-align:-3px!important;position:static!important;transform:none!important;align-self:center!important;margin-top:0!important}
#fieldWrap #metTitle small,#fieldWrap #moTtl small{${TEXT}font-style:normal!important;text-transform:none!important;font-weight:500!important;letter-spacing:0!important;color:#5d6773!important}
#fieldWrap .c2div span{color:var(--k-main)!important;font-size:17px!important;letter-spacing:.8px!important}
.c2div::before,.c2div::after{background:var(--k-main)!important}
.c2sq{${box('t-st')}padding-bottom:5px!important}
.c2sq .t2,.c2sq .b2{background:none!important}
.c2sq .n{top:1px!important;left:4px!important;color:#5d6773!important;font-size:9px!important}
.c2sq .t2 b{color:var(--k-main)!important;font-size:21px!important;line-height:1!important}
.c2sq .t2 b.long{position:relative!important;top:4px!important;font-size:15.5px!important;letter-spacing:-.2px!important}
.c2sq .b2 b{color:#1c2733!important;font-size:13px!important;line-height:.95!important}
#fieldWrap .c2sq .b2 b.sb{${TEXT}font-style:normal!important;text-transform:none!important;font-weight:500!important;letter-spacing:0!important;font-size:9.5px!important;color:#1c2733!important}
.c2sq:is(.on,.cued,.rmcur) .n{top:2px!important;left:5px!important}
.c2sq.cued::after{top:1px!important;right:8px!important;font-size:7.5px!important;line-height:1.2!important;border-radius:0!important}
.c2sq .mid{width:86%!important;margin:0 auto!important}
.c2sq.chain .t2 b.cname{font-size:12.5px!important}
${['acc','dec','stp','ci','loop','hold','fol','chain'].map(k=>`.c2sq.${k}{${box('t-'+k)}}`).join('\n')}
.c2sq.acc .t2 b{color:#1f7a50!important}.c2sq.dec .t2 b{color:#b4582a!important}.c2sq.stp .t2 b,.c2sq.ci .t2 b{color:#b3261e!important}#fieldWrap .c2sq.stp .t2 b,#fieldWrap .c2sq.hold .t2 b,.fx-t.k-stop span,.fx-t.k-hold span,.fx-t.k-div span{font-style:normal!important}.fx-t.k-hold span{font-size:16px!important;line-height:26px!important}.c2sq.loop .t2 b{color:#0b6b6d!important}.c2sq.hold .t2 b{color:#5d6773!important}.c2sq.fol .t2 b{color:#5b34b0!important}
${['on','cue','rm'].map(s=>['st','acc','dec','stp','ci','loop','hold','fol','chain'].map(k=>`.c2sq.${k}.${{on:'on',cue:'cued',rm:'rmcur'}[s]}{${box(s+'-'+k)}}`).join('\n')).join('\n')}

/* BUILD: lists and tiles */
.fx-ttl{font-size:31px!important;color:var(--k-main)!important;letter-spacing:.2px!important}
.fx-sum,.fx-cc small{color:#5d6773!important;font-weight:500!important}
.fx-new{font-size:19px!important;letter-spacing:.4px!important}
.fx-sortb svg,.fx-sortb svg *{fill:var(--k-main)!important}
.fx-gl,#moSheet .gl span{color:#5d6773!important;font-size:15px!important;letter-spacing:1px!important}
#moSheet .gl span,.fxm .fx-gh>span{${HEAD}}
.fx-t{${box('t-st')}}
.fx-t b{font-size:14px!important;letter-spacing:.1px!important;color:var(--k-main)!important}
.fx-t span{font-size:26px!important;color:var(--k-main)!important;line-height:1!important}
.fx-t.up span,.fx-t.dn span{font-size:19px!important;letter-spacing:-.2px!important;line-height:1.35!important}
.fx-t small{font-size:9.5px!important;color:#5d6773!important}
.fx-t em{top:1px!important;left:5px!important;color:#5d6773!important;font-size:10px!important}
.fx-t .ck{left:auto!important;right:6px!important;top:3px!important;font-size:8px!important;line-height:1!important;color:var(--k-main)!important}
.fx-t.up{${box('t-up')}}.fx-t.up span{color:#2a5ea8!important}
.fx-t.dn{${box('t-dec')}}.fx-t.dn span{color:#b4582a!important}
.fx-t.k-loop{${box('t-loop')}}.fx-t.k-loop span{color:#0f8a8a!important}
.fx-t.k-stop{${box('t-stp')}}.fx-t.k-stop span{color:#b3261e!important}
.fx-t.k-hold{${box('t-hold')}}.fx-t.k-hold span{color:#5d6773!important}
.fx-t.k-div{${box('t-mark')}}
.fx-t.chain{${box('ch')}}
.fx-t.plus{${box('off')}}
.fx-t.slot{${box('slot')}}
.fx-t.pk,.fx-t.fx-lit{${box('on-st')}}
.fx-t.up.pk,.fx-t.up.fx-lit{${box('on-up')}}
.fx-t.dn.pk,.fx-t.dn.fx-lit{${box('on-dec')}}
.fx-t.k-loop.pk,.fx-t.k-loop.fx-lit{${box('on-loop')}}
.fx-t.k-stop.pk,.fx-t.k-stop.fx-lit{${box('on-stp')}}
.fx-t.k-hold.pk,.fx-t.k-hold.fx-lit{${box('on-hold')}}
.fx-t.k-div.pk,.fx-mk.fx-lit{${box('on-mark')}}
.fx-mk{${box('mark')}color:var(--k-main)!important;font-size:17px!important;letter-spacing:.4px!important}
.fx-cc,#moSheet .cc{${box('box')}padding:12px 14px 15px!important}
.fx-cc.pk,#moSheet .cc.sel{${box('on-st')}}
.fx-cc b{font-size:24px!important;color:var(--k-main)!important}
.fx-strip i,#moSheet .cs i{border-radius:0!important;transform:skewX(-18deg)}
.fx-strip,#moSheet .cs{margin-left:2px!important;margin-right:2px!important}

/* popups, block editor, number pad */
.fx-card .fx-ch,.fx-card .fx-act,.fx-card .del,.fx-card .yes,.fx-new,#rmPop .sw button{padding-bottom:4px!important}
#rmPop .bt{padding-bottom:11px!important}
.fx-mtrl button,.fx-mtr .ar,.fx-kp button{padding-bottom:5px!important}
.fx-stp button,.fx-two .pm button{padding-bottom:8px!important}
.fx-seg button{padding-bottom:3px!important}
.fx-edb .btns .fx-cv button{padding-bottom:0!important}
#fGo2{padding-bottom:12px!important}.fx-go{padding-bottom:4px!important}
#metDrBtn,#moSheet #moShBar{padding-bottom:6px!important}
#c2Beats>i{padding-bottom:6px!important;box-sizing:border-box!important}
.fx-card,.fx-kp,#rmPop .cd{${box('card')}filter:drop-shadow(0 10px 14px rgba(15,32,56,.35))}
.fxm .fx-ch,.fx-mtrl button,.fx-kp button,#moSet button{${box('ch')}color:var(--k-main)!important}
.fxm .fx-ch.on,.fxm .fx-act,.fx-kp .g button.dk,.fx-kp .r .ok,#moSet button.pk,#moSet button.act,#moSet .stp button{${box('act')}color:#fff!important}
.fx-card .big{font-size:25px!important;letter-spacing:.6px!important}
.fx-card .del,.fx-edb #eD{${box('del')}color:#b3261e!important}
.fx-card .yes{${box('stop')}color:#fff!important}
.fx-card .fx-t.hero b{font-size:22px!important}.fx-card .fx-t.hero span{font-size:42px!important;line-height:1.1!important}.fx-card .fx-t.hero small{font-size:14px!important}
.fx-nm{${box('ch')}}
.fx-seg{border:0!important;border-radius:0!important;gap:6px!important;overflow:visible!important}
.fx-seg button{${box('ch')}color:var(--k-main)!important;font-size:16px!important;letter-spacing:.6px!important}
.fx-seg button.on{${box('act')}color:#fff!important}
.fx-insb{font-size:20px!important}
.fx-insb[disabled]{${box('off')}color:#9fb0c3!important}
.fx-lab,.fx-kp .lab,#moSet .lb,#rmPop .lb,#rmPop .hd{${HEAD}font-size:17px!important;letter-spacing:.9px!important;color:var(--k-main)!important;line-height:1!important}
.fx-name input{${box('field')}font-weight:600!important;color:#1c2733!important}
.fx-ed .in{border:0!important;padding:2px!important}
.fx-box{${box('field')}}
.fx-two .fx-box b,.fx-stp b{${HEAD}font-size:52px!important;color:#1c2733!important;letter-spacing:0!important}
.fx-mtrl button{font-size:27px!important}
.fx-mtr .ar{font-size:26px!important;font-style:normal!important}
.fx-stp button,.fx-two .pm button,#moSet .stp button{font-size:32px!important;font-style:normal!important}
.fx-addon{font-size:15px!important;letter-spacing:.6px!important}
.fx-x{${box('x')}color:#5d6773!important;font-size:15px!important}
.fx-edb .fx-t{box-shadow:none!important}
.fx-edb .btns button{font-size:23px!important;letter-spacing:.5px!important}
.fx-edb .fx-t b{font-size:15px!important}.fx-edb .fx-t span{font-size:21px!important}
.fx-edb .btns .fx-cv button{${box('chs')}color:var(--k-main)!important}
.fx-edb .btns .fx-cv button.on{${box('acts')}color:#fff!important}
.fx-kp .val{${box('field')}${HEAD}font-size:54px!important}
.fx-kp .g button{font-size:30px!important}.fx-kp .g button.dk{font-size:25px!important}.fx-kp .r button{font-size:23px!important}
.fx-toast{border-radius:0!important;clip-path:${CUT(7)}}

/* Settings */
#moSet{background:none!important}
#moSet::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(#f3f4f3,#e9eef3)}
#moSet .pn{background:none!important;border-color:transparent!important;border-radius:0!important;-webkit-mask-image:linear-gradient(transparent 3px,#000 12px,#000 calc(100% - 14px),transparent calc(100% - 3px));mask-image:linear-gradient(transparent 3px,#000 12px,#000 calc(100% - 14px),transparent calc(100% - 3px))}
#moSet::after{content:"";position:absolute;z-index:-1;inset:0 12px calc(12px + env(safe-area-inset-bottom,0px));${box('panel')}}
#moSet .ttl{${HEAD}font-size:31px!important;color:var(--k-main)!important}
#moSet button{${HEAD}font-size:20px!important;letter-spacing:.4px!important;padding-bottom:5px!important}
#moSet .cmp button{padding-bottom:4px!important}
#moSet .stp button{padding-bottom:9px!important}
#moSet .cmp button{font-size:16px!important}
#moSet .box{${box('box')}}
#moSet .cg button{${box('chs')}border-image-width:8px!important;font-size:15px!important;letter-spacing:0!important;text-transform:none!important}
#moSet .cg button.pk{border-image-source:var(--k-acts)!important;color:#fff!important}
#moSet .cg button.dn{border-image:none!important;background:#1c2733!important;clip-path:${CUT(4)};color:#9fb0c3!important}
#moSet .stp .v span{${HEAD}font-size:34px!important}
#moSet .sw button{border-image:none!important;border:0!important;border-radius:0!important;clip-path:${CUT(7)};padding:0!important;color:#fff!important}

/* CHAINS drawer */
#moSheet .sh{${box('sheet')}}
#moSheet .cc b{${HEAD}font-size:24px!important;color:var(--k-main)!important}
#moSheet .cc span{font-size:12px!important;font-weight:500!important}
#moSheet .cc.sg span,.fxm .fx-sg .r1 small{font-size:15px!important}#moSheet .cc.sg.kid,#moSheet .cc.sg[data-i]{padding:9px 14px 11px!important}#moSheet .cc.sg.kid b,#moSheet .cc.sg[data-i] b{font-size:20px!important}
#moSheet .pl em,.fxm .fx-pt em{${HEAD}transform:skewX(18deg);font-size:14px!important;line-height:1!important;color:var(--k-main)!important}
.fxm .fx-sg>small,.fxm .fx-ar small{font-size:13px!important;margin:0!important}
.fxm .fx-ar .fx-am{height:32px!important;min-height:0!important;width:auto!important;font-size:15px!important;letter-spacing:.3px!important;padding:0 9px 3px!important}
.fx-cc.fx-added{${box('on-st')}}
#moSheet #moUnl{${box('del')}${HEAD}color:#b3261e!important;font-size:20px!important;letter-spacing:.5px!important;padding-bottom:5px!important}
#moSheet #moShBar{${HEAD}}

/* Remote popups and strip */
#rmPop .sw{border:0!important;border-radius:0!important;gap:6px!important;overflow:visible!important}
#rmPop .sw button{${box('ch')}${HEAD}color:var(--k-main)!important;font-size:20px!important;letter-spacing:.5px!important}
#rmPop .sw button.pk,#rmPop .bt{${box('act')}${HEAD}color:#fff!important}
#rmPop .bt{font-size:25px!important;letter-spacing:.6px!important}
#rmPop .bt.ol{${box('ch')}color:var(--k-main)!important}
#rmPop input{${box('field')}}
#rmPop .er:empty{margin-bottom:-24px!important}
#rmPop input.code,#rmPop .big{${HEAD}font-size:32px!important}
.fcstrip{${box('mark')}color:var(--k-main)!important}
.fcstrip span{${HEAD}font-size:17px!important;letter-spacing:.8px!important}
.fcstrip button{${box('chs')}color:var(--k-main)!important;font-size:15px!important;padding-bottom:0!important}
/* a computer: the top buttons keep their size instead of filling the row. Phones and narrow windows (lay-phoneP, lay-phoneL) still fill it */
${PC} #topBar #bMic,${PC} #moBuild .fx-voice{flex:0 0 190px!important;width:190px!important}
${PC} #topBar #moHome,${PC} #moBuild .fx-fc{flex:0 0 196px!important;width:196px!important}
${PC} #fcNav button,${PC} #moBuild .fx-tabs button{flex:0 1 200px!important;width:200px!important}
${PC} #nudgeBar{width:420px!important;max-width:100%!important;margin-left:auto!important;margin-right:auto!important}   /* -10 to +10 on a chain: same size as on the metronome */
`;

/* ================= what only the full app has: Drill, SHOW panel, its own Settings, Score, Sync ================= */
const FULL=`
/* paid app, shared parts */
#fieldWrap{background:none!important;border-color:transparent!important;box-shadow:none!important}
#topBar{gap:8px!important;height:44px!important;padding:0!important}
#topBar .tbsp{display:none!important}
#fcMode{width:158px!important;height:44px!important;flex:none!important;padding:0!important;gap:0!important}
#fcMode>button{align-self:stretch!important;height:auto!important;flex:1 1 0!important;box-shadow:none!important;color:var(--k-main)!important;padding:0 4px 4px!important}
#topBar #bGear{width:44px!important;height:44px!important;flex:none!important;font-size:22px!important}
#topBar #bMic{${box('sec')}height:44px!important;flex:1 1 auto!important;min-width:0!important;color:#fff!important;font-size:18px!important;letter-spacing:.3px!important}
#topBar #bMic span{font-size:18px!important;letter-spacing:.3px!important}
#fcNav{height:44px!important;margin-top:8px!important;gap:8px!important}
#fcNav button{${box('ch')}height:44px!important;color:var(--k-main)!important;font-size:20px!important;letter-spacing:.5px!important;padding-bottom:4px!important}
#fcNav button span{font-size:20px!important;letter-spacing:.5px!important}
#fcNav button.sel{${box('act')}color:#fff!important}
#fcMode span{font-size:17px!important;letter-spacing:.3px!important}
.tswrap button{background:none!important}
#metDrBtn{height:32px!important}
#edge{background:var(--k-main)!important}
#edge b{${HEAD}}
#fcMode::before,#fcMode::after{display:none!important}
#fcMode{background:none!important}
#fcNav{margin-top:0!important}
#topBar #bMic{padding-bottom:4px!important}
.fbar,#fGo2{height:54px!important}
#mcSw button{outline:0!important;box-shadow:none!important}
body.mottl #fpTempo{padding-top:84px!important}
#fcMode>button svg{width:18px!important;height:18px!important}
#fcMode>button{gap:6px!important}
#fcNav button{padding-top:0!important;padding-bottom:4px!important;align-items:center!important;line-height:1!important}
#fcNav button span,#fcNav button svg{margin-top:0!important;margin-bottom:0!important;position:static!important;top:0!important;transform:none!important}
/* Drill */
#hud .hc{${box('box')}padding:5px 10px 7px!important}
#hud .lbl{${HEAD}font-size:14px!important;letter-spacing:.7px!important;color:var(--k-second)!important;line-height:1!important}
#hud .hc .v,#hud .hc .v b,#hud .hset .big{${HEAD}color:var(--k-main)!important;line-height:1!important}
#hud .hc .v{font-size:27px!important}
#hud .hc .v small{${TEXT}font-style:normal!important;text-transform:none!important;font-weight:500!important;font-size:14px!important}
#hud #hTs span{${HEAD}color:var(--k-main)!important;font-size:27px!important;line-height:1!important}
#hud .hset .big{font-size:44px!important}
#hud .hlogo{border-radius:0!important;clip-path:${CUT(6)}}
#hud #hNote{${box('box')}padding:6px 12px 9px!important}
#infoTab,#tlGrab{${box('act')}color:#fff!important;height:28px!important;font-size:16px!important;letter-spacing:1.5px!important;padding-bottom:5px!important}
#infoTab span:not(.chev),#tlGrab span:not(.chev){${HEAD}font-size:16px!important;letter-spacing:1.5px!important;color:#fff!important}
#field{border-radius:0!important;clip-path:${CUT(9)}}
#noteChip{${box('stop')}padding:0 10px 3px!important;height:28px!important}
#noteChip b,#noteChip small{${HEAD}font-size:15px!important;letter-spacing:.4px!important;color:#fff!important}
.transport>button,.transport .tempo button,.transport #tVal,#controls button{${box('act')}color:#fff!important;height:32px!important;font-size:17px!important;letter-spacing:.4px!important;padding-top:0!important;padding-bottom:4px!important}
.transport>button.on{${box('sec')}}
#controls,.transport:not(.opts){height:32px!important}
#upCard{${box('panel')}padding:7px 13px!important}
#timeline{border-radius:0!important}
#edge b{${HEAD}}
#hud{row-gap:5px!important}
#hud .hset{height:42px!important;min-height:0!important}
#hud .hset .big{font-size:36px!important;line-height:.8!important}
#hud .hset .lbl{font-size:13px!important}
#hud .hset>div{display:flex!important;align-items:baseline!important;gap:7px!important}
#hud .hset .lbl{font-size:24px!important;display:inline!important}
#hud .hudbtns{height:42px!important;min-height:0!important}
#hud .hc{height:46px!important;min-height:0!important;padding:4px 10px 5px!important;box-sizing:border-box!important}
#hud .hc .lbl{font-size:12px!important}
#hud .hc .v,#hud #hTs span{font-size:23px!important}
#hud .hc #hMusic{text-transform:none!important}
#hud #hNote{padding:4px 12px 7px!important;line-height:1.25!important;font-size:12.5px!important}
#infoTab,#tlGrab{height:26px!important;padding-bottom:4px!important}
#tlGrab{height:32px!important;padding-bottom:6px!important}
.transport>button,.transport #tVal,#controls button{height:30px!important;font-size:16px!important}
#controls,.transport:not(.opts){height:30px!important}
#controls #bPrev,#controls #bNext{font-size:14.5px!important;letter-spacing:0!important}
#controls #tDown,#controls #tUp{font-size:26px!important;font-style:normal!important}
#upCard #ucNote{margin-top:6px!important}
body:not(.met) #c2Beats,body:not(.met) #c2Beats>i{height:46px!important}
#upCard{padding:3px 13px 4px!important;gap:1px!important}
#upCard>*{line-height:17px!important;font-size:13px!important;margin:0!important;flex:none!important}
#upCard #ucNote{margin:0!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}
#controls{margin-bottom:3px!important}
#controls #tVal{${HEAD}font-size:17px!important}
#upCard #ucNote{line-height:15px!important;height:15px!important}
/* SHOW panel */
aside,aside *{${TEXT}}
aside{background:var(--k-bg) 0 0/100% 100% no-repeat,linear-gradient(#f4f5f2,#e9eef3)!important}
aside .info48,aside .secs48{${box('box')}}
aside .info48{padding:14px 15px!important}
aside #moveHead{${HEAD}font-size:22px!important;line-height:1.1!important;letter-spacing:.2px!important;color:var(--k-main)!important}
aside #instr{font-weight:600!important}
aside #notes.flag{border-radius:0!important}
#asRun button{${box('ch')}color:var(--k-main)!important;padding-bottom:4px!important}
#asRun button span,#asRun button small{${HEAD}font-size:21px!important;letter-spacing:.4px!important;color:inherit!important}
#asRun button.on,#asRun button.pick{${box('act')}color:#fff!important}
#asGs{${box('panel')}overflow-x:hidden!important}
#asGrid{background:none!important}
.sgpt b{${HEAD}font-size:18px!important;letter-spacing:.8px!important;color:var(--k-main)!important;line-height:1!important}
.sgpt small{font-weight:500!important}
.sbk,.sbk.now{${box('t-st')}overflow:visible!important}
.sbk.now{${box('on-st')}}
.sbk .h .sn{${HEAD}background:none!important;color:var(--k-main)!important;font-size:17px!important;line-height:1!important;padding:0 0 0 3px!important;border-radius:0!important}
.sbk .h small{font-weight:500!important;font-size:10px!important;padding-right:3px!important}
.sbk .bp{${HEAD}color:var(--k-main)!important;font-size:22px!important;letter-spacing:-.1px!important}
.sbk .ft{background:none!important;color:#1c2733!important;font-weight:500!important}
.sbk .sbr,.sbk .sbr i{border-radius:0!important}
#chips .chip{${box('chs')}border-image-width:8px!important;color:#1c2733!important;font-weight:500!important;padding:2px 9px!important}
#sideHide{background:var(--k-main)!important;width:20px!important;transform:translateX(5px)!important}
#sideHide b{${HEAD}color:#fff!important}
.sbk .bp{line-height:24px!important;padding:0 0 4px!important}
.sbk .ft{padding:3px 0 4px!important;line-height:13px!important}
.sbk{height:82px!important;box-sizing:border-box!important}
aside #mus{font-size:12.5px!important;letter-spacing:-.1px!important}
aside #mus .ts,aside #mus .ts span{font-size:12.5px!important;line-height:1!important;vertical-align:baseline!important}
#sideHide .chev{font-size:17px!important}
#sideHide b{font-size:13px!important}
.sbk .bp.lg{font-size:14.5px!important;letter-spacing:0!important;white-space:nowrap!important;padding:2px 0!important}
#asGs{width:100%!important;align-self:stretch!important;box-sizing:border-box!important}
/* BUILD: the free Build screens with the paid top bar */
#moBuild .fx-tabs button{font-size:18px!important;letter-spacing:.3px!important;padding-left:2px!important;padding-right:2px!important}
#moBuild .fx-voice{${box('sec')}flex:1 1 auto!important;color:#fff!important;font-size:18px!important;letter-spacing:.3px!important;padding:0 0 4px!important;justify-content:center!important;gap:8px!important;margin:0!important}
#moBuild .fx-voice svg{width:20px!important;height:20px!important;flex:none!important}
#moBuild .fx-voice svg{margin-top:-1px!important}
#moBuild .fx-tabs{gap:8px!important}
#moBuild .fx-tabs button svg{width:20px!important;height:20px!important}
#moBuild .fx-tabs button{flex:1 1 0!important}
body.fc-prog #fcNav button{font-size:18px!important}
/* side by side (BLOCKS, CHAINS, PLAN), here and on the Build screens */
body.fc-prog #fcNav button{flex:1 1 0!important;width:auto!important;min-width:0!important;padding-left:2px!important;padding-right:2px!important;gap:5px!important}
#moBuild .fx-tabs,body.fc-prog #fcNav{gap:min(8px,1.8vw)!important}
#moBuild .fx-tabs button,body.fc-prog #fcNav button{gap:min(5px,1vw)!important}
#moBuild .fx-tabs button,body.fc-prog #fcNav button,body.fc-prog #fcNav button span{font-size:min(18px,4.1vw)!important}
#moBuild .fx-tabs button svg,body.fc-prog #fcNav button svg{width:min(20px,4.5vw)!important;height:min(20px,4.5vw)!important}
body.fc-prog #fcNav button span{letter-spacing:.3px!important}
body.fc-prog #hud,body.fc-prog #infoRow{display:none!important}
body.fc-prog #stage{margin-top:4px!important}
.ftabs{gap:0!important;width:230px!important;height:34px!important;${box('ch')}padding:0!important}
.ftabs button{flex:1 1 0!important;height:auto!important;align-self:stretch!important;background:none!important;border:0!important;color:var(--k-main)!important;font-size:17px!important;padding:0 0 3px!important;margin:0!important;justify-content:center!important}
.ftabs button span{font-size:17px!important;letter-spacing:.4px!important;color:inherit!important}
.ftabs button.sel{color:#fff!important}
.ftabs #mxPat.sel{${box('actl')}margin:-1px 0 -1px -1px!important}
.ftabs #mxVol.sel{${box('actr')}margin:-1px -1px -1px 0!important}
#fGrid .fh{${HEAD}font-size:19px!important;color:var(--k-main)!important}
#fGrid .nbx{${box('ch')}}
#fGrid .nbx.acc,#fGrid .nbx.acc.any{${box('act')}}
#fGrid .nbx.any:not(.acc){${box('sec')}}
#fGrid .fc{${box('chs')}}
#fGrid .fc.on{${box('sec')}}
#fGrid .fc.on.a{${box('act')}}
#fHint{font-weight:500!important}
.fbar button[data-d]{${box('act')}height:54px!important;color:#fff!important;font-size:24px!important;padding-bottom:9px!important}
#moBuild .fx-voice svg{margin:-1px 4px 0 0!important}
.ftabs #mxPat:not(.sel),.ftabs #mxVol:not(.sel){background:none!important;border:0!important;outline:0!important;box-shadow:none!important;border-image:none!important;border-radius:0!important}
.ftabs button::before,.ftabs button::after{display:none!important}
/* Settings > MIXER */
#mxBody{border-top:1.5px solid #cfdcec;margin-top:8px;padding-top:12px}
#mxBody .ftabs{display:flex!important;margin:0 auto 12px!important}
#mxBody .ftabs button{display:inline-flex!important;align-items:center!important;gap:6px!important;min-width:0!important;min-height:0!important}
#mxBody .ftabs button span{${HEAD}font-size:17px!important}
#mxBody .ftabs button.sel,#mxBody .ftabs button.sel span,#mxBody .ftabs button.sel svg{color:#fff!important}
#mxBody #fGrid{width:100%!important;max-width:380px!important;max-height:none!important;margin:0 auto!important}
#mxBody #fHint{margin-top:10px!important;text-align:center!important}
#mxRow .tsh .sl{flex:1 1 auto!important}
#fGrid .nbx.q,#fGrid .nbx.on{${box('sec')}}
#fGrid .nbx svg{max-height:27px!important;max-width:44px!important}
#fGrid .nbx{padding:0 0 3px!important;display:flex!important;align-items:center!important;justify-content:center!important}
#moBuild .fx-sw{width:158px!important}
#moBuild .fx-sw button{flex:0 0 78px!important}#moBuild .fx-sw button.on{flex:0 0 79px!important}
#moBuild .fx-voice svg{width:18px!important;height:18px!important;margin:0 5px 0 0!important}
/* Settings (paid): same boxes and buttons as the free Settings */
#settings,#settings *{${TEXT}}
#settings{background:linear-gradient(#f3f4f3,#e9eef3)!important;border:0!important;border-radius:0!important;clip-path:${CUT(9)}}
#settings .bandhead{background:var(--k-main)!important}
#settings .bandhead img{border-radius:0!important;clip-path:${CUT(6)}}
#settings #bhName{${HEAD}font-size:25px!important;line-height:1!important;letter-spacing:.2px!important}
#settings .bandhead small{font-weight:500!important;letter-spacing:.08em!important;font-size:10.5px!important}
#settings button:not(.sslink),#settings .filebtn{${box('ch')}${HEAD}color:var(--k-main)!important;height:38px!important;min-height:0!important;font-size:17px!important;letter-spacing:.3px!important;padding:0 13px 4px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;box-sizing:border-box!important}
#settings button::after{content:none!important}
#settings .bandhead #sClose{${box('ch')}width:44px!important;height:44px!important;font-size:17px!important;margin:0!important;flex:none!important;padding:0 0 4px!important}
/* REHEARSAL in the blue bar (fc-rehearse.js): the icon over the word on a phone, beside it on wider screens. On = the second color and a green dot */
#settings .bandhead{gap:10px!important}
#settings .bandhead .bht{flex:1 1 0!important;min-width:0!important}
#settings #bhName{white-space:nowrap!important;overflow:hidden!important;padding-right:3px!important}
#settings #bhName.two{display:-webkit-box!important;-webkit-box-orient:vertical!important;-webkit-line-clamp:2!important;white-space:normal!important}
#settings .bandhead .bht small{white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}
#settings #rehBtn{position:relative!important;flex:none!important;flex-direction:column!important;gap:2px!important;height:46px!important;padding:2px 9px 5px!important}
#settings #rehBtn[hidden]{display:none!important}
#settings #rehBtn svg{width:19px!important;height:19px!important;flex:none!important}
#settings #rehBtn span{${HEAD}font-size:14px!important;line-height:1!important;letter-spacing:.2px!important;color:inherit!important}
#settings #rehBtn i{display:none!important}
#settings #rehBtn.on{${box('sec')}color:#fff!important}
#settings #rehBtn.on i{display:block!important;position:absolute!important;right:7px!important;top:7px!important;width:8px!important;height:8px!important;border-radius:50%!important;background:#6fd39a!important}
#settings #rehBtn.wide{flex-direction:row!important;gap:7px!important;height:38px!important;padding:0 13px 4px!important}
#settings #rehBtn.wide svg{width:21px!important;height:21px!important}
#settings #rehBtn.wide span{font-size:17px!important}
#settings #rehBtn.on.wide i{position:static!important}
#settings .act,#settings .filebtn,#settings #verBtn,#settings #hapTest,#settings #recClear,#settings .sybtn,#settings .sfoot button{${box('act')}color:#fff!important}
#settings .seg{gap:6px!important;border:0!important;border-radius:0!important;overflow:visible!important;box-shadow:none!important;background:none!important}
#settings .seg button.sel{${box('act')}color:#fff!important}
#settings .srow{${box('box')}margin:0 12px 8px!important;padding:11px 13px 14px!important;box-sizing:border-box!important}
#settings .bandhead+.srow{margin-top:10px!important}
#settings .sl{${HEAD}font-size:21px!important;line-height:1.05!important;letter-spacing:.3px!important;color:var(--k-main)!important}
#settings .sl b{${HEAD}color:inherit!important;font-size:21px!important}
#settings .sl small{${TEXT}font-style:normal!important;text-transform:none!important;letter-spacing:0!important;font-weight:400!important;font-size:12.5px!important;line-height:1.35!important;color:#5d6773!important;display:block!important;margin-top:4px!important}
#settings small{color:#5d6773!important}
#settings #setTabs{${box('ch')}margin:0 12px 8px!important;height:44px!important;padding:0!important;gap:0!important;overflow:visible!important;box-shadow:none!important;box-sizing:border-box!important;width:auto!important}
#settings #setTabs button{background:none!important;border:0!important;border-image:none!important;height:auto!important;align-self:stretch!important;flex:1 1 0!important;font-size:20px!important}
#settings #setTabs button:first-child.sel{${box('actl')}margin:-1px 0 -1px -1px!important;color:#fff!important}
#settings #setTabs button:last-child.sel{${box('actr')}margin:-1px -1px -1px 0!important;color:#fff!important}
#settings .aoline{gap:8px!important;flex-wrap:wrap!important}
#settings .aoline span,#settings .mvol span{font-weight:500!important}
#settings #vsV{${HEAD}font-size:19px!important;color:var(--k-main)!important}
#settings input[type=checkbox]{accent-color:var(--k-second)!important}
#settings input[type=number]{${box('field')}}
#settings .sfoot{background:linear-gradient(transparent,#e9eef3 32%)!important;padding:14px 12px 16px!important}
#settings .sfoot button{height:52px!important;font-size:22px!important;letter-spacing:.6px!important;padding-bottom:8px!important}
#settings .bandhead #setVer{color:#b9cbe0!important}
#settings button.act:not(.sslink),#settings button.sybtn:not(.sslink){${box('act')}color:#fff!important}
#settings #vsV{text-transform:none!important}
#settings .aoline .act{padding:0 10px 4px!important;font-size:16px!important}
#settings #recClear,#settings .sybtn,#settings .filebtn{padding:0 10px 4px!important;font-size:16px!important}
/* + SET popup, note popup, voice popup */
#addPop,#addPop *,#notePeek,#notePeek *,#vBan,#vBan *,#scoreView,#scoreView *,#syncView,#syncView *{${TEXT}}
#addPop{${box('card')}filter:drop-shadow(0 10px 14px rgba(15,32,56,.35))}
#addPop h3{${HEAD}font-size:27px!important;color:var(--k-main)!important;line-height:1!important}
#addPop button{${box('ch')}${HEAD}color:var(--k-main)!important;font-size:18px!important;padding-bottom:4px!important}
#addPop button.sel,#addPop .chips button.on{${box('act')}color:#fff!important}
#addPop .lb{${HEAD}font-size:17px!important;color:var(--k-main)!important}
#addPop .st b{${HEAD}font-size:27px!important;color:#1c2733!important}
#addPop #apName{${HEAD}font-size:36px!important;line-height:38px!important;color:var(--k-main)!important}
#addPop .apnew .lb,#addPop .apsw button{width:auto!important;font-size:14px!important}#addPop .apnew .lb{line-height:1!important;color:var(--k-second-deep,#406a96)!important}
#addPop .apsw{${box('ch')}box-sizing:border-box}
#addPop .apsw button{background:none!important;border:0!important;border-image:none!important;min-height:0!important;height:auto!important;padding:0 0 3px!important}
#addPop .apsw button.on:first-child{${box('actl')}margin:-1px 0 -1px -1px!important;color:#fff!important}
#addPop .apsw button.on:last-child{${box('actr')}margin:-1px -1px -1px 0!important;color:#fff!important}
#addPop #apText{${box('field')}${HEAD}font-size:20px!important;text-transform:none!important;color:#1c2733!important;padding:0 12px!important}#addPop #apText::placeholder{color:#8a9bb0!important}
#addPop .go .dl{${box('del')}color:#b3261e!important}#addPop .go button:disabled{opacity:.45!important}
#addPop,#addScrim{z-index:9100!important}#addScrim{z-index:9099!important}
#apPad{display:none!important}#apPad:not(:empty){display:block!important;position:fixed!important;inset:0!important;z-index:9110!important;background:none!important}
#addPop #apTs button{display:flex!important;align-items:center!important;justify-content:center!important;height:38px!important;padding:0 0 4px!important}
#setGrid .sbk .ms{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
#addPop .note{border-radius:0!important;background:var(--k-tint)!important}
#addPop .go button{height:50px!important;font-size:22px!important;padding-bottom:7px!important}
#addPop .go .ok{${box('act')}color:#fff!important}
#notePeek{${box('del')}padding:10px 14px 13px!important}
#notePeek small{${HEAD}font-size:16px!important;letter-spacing:.4px!important;color:#b3261e!important}
#vBan{border-radius:0!important;clip-path:${CUT(8)};background:var(--k-main)!important}
#vBan b{${HEAD}font-size:21px!important;line-height:1.1!important}
/* CHAINS drawer */
#metDrPan{${box('panel')}}
#metDrPan .pr,#metDrPan [data-c]{${box('box')}}
#metDrPan b{${HEAD}font-size:19px!important;color:var(--k-main)!important}
#metDrPan button{${box('ch')}${HEAD}color:var(--k-main)!important}
#metDrPan button b,#metDrPan button span{${HEAD}color:inherit!important}
#metDrPan button.sel,#metDrPan button.on{${box('act')}color:#fff!important}
#metDrPan .cs i{border-radius:0!important;transform:skewX(-18deg)}
/* Score setup, Sync recording */
#scoreView,#syncView{background:linear-gradient(#f4f5f2,#e9eef3)!important}
#scoreView h2,#syncView h2{${HEAD}font-size:28px!important;line-height:1!important;color:var(--k-main)!important;white-space:nowrap!important}
#scoreView button,#syncView button{${box('ch')}${HEAD}color:var(--k-main)!important;font-size:17px!important;letter-spacing:.2px!important;padding-bottom:4px!important;white-space:nowrap!important}
#scoreView button.sel,#scoreView button.on,#scoreView .seg button.sel{${box('act')}color:#fff!important}
#scoreView .seg,#syncView .seg{border:0!important;background:none!important;gap:6px!important;overflow:visible!important}
#svPlayer,#syncView .syplayer{background:var(--k-main)!important;border-radius:0!important;clip-path:${CUT(9)}}
#scoreView #svPlay,#syncView #syPlay{${box('go')}color:#fff!important}
#syncView #syTap{${box('sec')}color:#fff!important;font-size:50px!important}
#syncView #syTap small{${TEXT}font-style:normal!important;text-transform:none!important;letter-spacing:0!important;font-weight:500!important;font-size:15px!important}
#syncView #syTime{${HEAD}font-size:26px!important}
#syncView select{${box('field')}}
#settings .sslink{${box('act')}margin:0 12px 8px!important;width:calc(100% - 24px)!important;box-sizing:border-box!important;color:#fff!important}
#settings .sslink b{${HEAD}font-size:21px!important;letter-spacing:.3px!important;color:#fff!important}
#settings .sslink small{color:#cfdbea!important}
#settings #gdCard>div,#settings .gdbox{border-radius:0!important}
body.met.freem #hud,body.met.freem #infoRow{display:none!important}
#metDrPan button{padding:3px 4px 6px!important;font-size:16px!important;line-height:1!important}
#metDrPan button b,#metDrPan button span{font-size:16px!important;line-height:1!important}
#metDrPan button small{line-height:1.1!important;color:inherit!important;opacity:.75}
#scoreView #svPlayer .seg button.sel{${box('sec')}color:#fff!important}
#scoreView .svlist button{justify-content:center!important;text-align:center!important}
#scoreView .svprog{flex:1 1 0!important;min-width:0!important}
/* v89: the last pieces that still had the old look */
/* dot card in Drill */
.dotcard,.dotcard *{${TEXT}}
.dotcard{${box('card')}padding:11px 14px 14px!important;filter:drop-shadow(0 8px 12px rgba(15,32,56,.3))}
.dotcard .dcl{${HEAD}font-size:18px!important;border-radius:0!important;clip-path:${CUT(5)};box-shadow:none!important}
.dotcard .dcn{${HEAD}font-size:21px!important;line-height:1.1!important;color:var(--k-main)!important}
.dotcard .dcs{${HEAD}font-size:14px!important;letter-spacing:.7px!important;color:var(--k-second)!important}
.dotcard button{${box('ch')}${HEAD}color:var(--k-main)!important;font-size:15px!important;letter-spacing:.3px!important;height:32px!important;padding:0 9px 3px!important;min-width:34px!important}
.dotcard .dcf.on{${box('act')}color:#fff!important}
/* block editor in Show setup */
#edPop,#edPop *{${TEXT}}
#edPop{${box('card')}}
#c2Ed{background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important}
#edTitle{${HEAD}font-size:27px!important;line-height:1!important;color:var(--k-main)!important}
#edPop button{${box('ch')}${HEAD}color:var(--k-main)!important;font-size:17px!important;letter-spacing:.3px!important;height:36px!important;min-height:0!important;padding:0 10px 4px!important}
#edPop button.sel,#edPop button.on,#edPop .sv{${box('act')}color:#fff!important}
#edPop .est button{${box('act')}color:#fff!important;width:44px!important;height:44px!important;padding:0 0 4px!important;font-size:22px!important}
#edPop .ecrv button{height:auto!important;padding:3px 2px 6px!important}
#edPop .ecrv button svg polyline,#edPop .ecrv button svg path{stroke:currentColor!important}
#edPop .ebtns button{height:46px!important;font-size:20px!important}
#edPop .ebtns .dl{${box('del')}color:#b3261e!important}
#edPop .el{${HEAD}font-size:17px!important;color:var(--k-main)!important}
#edPop .est b{${HEAD}font-size:26px!important;color:#1c2733!important}
#edPop input{${box('field')}}
#edPop .egraph{${box('panel')}}
/* count-in card on the field */
#ciPop,#ciPop *{${HEAD}}
#ciPop{border-radius:0!important;clip-path:${CUT(14)};box-shadow:none!important}
#ciPop .cl{font-size:24px!important;letter-spacing:.08em!important}
#ciPop .cs{${TEXT}font-style:normal!important;text-transform:none!important;font-weight:500!important}
#ciPop .cd i{border-radius:0!important;clip-path:${CUT(4)}}
/* Score setup, Sync recording, Show setup */
.svit,.syrow{${box('box')}padding:11px 14px 14px!important}
.svit.need{${box('warn')}}
.svit.cur,.syrow.next{${box('on-st')}}
#svRows .pbar,.svprog .pbar,.svprog .pbar i,.svtrack,#svDone{border-radius:0!important}
.svit .dots i{border-radius:0!important;clip-path:${CUT(3)}}
#ssu .q{${box('warn')}clip-path:none!important}
#syncView select,#fileRows select{background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23253d56' stroke-width='2.5'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") no-repeat right 9px center/15px!important;border-image:var(--k-off) 14 / 14px!important;border-radius:0!important;clip-path:${CUT(7)};padding-right:28px!important;-webkit-appearance:none!important;appearance:none!important}
/* Settings > Program */
#adName,#adShort,#adColor,#adDrive,#gdCid,#gdKey{${box('field')}min-height:38px!important}
#adLogo,#adSw i,#adColorPick,#fileRows .fs,#settings .about img{border-radius:0!important;clip-path:${CUT(4)}}
#settings .gdfi .bx,#settings .gdfi .nw{border-radius:0!important}
.secrow input,.secrow select{${box('field')}}
#runCopy{${box('ch')}${HEAD}color:var(--k-main)!important;font-size:14px!important;letter-spacing:.3px!important;height:30px!important;padding:0 10px 3px!important}
#mAB small{color:#fff!important;border-radius:0!important}
#settings .gdbox{${box('panel')}}
#settings .checks input[type=checkbox]{-webkit-appearance:none!important;appearance:none!important;width:22px!important;height:22px!important;flex:none!important;vertical-align:-6px!important;margin:0 4px 0 0!important;${box('chs')}border-image-width:8px!important}
#settings .checks input[type=checkbox]:checked{border-image:none!important;border:0!important;clip-path:${CUT(4)};background:var(--k-main) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fff' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4.5 12.5l5 5.5L19.5 6.5'/%3E%3C/svg%3E") center/16px no-repeat!important}
.c2sq .cfb,#sideHide,#dLtab{border-radius:0!important}
.dhdr .blogo{border-radius:0!important}
/* sideways phone, Drill */
#dL,#dL *{${TEXT}}
#dLbot{background:linear-gradient(#f4f5f2,#e9eef3)!important}
#dLbot button{${box('act')}${HEAD}color:#fff!important;font-size:21px!important;letter-spacing:.4px!important;padding-bottom:6px!important}
#dLbot #dLmi,#dLbot #dLpl{font-size:28px!important;font-style:normal!important}
#dLbot #dLgo{${box('go')}font-size:25px!important}
#dLbot #dLgo.on{${box('stop')}}
#dLinfo{${box('box')}}
#dLinfo span{${HEAD}font-size:12px!important;color:var(--k-second)!important}
#dLinfo .r1 b{${HEAD}font-size:21px!important;line-height:1!important;color:var(--k-main)!important}
#dLrail,#dLtab{background:var(--k-main)!important}
#dLtab b{${HEAD}}
#dLv{${box('sec')}${HEAD}color:#fff!important;font-size:16px!important}
#dLsu{border-radius:0!important}
#dLtg{${HEAD}color:#fff!important}
#dLnx{border-radius:0!important;clip-path:${CUT(6)}}
html body #dLnx.cut:not(#k0#k1#k2#k3#k4#k5#k6#k7#k8#k9#k10#k11#k12#k13#k14#k15#k16#k17#k18#k19#k20#k21#k22#k23#k24#k25#k26#k27#k28#k29#k30){pointer-events:auto!important;cursor:pointer;padding-right:62px!important}
#dLnx.cut::after,#upCard.cut::after{content:"MORE";position:absolute;right:12px;bottom:0;height:28px;${HEAD}font-size:15px!important;line-height:27px!important;color:#ffd666!important}
body.pc #dLnx.cut::after{height:34px;line-height:33px!important}
#upCard.cut{position:relative!important;cursor:pointer;pointer-events:auto!important}#upCard.cut #ucNote{padding-right:46px!important}#upCard.cut::after{bottom:2px;height:18px;line-height:18px!important;color:#1f5fb0!important}
#dLinfo{padding:2px 8px 4px!important}
#dLinfo .r1 b{font-size:18px!important}
#dLinfo .r1 span{font-size:11px!important;line-height:1.1!important}
#dLinfo .r2{font-size:10.5px!important;line-height:1.2!important;padding-top:1px!important}
#scoreView .svlist button{max-width:100%!important;box-sizing:border-box!important}
#scoreView .svlist .seg{flex-wrap:wrap!important}
#scoreView .svlist .seg button{font-size:16px!important;padding-left:9px!important;padding-right:9px!important}
#metDrPan :is(button,.r).cur,#metDrPan button[class*="on"]{${box('act')}color:#fff!important}
#metDrPan button.shc.full{${box('act')}color:#fff!important}
/* a run on the Met: three-way switch, A-B, measure numbers, set tiles */
#mcSw>button.sel:not(:first-child):not(:last-child){${box('actm')}margin:-1px 0!important;padding-bottom:3px!important;height:auto!important}
#mAB{${box('ch')}padding-bottom:3px!important;${HEAD}color:var(--k-main)!important;font-size:14px!important}
#mAB.on,#mAB.pick{${box('act')}color:#fff!important}
#mAB *{${HEAD}}
#fieldWrap #mAB:not([hidden])~#ulTc{font-size:16px!important;letter-spacing:0!important}
#mAB:not([hidden])~#ulTc i{width:9px!important}
.c2sq.mlab .t2 b{position:relative!important;top:4px!important;font-size:19px!important}
.c2sq.mlab .t2 b.long{font-size:15px!important}
#fieldWrap #setGrid :is(.sn,.bp,.sgpt b){${HEAD}}
#fieldWrap #setGrid .sbk .bp.r{font-size:17px!important;color:#b4582a!important}
#setGrid .sbk.cued{${box('cue-st')}}
/* the Met's blocks of the show, field side (.sbk) and note side (.c2sq): PLAN's block (.fx-ts) plus the bar that fills. Three across on a phone, more on a wide screen */
#c2Strip.bks{grid-template-columns:repeat(auto-fill,minmax(min(110px,30%),1fr))!important;gap:7px!important}
.bk3.bk3{position:relative!important;height:auto!important;aspect-ratio:1/1!important;min-width:0!important;box-sizing:border-box!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:space-evenly!important;gap:0!important;padding:14.2% 0 7%!important;container-type:inline-size;overflow:visible!important;scroll-margin:84px 0 8px!important}
#fieldWrap #setGrid .bk3 .sn,#fieldWrap #c2Strip .bk3 .sn{${HEAD}display:flex!important;align-items:center!important;gap:4px!important;padding:0!important;background:none!important;color:var(--k-main)!important;font-size:20px!important;font-size:min(22px,18.6cqw)!important;line-height:1!important;letter-spacing:0!important;white-space:nowrap!important}
.bk3 .sn svg{width:14px!important;height:11px!important;fill:none!important;stroke:currentColor!important;stroke-width:3!important;position:relative!important;top:1px!important}
.bk3.bk3 .t2{flex:none!important;padding:0!important;min-height:0!important}
#fieldWrap #setGrid .bk3 .bp,#fieldWrap #setGrid .sbk.bk3 .bp.r,#fieldWrap #c2Strip .c2sq.bk3 .t2 b{font-size:16px!important;font-size:min(17px,14.5cqw)!important;line-height:1.06!important;letter-spacing:0!important;padding:0!important;margin:0!important;top:0!important;white-space:nowrap!important}
#fieldWrap #setGrid .sbk.bk3.up .bp.r,#fieldWrap #c2Strip .c2sq.bk3.acc .t2 b{color:#2a5ea8!important}
.bk3.bk3 .sbr,.bk3.bk3 .mid{display:block!important;position:relative!important;flex:none!important;width:84%!important;height:5px!important;min-height:0!important;margin:0!important;padding:0!important;background:#e3e9f1!important;overflow:hidden!important}
.bk3.bk3 .sbr i,.bk3.bk3 .mid i{display:block!important;position:static!important;height:100%!important;border-radius:0!important;background:#b3261e!important}
.bk3.bk3 small{${TEXT}font-style:normal!important;font-weight:500!important;letter-spacing:0!important;padding:0!important;margin:0!important;white-space:nowrap!important;color:var(--k-main)!important;font-size:10px!important;font-size:min(12px,10.4cqw)!important;line-height:1.25!important}
.bk3.bk3 small.ts{position:absolute!important;left:7px!important;top:4px!important;line-height:1.1!important;color:#5d6773!important}
.bk3.bk3 small.ms{border:1.5px solid var(--k-main)!important;background:#fff!important;padding:0 3px!important;font-weight:600!important;font-size:11px!important;font-size:min(13px,11.2cqw)!important;line-height:1.2!important}
.c2sq.bk3.done{opacity:1!important}
#setGrid .bk3.up,.c2sq.bk3.acc{${box('t-up')}}
#setGrid .bk3.dn{${box('t-dec')}}
#setGrid .bk3.up.now,.c2sq.bk3.acc.on{${box('on-up')}}
#setGrid .bk3.dn.now{${box('on-dec')}}
#setGrid .bk3.up.cued,.c2sq.bk3.acc.cued{${box('cue-up')}}
#setGrid .bk3.dn.cued{${box('cue-dec')}}
/* measures the director added: slightly grey (v123) */
#setGrid .bk3.add,.c2sq.bk3.add{${box('t-add')}}
#setGrid .bk3.add.now,.c2sq.bk3.add.on{${box('on-add')}}
#setGrid .bk3.add.cued,.c2sq.bk3.add.cued{${box('cue-add')}}
.bk3.bk3.add .sbr,.bk3.bk3.add .mid{background:#c6ccd4!important}
#setGrid .sbk.pickA{${box('on-st')}}
.fx-voice.on,#topBar #bMic.on{${box('stop')}color:#fff!important}
#topBar #bMic,.fx-voice{white-space:nowrap!important;justify-content:center!important;padding-left:4px!important;padding-right:4px!important;gap:clamp(3px,calc(var(--rw,100vw)*.08 - 27px),8px)!important;overflow:hidden!important}
#topBar #bMic span,#moBuild .fx-voice span{${HEAD}white-space:nowrap!important;font-size:min(18px,calc(var(--rw,100vw)*.09 - 21.6px))!important}
#topBar #bMic svg,#moBuild .fx-voice svg{flex:none!important}
.transport>#bPlay{${box('go')}color:#fff!important}
#vBan{z-index:9200!important}
/* Show setup */
#ssu,#ssu *{${TEXT}}
#ssu{background:linear-gradient(#f4f5f2,#e9eef3)!important}
#ssu .top,#ssu .stat,#ssu .flt{background:#f4f5f2!important;border:0!important}
#ssu .stat,#ssu .flt{padding-top:2px!important}
#ssu .top>b{${HEAD}font-size:26px!important;line-height:1!important;letter-spacing:.3px!important;color:var(--k-main)!important}
#ssu button{${box('ch')}${HEAD}color:var(--k-main)!important;font-size:16px!important;line-height:1!important;letter-spacing:.3px!important;height:36px!important;padding:0 10px 4px!important}
#ssu button.on,#ssu button.sel{${box('act')}color:#fff!important}
#ssu .stat button.g{${box('go')}color:#fff!important}
#ssu .flt button.w:not(.on){color:#b45309!important}
#ssu .bl .pl{font-style:normal!important;padding:0 0 3px!important}
#ssu .seg{border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;gap:6px!important;overflow:visible!important;flex-wrap:wrap!important}
#ssu .seg button{height:auto!important;min-height:36px!important;padding:7px 10px 10px!important;white-space:normal!important}
#ssu .pt{${HEAD}color:var(--k-main)!important;font-size:19px!important;letter-spacing:.8px!important;align-items:baseline!important}
#ssu .pt>:not(small){${HEAD}font-size:19px!important}
#ssu .pt small{font-weight:500!important;font-style:normal!important;text-transform:none!important}
#ssu .bl,#ssu .hs{${box('box')}padding:9px 12px 12px!important}
#ssu .bl.chg{${box('on-st')}}
#ssu .bl .bp{${HEAD}color:var(--k-main)!important;font-size:22px!important}
#ssu .bl .bp.d{color:#b4582a!important;font-size:18px!important}#ssu .bl .bp.a{color:#1f7a50!important;font-size:18px!important}
#ssu .q{border-radius:0!important;border-width:1.5px!important;clip-path:none!important}
#ssu .stat .pill{border-radius:0!important}
/* Settings: cheater boxes */
#settings #recClear[hidden],#settings #syOpen[hidden],#settings button.sybtn[hidden],#settings .filebtn[hidden]{display:none!important}
#settings #cg16 button{${box('chs')}${HEAD}border-image-width:8px!important;padding:0!important;height:36px!important;font-size:15px!important;letter-spacing:0!important;text-transform:none!important;color:var(--k-main)!important}
#settings #cg16 button.pk{border-image-source:var(--k-acts)!important;color:#fff!important}
#settings #cg16 button.dn{border-image:none!important;background:#1c2733!important;clip-path:${CUT(4)};color:#9fb0c3!important}
`;

const WN='#253d56',WG='#4a8a5a',WL='#3b6595',WP='#15263a'; // opening screen (dark): navy, green, outline, box fill
const WELCOME=`
html:has(.real .wv),body.real:has(.wv){background:#101e2e!important}
.pbody:has(>.wv){background:var(--k-bg) 0 0/100% 100% no-repeat,linear-gradient(#101e2e,#0a141f)!important}
.real:has(.wv)::after{${STRIPE(WN,'#4f8fd6')}}
.wv,.wv *{${TEXT}}
.wv h1{${HEAD}font-size:min(47px,11.4vw)!important;letter-spacing:.2px!important;line-height:.95!important}
.wv .wsub{line-height:1.2!important}
.wv .wbox{${box('panel')}}
.wv h2{${HEAD}font-size:min(35px,8.6vw)!important;letter-spacing:.2px!important;line-height:1!important}
.wv .wtag{${HEAD}font-size:min(28px,6.5vw)!important;line-height:1.02!important;letter-spacing:.1px!important}
.wv .wic{${box('act')}}
.wv .wrow b{${HEAD}font-size:20px!important;letter-spacing:.3px!important;line-height:1!important}
.wv .wrow span{line-height:1.25!important}
.wv .wmet{${box('wmet')}}
.wv .wmet .wt b{${HEAD}font-size:min(30px,calc(15.2vw - 37px))!important;line-height:1!important;letter-spacing:.1px!important}
.wv .wgo{${box('wopen')}padding-bottom:6px!important;${HEAD}font-size:25px!important;letter-spacing:1px!important}
.wv .wcard{${box('wcard')}}
.wv .wcard small{${HEAD}font-size:16px!important;letter-spacing:.9px!important}
.wv .wcard p{font-weight:500!important;max-width:128px}
.wv .wcard button{${box('act')}${HEAD}font-size:23px!important;letter-spacing:.9px!important}
.wv .wcard button.go{${box('wgreen')}}
.wv h1,.wv h2,.wv .wtag,.wv .wrow b,.wv .wcard p{color:#fff!important}
.wv .wsub,.wv .wrow span,.wv .wsign{color:#b4c4d6!important}
.wv .wrow,.wv .wtag{border-color:#2b425b!important}
.wv .wmet .wt b,.wv .wcard button:not(.go){color:${WN}!important}
.wv .wmet .wt span{color:#5d6773!important}
.wv .wcard small{color:#7fc493!important}
.wv .wcard button:not(.go){${box('wsign')}}
.wv .wsign button{color:#8bbcf0!important}
.wv .wcard.wb{border-image:none!important;background:none!important;border:0!important}
.wv .wlogo{box-shadow:0 0 0 1.5px ${WL}!important}
`;
// the director setup and join pages (admin/index.html): the light look, in the app's own navy
const SETUP=`
body.real,.real .desk{background:var(--k-bg) 0 0/100% 100% no-repeat,linear-gradient(#f4f5f2,#e9eef3)!important}
.real .phone{background:none!important}
body.real::after{${STRIPE('var(--k-main)','var(--k-second)')}}
.phone,.phone *,.desk,.desk *,.mbox,.mbox *,.toast{${TEXT}}
h2.t{${HEAD}font-size:32px!important;line-height:1!important;letter-spacing:.3px!important}
.phdr h1,.dhdr h1{${HEAD}font-size:27px!important;line-height:1!important;letter-spacing:.3px!important}
.phdr .sub,.dhdr .sub,.lab,.side h4{${HEAD}font-size:15px!important;letter-spacing:.8px!important}
.btn{${box('act')}${HEAD}font-size:21px!important;letter-spacing:.8px!important;padding-top:9px!important;padding-bottom:12px!important}
.btn.out{${box('ch')}color:var(--k-main)!important}
.btn.green{${box('go')}}
.small-met{${box('ch')}${HEAD}font-size:16px!important;letter-spacing:.4px!important;padding:5px 14px 8px!important}
.chip{${box('ch')}${HEAD}font-size:17px!important;letter-spacing:.3px!important;padding:0 13px 3px!important}
.chip.sel{${box('act')}color:#fff!important}
.sso{${box('ch')}padding:11px 13px 14px!important}
.sso.apple{border-image:none!important;background:#000!important;clip-path:${CUT(7)}}
.field,.sl .num{${box('off')}}
select.field{background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23253d56' stroke-width='2.5'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") no-repeat right 14px center/16px!important;border-image:var(--k-off) 14 / 14px!important;clip-path:${CUT(7)}}
.pick select.field{background:none!important;clip-path:none!important;border-image:var(--k-off) 14 fill / 14px!important;-webkit-appearance:none!important;appearance:none!important}
.pick select.field:focus{border-image-source:var(--k-chs)!important}
.field:focus{border-image-source:var(--k-chs)!important}
.card,.mbox{${box('box')}}
.fee{${box('act')}}
.fee .big{${HEAD}font-size:68px!important}
.fee .tk,.swatch,.log,.toast,#fcbox{border-radius:0!important;clip-path:${CUT(7)}}
.tag{border-radius:0!important;clip-path:${CUT(4)}}
.meter .bar,.meter .bar div,.prog div{border-radius:0!important}
.logo-box{${box('slot')}${HEAD}font-size:22px!important}
.dhdr .blogo,.logo-box img{border-radius:0!important;clip-path:${CUT(6)}}
.drop{${box('panel')}}
.drop.hot{${box('t-acc')}}
`;
/* ================= top row with PLAN: PLAN and VOICE COMMANDS (free: FIELD COMMANDER) share it equally on a phone =================
   Comes last, over MET and FULL. RW is the width of the upright screen, also when the phone is held sideways. PLAN is on the Met and BUILD, not on the Drill's top row. */
const RW='var(--rw,100vw)', PHM=['body.lay-phoneP','body.lay-phoneL'];
const onPhone=(met,build)=>PHM.flatMap(b=>[...met.map(x=>`${b}.freem #topBar ${x}`),...build.map(x=>`${b} #moBuild ${x}`)]).join(',');
const STUP=(met,build)=>onPhone(met,build).replace(/body\./g,'body.stu.');
const TOP=`
.fx-ret,.fx-ret span{font-size:20px!important;letter-spacing:.5px!important}
#planBtn,.fx-planb{height:44px!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:6px!important;margin:0!important;padding:0 2px 4px!important}
#planBtn span,.fx-planb span{${HEAD}font-size:18px!important;letter-spacing:.3px!important}
#planBtn svg,.fx-planb svg{width:18px!important;height:18px!important;flex:none!important;margin:0!important}
#topBar .tbsp{display:none!important}#topBar{gap:8px!important}
body:not(.freem) #planBtn{display:none!important}
#moHome span,.fx-fc span{${HEAD}}
${PC} #planBtn,${PC} #moBuild .fx-planb{flex:0 0 124px!important;width:124px!important}
${onPhone(['#planBtn','#bMic','#moHome'],['.fx-planb','.fx-voice','.fx-fc'])}{flex:1 1 0!important;width:0!important;min-width:0!important;gap:4px!important;padding:0 2px 4px!important;justify-content:center!important;overflow:hidden!important}
${onPhone(['#bMic span','#moHome span'],['.fx-voice span','.fx-fc span'])}{white-space:normal!important;width:min-content!important;flex:none!important;text-align:left!important;line-height:.98!important;letter-spacing:.1px!important;text-transform:uppercase!important}
${onPhone(['#bMic span'],['.fx-voice span'])}{font-size:min(14.5px,calc(${RW}*.045 - 4.5px))!important}
${onPhone(['#moHome span'],['.fx-fc span'])}{font-size:min(13.3px,calc(${RW}*.045 - 5.7px))!important}
${onPhone(['#bMic svg'],['.fx-voice svg'])}{width:16px!important;height:16px!important;margin:0!important}
${onPhone(['#moHome img'],['.fx-fc img'])}{width:22px!important;height:22px!important;margin:0!important;flex:none!important}
/* narrower than 430: RUN and BUILD drop their icons to make room */
${onPhone(['#fcMode'],['.fx-sw'])}{width:clamp(112px,calc((${RW} - 429px)*99),158px)!important;flex:none!important}
${onPhone(['#fcMode>button'],['.fx-sw>button'])}{flex:1 1 0!important;width:auto!important;min-width:0!important;gap:clamp(0px,calc((${RW} - 429px)*99),6px)!important}
${onPhone(['#fcMode>button svg'],['.fx-sw>button svg'])}{width:clamp(0px,calc((${RW} - 429px)*99),18px)!important;margin-left:0!important}
/* PLAN: TO-DO | SCHEDULE, folding boxes, day tags, the add box and the month */
/* a student (v115) has nothing beside RUN and BUILD but the gear, so it fills the row */
${STUP(['#fcMode'],['.fx-sw'])}{flex:1 1 0!important;width:auto!important}
${STUP(['#fcMode>button svg'],['.fx-sw>button svg'])}{width:18px!important}
${STUP(['#fcMode>button'],['.fx-sw>button'])}{gap:6px!important}
#moBuild .fx-sw.fx-psw,${PHM.map(b=>b+' #moBuild .fx-sw.fx-psw').join(',')}{width:auto!important;flex:0 1 214px!important}
#moBuild .fx-sw.fx-psw>button,${PHM.map(b=>b+' #moBuild .fx-sw.fx-psw>button').join(',')}{flex:1 1 0!important;width:auto!important;min-width:0!important}
.fx-ret{flex:0 1 150px!important}
.fx-cc.fx-fd{padding:0 0 3px!important;gap:0!important}
.fx-fdh b{font-size:21px!important;letter-spacing:.3px!important}
.fx-tag{${HEAD}font-size:16px!important;line-height:1!important;letter-spacing:.3px!important;padding:4px 8px 5px!important;background:var(--k-second)!important;clip-path:${CUT(4)}}
.fxm .fx-tie{padding:0 11px 3px!important;${box('t-st')}${HEAD}font-size:17px!important;letter-spacing:.2px!important;color:var(--k-main)!important}
.fxm .fx-kws button{font-size:18px!important;letter-spacing:.3px!important;padding:0 13px 4px!important}.fx-kws input{${box('field')}${TEXT}padding:0 12px!important;font-size:16px!important;font-weight:500!important;color:#1c2733!important}
.fx-ts.fx-ts{gap:0!important}.fx-ts.fx-ts b{font-size:20px!important;font-size:min(22px,20.6cqw)!important;line-height:1!important}
.fx-ts.fx-ts span{font-size:16px!important;font-size:min(17px,16cqw)!important;line-height:1.06!important;letter-spacing:0!important}
.fx-ts.fx-ts small{font-size:11px!important;font-size:min(12px,11.6cqw)!important;line-height:1.1!important}
.fx-ts.fx-ts .bc{line-height:1.25!important;color:var(--k-main)!important}
.fx-ts.fx-ts .ms{font-size:12px!important;font-size:min(13px,12.4cqw)!important;line-height:1.23!important;font-weight:600!important;color:var(--k-main)!important}
.fx-at .nm span{${HEAD}font-size:26px!important;line-height:1!important;padding-bottom:4px!important;color:var(--k-main)!important}
.fxm .fx-at button{padding:0 0 3px!important;margin:0!important}
.fx-pa{${HEAD}font-size:19px!important;letter-spacing:.3px!important}
.fx-pa.del{color:#b3261e!important}
.fx-pf input,.fx-pf textarea{${box('field')}${TEXT}padding:0 14px!important;font-size:18px!important;font-weight:500!important;color:#1c2733!important}
.fx-pf textarea{padding:12px 14px!important;line-height:1.35!important}
.fx-card .fx-mic{padding:0 0 3px!important}.fx-mic svg{width:26px!important;height:26px!important;margin:0!important;fill:none!important;stroke:currentColor!important;stroke-width:2!important;stroke-linecap:round!important}
.fxm .fx-mic.on{${box('act')}color:#fff!important}
.fx-mo span{${HEAD}font-size:25px!important;color:var(--k-main)!important}
.fx-mo button{background:none!important;border:0!important;padding:0!important;color:var(--k-main)!important}
.fx-cal i{${HEAD}font-size:14px!important}
.fxm .fx-cd{${TEXT}background:none!important;border:0!important;border-radius:0!important;padding:0!important;font-size:17px!important;font-weight:500!important;font-style:normal!important;letter-spacing:0!important;color:var(--k-main)!important}
.fxm .fx-cd.old{color:#8a97a5!important}
.fxm .fx-cd.now{text-decoration:underline!important;text-underline-offset:4px!important}
.fxm .fx-cd.on{background:var(--k-main)!important;color:#fff!important;clip-path:${CUT(6)}}
/* the PLAN page sideways on a phone: clear of the camera at either end */
body.planS #moBuild,body.dLon #moBuild{padding:14px max(16px,env(safe-area-inset-right,0px)) 24px max(16px,env(safe-area-inset-left,0px))!important}
`;

window.FCLook={theme,
  icon:c=>ico(c,''),ask,yes,tell,popup,
  setup(){ theme('#253d56','#406a96','#ecf3fb'); add('fcLookS',SETUP); },
  met(){ add('fcLook',MET+TOP); },
  full(){ add('fcLook',MET+FULL+TOP); },
  welcome(){ theme(WN,'#4f8fd6','#ecf1f8'); const gd='#2b5c39', W='#ffffff', we='#9fb6d0', set=(k,v)=>document.documentElement.style.setProperty('--k-'+k,v);
    set('bg',lines('#2f5178')); set('panel',shape(WP,WL,'',9)); set('act',shape(WN,'#4f8fd6','#1a3a60'));
    set('wmet',shape(W,W,we,9)); set('wsign',shape(W,W,we)); set('wopen',shape(WG,'#d6ecdc',gd)); set('wgreen',shape(WG,WG,gd)); set('wcard',shape(WP,WL,'#0b1826',9));
    add('fcLookW',WELCOME); }};
icons(); controls();
})();
