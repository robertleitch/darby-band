/* Field Commander: the look (cut corners, raised edges, slanted headings). Colors and lettering only; no timing or behavior lives here.
   Used by Met Only (Rehearsal.html), its BUILD screens (fc-met.js) and the opening screen (admin/index.html).
   Use: FCLook.met() once · FCLook.theme(main, second, panel) on every color theme change · FCLook.welcome() on the opening screen.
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
const TILE={st:['#ffffff',null],acc:['#e9f8ef','#2e9d6a'],dec:['#fbede6','#d47a3c'],stp:['#fbe9e7','#b3261e'],ci:['#fbe9e7','#b3261e'],loop:['#e3f4f4','#0f8a8a'],hold:['#eef0f2','#5d6773'],fol:['#f3eefc','#7b4fd6'],chain:['#e6edf5',null],up:['#e6effb','#3b6fb6'],mark:['#e8eef5',null]};
const keep=[]; // the drawings, decoded ahead of time so a button never blinks the first time it lights up
function theme(main,sec,panel){ const W='#ffffff', soft=mix(main,W,.68), line=mix(sec,W,.5), pale=mix(sec,W,.72);
  const v={act:shape(main,main,soft),sec:shape(sec,sec,mix(sec,'#000000',.35)),ch:shape(W,main,soft),chs:shape(W,main,'',5),acts:shape(main,main,'',5),x:shape(W,line,'',5),
    panel:shape(panel,line,'',9),field:shape(panel,line,''),box:shape(W,line,pale,8),card:shape(W,main,soft,9),mark:shape('#e8eef5',line,'',6),off:shape(W,line,''),
    go:shape('#2e8b57','#1c5e39','#1c5e39'),stop:shape('#b3261e','#7c1f18','#7c1f18'),tap:shape('#0f8a8a','#0a5c5c','#0a5c5c'),armed:shape('#0b6b6d','#9be3e4','#0a4a4c',7,3),del:shape(W,'#b3261e','#e3b7b3'),
    loopon:shape('#2e8b57','#1c5e39','#1c5e39'),
    actl:shape(main,main,soft,7,1.5,'','tl bl'),actr:shape(main,main,soft,7,1.5,'','tr br'),sheet:shape(panel,line,'',9,1.5,'','tl tr'),slot:shape(panel,main,'',7,1.5,'5 4')};
  for(const k in TILE){ const [f,l]=TILE[k]; v['t-'+k]=shape(f,l||(k==='chain'||k==='mark'?main:line),soft,7,1.5,k==='fol'?'4 3':'');
    v['on-'+k]=shape(f,sec,mix(sec,'#000000',.35),7,3); v['cue-'+k]=shape(f,'#e8a317','#a8730a',7,3); v['rm-'+k]=shape(f,'#2e8b57','#1c5e39',7,3); }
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

const MET=`
/* page */
body.metonly,#moBuild{background:var(--k-bg) 0 0/100% 100% no-repeat,linear-gradient(#f4f5f2,#e9eef3)!important}
body.metonly::after{${STRIPE('var(--k-main)','var(--k-second)')}}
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
#topBar #bGear,.fx-gear,.fbpmrow button,#nudgeBar button,#ulX,.fx-new{${box('act')}color:#fff!important}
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
.fx-gl{color:#5d6773!important;font-size:15px!important;letter-spacing:1px!important}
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
#rmStrip{${box('mark')}color:var(--k-main)!important}
#rmStrip span{${HEAD}font-size:17px!important;letter-spacing:.8px!important}
#rmStrip button{${box('chs')}color:var(--k-main)!important;font-size:15px!important;padding-bottom:0!important}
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
.wv .wlogo{box-shadow:0 0 0 1.5px ${WL}!important}
`;
window.FCLook={theme,
  met(){ add('fcLook',MET); },
  welcome(){ theme(WN,'#4f8fd6','#ecf1f8'); const gd='#2b5c39', W='#ffffff', we='#9fb6d0', set=(k,v)=>document.documentElement.style.setProperty('--k-'+k,v);
    set('bg',lines('#2f5178')); set('panel',shape(WP,WL,'',9)); set('act',shape(WN,'#4f8fd6','#1a3a60'));
    set('wmet',shape(W,W,we,9)); set('wsign',shape(W,W,we)); set('wopen',shape(WG,'#d6ecdc',gd)); set('wgreen',shape(WG,WG,gd)); set('wcard',shape(WP,WL,'#0b1826',9));
    add('fcLookW',WELCOME); }};
})();
