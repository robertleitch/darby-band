/* Field Commander · Metronome Only (free) with Blocks and Chains.
   One self-contained module so the main app can load the same engine later.
   Use: FCMet.mount(element, {onHome}) · FCMet.stop()
   The full app also passes voice (what its hold-to-talk button shows) and onVoice(button).
   Data is kept on this device (localStorage "fcmet.v1"). Item formats match Rehearsal.html:
   block {id,name,ts:[n,d],a,b,bars,crv}, chain {id,name,items:[{t:'ref',id}|{t:'loop'}|{t:'stop',n}|{t:'hold',n,sec}|{t:'div',name}|{t:'chain',id}]} */
(function(){
'use strict';
const KEY='fcmet.v1';
const TSL=['2/4','3/4','4/4','5/4','6/8','7/8','9/8','12/8'];
const ICON={
 run:'<svg viewBox="0 0 24 24" width="16" height="16"><path d="M6 4l14 8-14 8z" fill="currentColor"/></svg>',
 build:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M3.5 20.5l1.1-4.4L16.3 4.4a2.1 2.1 0 0 1 3 0l.3.3a2.1 2.1 0 0 1 0 3L7.9 19.4z"/><path d="M14.3 6.4l3.3 3.3"/></svg>',
 blocks:'<svg viewBox="0 0 24 24" class="fx-ic"><rect x="2.5" y="5" width="8.5" height="14" rx="2"/><rect x="13" y="5" width="8.5" height="14" rx="2"/><path d="M2.5 12h8.5M13 12h8.5"/></svg>',
 chains:'<svg viewBox="0 0 24 24" class="fx-ic"><rect x="2.5" y="8" width="11" height="8" rx="4"/><rect x="10.5" y="8" width="11" height="8" rx="4"/></svg>',
 ret:'<svg viewBox="0 0 24 24" class="fx-ic"><path d="M9 5L4 10l5 5M4 10h10a5.5 5.5 0 0 1 0 11h-3"/></svg>',
 plan:'<svg viewBox="0 0 24 24" class="fx-ic"><path d="M10 6h11M10 12h11M10 18h11M3 6l1.4 1.4L7 4.8M3 12l1.4 1.4L7 10.8M3 18l1.4 1.4L7 16.8"/></svg>',
 sort:'<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 3l7 7.5H5z M12 21l-7-7.5h14z" fill="#1c2733"/></svg>',
 up:'<svg viewBox="0 0 10 7" width="11" height="8"><path d="M1 6 L5 2 L9 6" fill="none" stroke="currentColor" stroke-width="2"/></svg>'};
/* icons on the popup buttons (Edit, Duplicate, Share, Delete ...): 22px, left of the label */
const BI=(sv=>({
 edit:sv('<path d="M3.5 20.5l1.1-4.4L16.3 4.4a2.1 2.1 0 0 1 3 0l.3.3a2.1 2.1 0 0 1 0 3L7.9 19.4z"/><path d="M14.3 6.4l3.3 3.3"/>'),
 dup:sv('<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5v-3a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/>'),
 share:sv('<path d="M12 15V3M7.5 7L12 2.8 16.5 7"/><path d="M8 11H5.5v10h13V11H16"/>'),
 del:sv('<path d="M4 6.5h16M9 6.5V3.5h6v3M6 6.5l1 14h10l1-14M10 10.5v6M14 10.5v6"/>'),
 plus:sv('<path d="M12 5v14M5 12h14"/>'),
 link:sv('<path d="M10 14a4 4 0 0 0 5.7 0l3.6-3.6a4 4 0 0 0-5.7-5.7L12 6.3"/><path d="M14 10a4 4 0 0 0-5.7 0l-3.6 3.6a4 4 0 0 0 5.7 5.7L12 17.7"/>'),
 qr:sv('<path d="M3.5 3.5h6.5v6.5H3.5zM14 3.5h6.5v6.5H14zM3.5 14h6.5v6.5H3.5zM14 14h2.5v2.5H14zM20.5 14v2.5M17.5 20.5h3v-1M14 20.5v-.5"/>'),
 cal:sv('<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 2.8v4M16 2.8v4"/>'),
 paste:sv('<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5a3 3 0 0 1 6 0V7H9zM9 12h6M9 16h4"/>')}))(v=>`<svg class="bi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${v}</svg>`);
const PRE={
 loop:{n:'Loop',sym:'∞',c:'#0f8a8a',bg:'#e3f4f4',sub:'until tap'},
 stop:{n:'Stop',sym:'■',c:'#b3261e',bg:'#fbe9e7',sub:'then count-off'},
 hold:{n:'Hold',sym:'‖',c:'#5d6773',bg:'#eef0f2',sub:'tap or seconds'},
 div:{n:'Marker',sym:'⚑',c:'#253d56',bg:'#e8eef5',sub:'section label'}};
const STRIP={'':'#9fb0c3',up:'#3b6fb6',dn:'#d47a3c',stop:'#b3261e',loop:'#0f8a8a',hold:'#5d6773'};

/* ---------------- data ---------------- */
let DB=null;
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function seed(){let t=Date.now()-100000;const b=(id,name,ts,a,bb,bars)=>({id,name,ts,a,b:bb,bars,crv:'lin',created:t++});
 const blocks=[b('b_wu','Warm-up',[4,4],96,96,8),b('b_s100','Steady 100',[4,4],100,100,4),b('b_s120','Steady 120',[4,4],120,120,4),b('b_s140','Steady 140',[4,4],140,140,4),
  b('b_68','6/8 groove',[6,8],120,120,8),b('b_68s','6/8 groove',[6,8],120,120,2),b('b_p120','Push to 120',[4,4],100,120,4),b('b_p140','Push to 140',[4,4],120,140,8),b('b_set','Settle',[4,4],144,110,4)];
 const r=id=>({t:'ref',id});
 const chains=[
  {id:'c_fr',name:'Full Rehearsal',created:t++,items:[{t:'div',name:'Part 1 · Warm-up'},r('b_wu'),{t:'loop'},{t:'stop',n:4},{t:'div',name:'Part 2'},r('b_p140'),r('b_s140'),{t:'div',name:'Part 3'},r('b_68'),r('b_68s'),r('b_set'),{t:'hold',n:2,sec:0},r('b_wu')]},
  {id:'c_dw',name:'Double Warm-up',created:t++,items:[{t:'chain',id:'c_wu'},{t:'chain',id:'c_wu'}]},
  {id:'c_wu',name:'Warm-up',created:t++,items:[r('b_s100'),r('b_p120'),r('b_s120')]}];
 return {v:1,blocks,chains,slots:['c_wu','c_fr',null,null],bpm:120,ts:'4/4',mode:'run',tab:'blocks',sortB:'created',sortC:'created',loaded:null}}
function load(){try{DB=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){DB=null}
 if(!DB||!Array.isArray(DB.blocks)||!Array.isArray(DB.chains))DB=seed();
 if(!Array.isArray(DB.slots))DB.slots=[null,null,null,null];}
function save(){if(opts.store){try{localStorage.setItem(KEY+'.ui',JSON.stringify({sortB:DB.sortB,sortC:DB.sortC,tab:DB.tab}))}catch(e){}try{opts.store.save()}catch(e){console.warn(e)}return}
 try{localStorage.setItem(KEY,JSON.stringify(DB))}catch(e){}}
/* main app mode: Blocks and Chains are the main app's own lists (same objects), only the screen comes from here */
function loadStore(){let ui={};try{ui=JSON.parse(localStorage.getItem(KEY+'.ui')||'{}')||{}}catch(e){}
 DB={v:1,blocks:opts.store.blocks,chains:opts.store.chains,slots:[],bpm:120,ts:'4/4',mode:'build',tab:(opts.tab||ui.tab)==='blocks'?'blocks':'chains',sortB:ui.sortB||'created',sortC:ui.sortC||'created',loaded:null}}
const blk=id=>DB.blocks.find(x=>x.id===id);
const chn=id=>DB.chains.find(x=>x.id===id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kindOf=b=>b.b>b.a?'up':b.b<b.a?'dn':'';
const tempoTxt=b=>b.a===b.b?String(b.a):`${b.a}${b.b>b.a?'↗':'↘'}${b.b}`;
function flat(items,seen){seen=seen||new Set();const out=[];
 items.forEach((it,top)=>{if(it.t==='chain'){const c=chn(it.id);if(!c||seen.has(c.id))return;seen.add(c.id);flat(c.items,seen).forEach(x=>out.push({it:x.it,top}));seen.delete(c.id);return}out.push({it,top})});return out}
function has(aId,bId,seen){if(aId===bId)return true;seen=seen||new Set();if(seen.has(aId))return false;seen.add(aId);const a=chn(aId);return !!a&&a.items.some(it=>it.t==='chain'&&has(it.id,bId,seen))}
const CRV={lin:t=>t,late:t=>t*t,early:t=>1-(1-t)*(1-t),s:t=>(1-Math.cos(Math.PI*t))/2};
function resolve(items){let prev={bpm:DB.bpm||120,ts:[4,4]};const segs=items.map(it=>{
  if(it.t==='ref'){const b=blk(it.id);if(!b)return{k:'skip'};prev={bpm:b.b,ts:[...b.ts]};return{k:'play',ts:[...b.ts],a:b.a,b:b.b,bars:b.bars,crv:b.crv||'lin'}}
  if(it.t==='loop')return{k:'loop',ts:[...prev.ts],a:prev.bpm,b:prev.bpm,bars:1};
  if(it.t==='follow')return{k:'play',ts:[...prev.ts],a:prev.bpm,b:prev.bpm,bars:it.bars||1,crv:'lin'};
  if(it.t==='hold')return{k:'wait',n:it.n||0,sec:it.sec||0,hold:1};
  if(it.t==='stop')return{k:'wait',n:it.n==null?4:it.n,stop:1};
  if(it.t==='div')return{k:'div'};return{k:'skip'}});
 segs.forEach((s,i)=>{if(s.k!=='wait')return;let nx=null;for(let j=i+1;j<segs.length;j++){if(segs[j].k==='play'||segs[j].k==='loop'){nx=segs[j];break}if(segs[j].k==='wait')break}
  if(!nx)for(let j=i-1;j>=0;j--)if(segs[j].k==='play'||segs[j].k==='loop'){nx={ts:segs[j].ts,a:segs[j].b};break}
  s.ts=nx?[...nx.ts]:[4,4];s.a=nx?nx.a:(DB.bpm||120)});return segs}
const span=(bpm,ts)=>60/bpm*4/ts[1];
function tempoAt(s,bar,beat){if(s.a===s.b)return s.a;const n=s.ts[0],T=s.bars*n,f=T>1?(bar*n+beat)/(T-1):1;return s.a+(s.b-s.a)*(CRV[s.crv]||CRV.lin)(Math.max(0,Math.min(1,f)))}
function dur(s){if(s.k==='wait')return(s.sec||0)+(s.n?s.n*span(s.a,s.ts):0);
 if(s.k==='play'||s.k==='loop'){let t=0;for(let b=0;b<s.bars;b++)for(let k=0;k<s.ts[0];k++)t+=span(tempoAt(s,b,k),s.ts);return t}return 0}
function itemKind(it,seg){if(it.t==='ref'){const b=blk(it.id);return b?kindOf(b):''}return it.t==='stop'?'stop':it.t==='loop'?'loop':it.t==='hold'?'hold':''}
function info(c){const f=flat(c.items),segs=resolve(f.map(x=>x.it));let n=0,t=0,wait=false;const kinds=[];
 f.forEach((x,i)=>{if(x.it.t==='div')return;n++;t+=dur(segs[i]);kinds.push(itemKind(x.it));if(/loop|stop|hold/.test(x.it.t))wait=true});return{n,t,wait,kinds,f,segs}}
const fmt=t=>`${Math.floor(t/60)}:${String(Math.round(t%60)).padStart(2,'0')}`;
const strip=kinds=>`<div class="fx-strip">${(kinds.length?kinds:['']).slice(0,24).map(k=>`<i style="background:${STRIP[k]||STRIP['']}"></i>`).join('')}</div>`;

/* ---------------- styles ---------------- */
const CSS=`
.fxm{--main:#253d56;--line:#cfdcec;--panel:#eaf1fa;--text:#1c2733;--muted:#5d6773;--go:#2e8b57;--red:#b3261e;--up:#3b6fb6;--dn:#d47a3c;
 position:relative;height:100%;width:100%;overflow:hidden;background:#f4f5f2;color:var(--text);font-family:Inter,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
 display:flex;flex-direction:column;gap:8px;padding:12px 12px calc(34px + env(safe-area-inset-bottom,0px));box-sizing:border-box;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.fxm *{box-sizing:border-box}
.fxm input,.fxm textarea{user-select:text;-webkit-user-select:text}
.fxm input::placeholder,.fxm textarea::placeholder{color:#8a9bb0}
.fx-edb .btns .fx-cv{display:flex;justify-content:center;gap:6px}
.fx-edb .btns .fx-cv button{flex:none;width:28px!important;height:28px!important;padding:0!important;border-radius:6px!important;border:1px solid var(--main)!important;background:#fff!important;color:var(--main)!important;display:flex;align-items:center;justify-content:center}
.fx-edb .btns .fx-cv button.on{background:var(--main)!important;color:#fff!important}
.fx-ed b[data-v]{cursor:pointer}
.fx-kp-ov{position:absolute;inset:0;z-index:80;background:rgba(28,39,51,.45);display:flex;align-items:center;justify-content:center;padding:20px}
.fx-kp{width:100%;max-width:300px;background:#fff;border:1px solid var(--main);border-radius:8px;padding:14px;box-shadow:0 10px 30px rgba(0,0,0,.25)}
.fx-kp .lab{text-align:center;font-size:12px;font-weight:800;letter-spacing:2px;color:#3d658f}
.fx-kp .val{height:64px;margin:8px 0 4px;border:1px solid var(--main);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:44px;font-weight:800;color:var(--text)}
.fx-kp .val i{display:inline-block;width:3px;height:40px;background:#4f8fd6;margin-left:4px}
.fx-kp .rng{text-align:center;font-size:12px;font-weight:600;color:var(--muted);margin-bottom:10px}
.fx-kp .g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.fx-kp .g button{height:52px!important;border-radius:8px!important;border:1px solid var(--main)!important;background:#fff!important;color:var(--main)!important;font-size:24px!important;font-weight:700!important;padding:0!important}
.fx-kp .g button.dk{background:var(--main)!important;color:#fff!important;font-size:20px!important}
.fx-kp .r{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.fx-kp .r button{height:48px!important;border-radius:8px!important;font-size:17px!important;font-weight:700!important;border:1px solid var(--main)!important;padding:0!important}
.fx-kp .r .cn{background:#fff!important;color:var(--main)!important}.fx-kp .r .ok{background:var(--main)!important;color:#fff!important}
.fxm button.on{outline:0!important}
.fxm button{font:inherit;font-weight:700;font-size:14px;letter-spacing:1px;height:44px;border-radius:8px;white-space:nowrap;cursor:pointer;padding:0 10px;margin:0}
.fx-act{background:var(--main);color:#fff;border:1px solid var(--main)}
.fx-ch{background:#fff;color:var(--main);border:1px solid var(--main)}.fx-ch.on{background:var(--main);color:#fff}
.fx-top{display:flex;gap:8px;align-items:center;flex:none}
.fx-sw{display:flex;width:152px;border:1px solid var(--main);border-radius:6px;overflow:hidden;flex:none}
.fx-sw button{flex:1 1 0;justify-content:center;padding:0 4px!important}.fx-sw button svg{width:18px;height:18px}
.fx-sw button{border:0;border-radius:0;padding:0 9px;height:42px;font-size:12px;letter-spacing:.6px;display:flex;align-items:center;gap:6px;background:#fff;color:var(--main)}
.fx-sw button.on{background:var(--main);color:#fff}
.fx-planb,.fx-ret{display:flex;align-items:center;justify-content:center;gap:6px}.fx-planb{flex:1 1 0;min-width:0}.fx-ret{flex:0 0 150px}
.fx-gear{width:44px;flex:none;font-size:20px!important;padding:0!important;letter-spacing:0!important}
.fx-fc{flex:1 1 auto;margin-left:auto;display:flex;align-items:center;gap:6px;background:#fff;color:var(--main);border:1px solid var(--main);padding:0 8px 0 5px!important;font-size:13px!important;letter-spacing:0!important;font-weight:800!important;min-width:0;overflow:hidden}
.fx-fc img{width:28px;height:28px;border-radius:6px;flex:none}
.fx-voice{flex:1 1 auto;min-width:0;display:flex;align-items:center;justify-content:center;touch-action:none}
.fx-ic{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.fx-tabs{display:flex;gap:8px;flex:none}.fx-tabs button{flex:1;font-size:13px;display:flex;align-items:center;justify-content:center;gap:6px;padding:0 4px}
.fx-panel{flex:1;min-height:0;background:var(--panel);border:1px solid var(--line);border-radius:12px;display:flex;flex-direction:column;padding:10px;gap:8px;position:relative}
.fx-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;flex:none;min-height:44px}
.fx-hl{display:flex;align-items:center;gap:10px;min-width:0}
.fx-hl .fx-ic{width:28px;height:28px;color:var(--main)}
.fx-ttl{font-size:22px;font-weight:800;color:var(--main);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fx-sum{font-size:13px;color:var(--muted);font-weight:600;white-space:nowrap}
.fx-sortb{width:34px!important;height:34px!important;padding:0!important;border:1px solid var(--line)!important;border-radius:8px;background:#f4f6f9;display:flex;align-items:center;justify-content:center;flex:none}
.fx-new{padding:0 14px!important}
.fx-scroll{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;margin:0 -10px -10px;padding:2px 10px 34px;-webkit-overflow-scrolling:touch;
 -webkit-mask-image:linear-gradient(#000 calc(100% - 30px),transparent);mask-image:linear-gradient(#000 calc(100% - 30px),transparent)}
.fx-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;width:100%}
@media (min-width:1000px){.fx-scroll>.fx-grid{grid-template-columns:repeat(auto-fill,minmax(130px,1fr))}}   /* a wide window: more tiles across, not bigger ones */
.fx-gh{display:flex;justify-content:space-between;align-items:center;min-height:20px}.fxm .fx-gh .fx-day{flex:none;width:auto!important;height:32px!important;min-height:0!important;padding:0 12px 3px!important;font-size:15px!important;display:flex;align-items:center;gap:6px}.fxm .fx-gh .fx-day svg{width:16px;height:16px;margin:0}
.fx-gl{grid-column:1/-1;font-size:11px;font-weight:800;letter-spacing:2px;color:var(--muted);margin:6px 0 0}
.fx-t{position:relative;aspect-ratio:1;border-radius:12px;border:1px solid var(--line);background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:1px;padding:3px;min-width:0;cursor:pointer;color:var(--text)}
.fx-t b{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.fx-t span{font-size:17px;font-weight:700;line-height:1.1;white-space:nowrap}
.fx-t small{font-size:9px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.fx-t em{position:absolute;top:3px;left:6px;font-style:normal;font-size:9px;font-weight:700;color:var(--muted)}
.fx-t .ck{position:absolute;top:3px;left:0;right:0;font-size:10px;color:var(--main);font-weight:800}
.fx-t.up{background:#e6effb;border-color:var(--up)}.fx-t.up span{color:#2a5ea8}
.fx-t.dn{background:#fbede6;border-color:var(--dn)}.fx-t.dn span{color:#b4582a}
.fx-t.pk{border:2px solid var(--main)}
.fx-t.chain{border-color:var(--main);gap:2px}.fx-t.chain b{white-space:normal;line-height:1.15;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.fx-t.chain .fx-ic{width:18px;height:18px;color:var(--main)}.fx-t.chain .fx-strip{width:80%;height:6px;gap:2px}
.fx-t.off{opacity:.45;cursor:default}
.fx-t.plus{border:1px solid var(--main);color:var(--main)}.fx-t.plus span{font-size:30px;color:var(--main)}.fx-t.plus small{color:var(--main);font-weight:800;letter-spacing:1px;font-size:10px}
.fx-t.slot{border:2px dashed var(--main);background:#f4f7fb;color:var(--main);cursor:default}.fx-t.slot span{font-size:24px;line-height:1}.fx-t.slot small{color:var(--main);font-weight:800;letter-spacing:1px;margin-top:3px}
.fx-mk{grid-column:1/-1;display:flex;align-items:center;gap:8px;height:32px;padding:0 10px;border:1px solid var(--main);background:#e8eef5;border-radius:8px;color:var(--main);font-weight:800;font-size:13px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fx-lit{position:relative;z-index:60;box-shadow:0 0 0 3px #fff;border:2px solid var(--main)!important}
.fx-drag{opacity:.35}
.fx-ghost{position:absolute;z-index:80;pointer-events:none;opacity:.9;transform:scale(1.06);box-shadow:0 8px 20px rgba(0,0,0,.25)}
.fx-ins{position:absolute;z-index:79;background:var(--main);border-radius:2px;pointer-events:none}
.fx-cards{display:flex;flex-direction:column;gap:8px}
.fx-cc{display:flex;flex-direction:column;gap:6px;background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px 12px;cursor:pointer;text-align:left;color:var(--text)}
.fx-cc .r1{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.fx-cc b{font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fx-cc small{font-size:12px;color:var(--muted);font-weight:600;white-space:nowrap}
.fx-cc.pk{border:2px solid var(--main)}
.fx-kid{margin-left:26px}.fx-ar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:-1px}.fx-ar small{min-width:0;overflow:hidden;text-overflow:ellipsis}.fx-ar .fx-am{flex:none;display:flex;align-items:center}.fx-cc.fx-sg{gap:3px}.fx-sg .r1{align-items:center}.fx-sg .r1 b{flex:1;min-width:0}.fx-sg .r1 .fx-ic{width:20px;height:20px;flex:none;color:var(--main)}
.fx-pt{display:flex;gap:4px;margin:5px 2px 0}.fx-pt i{height:20px;min-width:0;transform:skewX(-18deg);background:#dbe6f2;display:flex;align-items:center;justify-content:center}
.fx-strip{display:flex;gap:3px;height:10px}.fx-strip i{flex:1;border-radius:3px}
.fx-go{flex:none;width:100%;height:56px!important;background:var(--go);color:#fff;border:1px solid var(--go);font-size:17px!important;letter-spacing:3px!important;display:flex;align-items:center;justify-content:center;gap:10px}
.fx-go.on{background:var(--main);border-color:var(--main)}
.fx-go svg{width:22px;height:22px}
.fx-cc.fx-pl{flex-direction:row;align-items:center;gap:0;flex:none;cursor:default}
.fx-pl p{flex:1;min-width:0;margin:0;padding:6px 4px;font-size:16px;line-height:1.3;font-weight:500;overflow-wrap:anywhere;text-wrap:balance;max-height:22vh;overflow-y:auto}
.fx-psw{margin-left:auto}
.fx-cc.fx-fd{flex:none;cursor:default}
.fx-fdh{display:flex;align-items:center;justify-content:space-between;gap:10px;height:46px;padding:0 14px 3px;box-sizing:border-box;cursor:pointer}
.fx-fdh span{display:flex;align-items:center;gap:8px;flex:none;font-size:13px;font-weight:500;color:#5d6773;white-space:nowrap}
.cv{width:16px;height:16px;color:var(--main);display:block}
/* iPhones enlarge a line of words in a wide box on their own (16px came out as 23): off here */
.fx-pi,.fx-pl,.fx-say{-webkit-text-size-adjust:100%;text-size-adjust:100%}
.fx-pi{display:flex;align-items:center;border-top:1.5px solid #e3ebf5;min-height:46px}
.fx-pi .ck{flex:none;align-self:stretch;width:54px;display:grid;place-items:center;cursor:pointer}
.fx-pi .ck svg{width:28px;height:28px;display:block;color:var(--main)}
.fx-pi .tx{flex:1;min-width:0;padding-right:10px}.fx-pi p{margin:0;padding:9px 0;font-size:16px;line-height:1.3;font-weight:500;overflow-wrap:anywhere;cursor:pointer}
.fx-pi p:has(+.fx-k){padding-bottom:2px}.fx-k{display:flex;flex-wrap:wrap;gap:0 11px;padding-bottom:10px;font-size:10.5px;line-height:1.3;font-weight:500;text-transform:uppercase;color:var(--k-second,#406a96);cursor:pointer}
.fx-pi.dn p{text-decoration:line-through;opacity:.5}.fx-pi.dn .fx-k{opacity:.5}
.fx-tag{flex:none;margin-right:14px;color:#fff}
.fx-tie{position:relative;flex:none;display:flex;align-items:center;justify-content:center;min-width:52px;height:36px!important;margin:0 14px 0 0!important}.fx-tie::after{content:'';position:absolute;inset:-5px -14px -5px -8px}
.fx-kws{display:flex;flex-wrap:wrap;gap:8px;flex:0 1 auto;min-height:44px;overflow-y:auto}.fx-kws button{flex:none;height:44px;max-width:100%;overflow:hidden;text-overflow:ellipsis}.fx-kws input{flex:1 1 130px;min-width:0;height:44px;box-sizing:border-box}
.fx-bks{padding:12px;box-sizing:border-box;border-top:1.5px solid #e3ebf5}
.fx-bks{grid-template-columns:repeat(3,minmax(0,1fr))}
.fx-ts{container-type:inline-size;padding:17px 0 9px;gap:0;justify-content:space-evenly}.fx-ts b{display:flex;align-items:center;gap:4px}.fx-ts b svg{width:14px;height:11px;flex:none;fill:none;stroke:currentColor;stroke-width:3;position:relative;top:1px}
.fx-ts .ts{position:absolute;left:8px;top:5px}.fx-ts .ms{border:1.5px solid var(--main);background:#fff;padding:0 3px}.fx-ts .bc{overflow:visible}
@media (max-width:430px){.fx-bks{padding:8px 6px}.fx-bks .fx-ts{padding:14px 0 6px}.fx-bks .ts{left:7px;top:4px}}@media (min-width:500px){.fx-bks{grid-template-columns:repeat(4,minmax(0,1fr))}}
.fx-at{display:flex;align-items:center;gap:14px}.fx-at[hidden]{display:none}.fx-at .fx-ts{flex:none;width:107px;box-sizing:border-box}.fx-at .nm{flex:1;min-width:0;display:flex;align-items:center;gap:9px;color:var(--main)}.fx-at .nm .fx-ic{width:28px;height:28px;flex:none}.fx-at .nm span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fx-at button{flex:none;width:52px;height:44px;display:grid;place-items:center}.fx-at button svg{width:15px;height:15px}
.fx-pa{display:flex;align-items:center;gap:16px;border-top:1.5px solid #e3ebf5;height:46px;padding-left:16px;color:var(--main);cursor:pointer}.fx-pa .bi{width:22px;height:22px}
.fx-pf{display:flex;gap:10px}.fx-pf input,.fx-pf textarea{flex:1;min-width:0;height:56px;box-sizing:border-box}.fx-pf textarea{height:min(240px,32vh);resize:none;outline:0}
.fx-pf .fx-mic{flex:none;width:56px!important;display:grid;place-items:center;touch-action:none}
.fx-say{font-size:14px;line-height:1.35;color:#b3261e}
.fx-mo{display:flex;align-items:center;justify-content:space-between}.fx-mo button{width:44px;height:40px;display:grid;place-items:center}.fx-mo .cv{width:20px;height:20px}
.fx-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center}
.fx-cal i{height:18px;line-height:18px;color:#5d6773}.fx-cal span,.fx-cal button{height:40px;min-width:0}
@media (max-height:700px){.fx-cal{gap:2px}.fx-cal span,.fx-cal button{height:36px}}
.fx-dh{flex:none}.fx-card .fx-pks{margin:0 -6px;padding:2px 6px 22px}
.fx-card button[disabled]{opacity:.4;cursor:default}
/* a phone held sideways: the item and No day on the left, the month on the right */
@media (max-height:500px) and (orientation:landscape){.fx-card.fx-two{max-width:560px;display:grid;grid-template-columns:1fr 1fr;height:max-content;max-height:none;flex:none;padding:14px 20px;gap:8px 10px}.fx-card.fx-two .big{height:48px!important}.fx-two>.fx-cc{grid-column:1/-1}.fx-card.fx-itp{max-width:560px;display:grid;grid-template-columns:1fr 1fr}.fx-itp>.fx-pl,.fx-itp>#pX:nth-child(even){grid-column:1/-1}
.fx-cal span,.fx-cal button{height:min(38px,calc((100vh - 190px)/6))}
.fx-calp:not(.solo){max-width:680px;display:grid;grid-template-columns:230px 1fr;grid-template-rows:auto auto 1fr;gap:6px 20px;align-items:start}
.fx-calp>.fx-pl{grid-column:1;grid-row:1/3}.fx-calp:not(.solo)>.fx-mo{grid-column:2;grid-row:1}.fx-calp:not(.solo)>.fx-cal{grid-column:2;grid-row:2/4}.fx-calp>#cN{grid-column:1;grid-row:3;align-self:end}}
.fx-empty{color:var(--muted);font-size:14px;text-align:center;padding:30px 10px}
/* run view */
.fx-metp{align-items:center;justify-content:space-between}
.fx-st{width:100%;text-align:center;font-size:12px;font-weight:700;color:var(--main);letter-spacing:.5px;min-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:none}
.fx-dial{position:relative;width:240px;height:240px;border-radius:50%;background:radial-gradient(circle at 50% 30%,#80aedc,#5b8cc0 55%,#3d6a9c);box-shadow:0 10px 26px rgba(37,61,86,.35);touch-action:none;cursor:grab;margin:auto 0;flex:none}
.fx-tk{position:absolute;inset:0;pointer-events:none}
.fx-tk i{position:absolute;left:50%;top:50%;width:3px;height:4.5%;margin-left:-1.5px;background:#ffffff99;border-radius:2px;transform-origin:50% 0}
.fx-tk i.tm{height:6%;width:4px;margin-left:-2px;background:#fff}
.fx-knob{position:absolute;width:13%;aspect-ratio:1;border-radius:50%;pointer-events:none;background:radial-gradient(circle at 50% 62%,#fff 0%,#f1f4f8 55%,#d9e1ea 100%);box-shadow:inset 0 5px 9px rgba(0,0,0,.45),inset 0 -3px 4px rgba(255,255,255,.95),0 1px 1px rgba(255,255,255,.35)}
.fx-cen{position:absolute;inset:29%;pointer-events:none;border-radius:50%;background:#2c3d4e;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:background .08s}
.fx-cen b{font-size:calc(var(--dz,240px)*.17);line-height:1;font-weight:800}.fx-cen span{font-size:12px;color:#c9d6e3;margin-top:4px}
.fx-cen.beat{background:#3f5d7c}.fx-cen.one{background:#e8a317}.fx-cen.one span{color:#fff}
.fx-ctl{width:100%;display:flex;flex-direction:column;gap:8px;flex:none}
.fx-row{display:flex;gap:8px;width:100%}.fx-row button{flex:1;font-size:16px;padding:0}
.fx-ts{display:flex;gap:6px;width:100%;align-items:center}
.fx-ts .ar{flex:none;width:32px;padding:0;font-size:18px}
.fx-tsl{flex:1;display:flex;gap:6px;overflow-x:auto;scroll-behavior:smooth;scrollbar-width:none}.fx-tsl::-webkit-scrollbar{display:none}
.fx-tsl button{flex:0 0 64px;font-size:16px;padding:0}
.fx-tsl.dim{opacity:.5}
.fx-drawer{flex:none;width:100%;height:32px!important;background:var(--main);color:#fff;border:1px solid var(--main);font-size:12px!important;letter-spacing:2px!important;display:flex;align-items:center;justify-content:center;gap:10px;overflow:hidden}
.fx-drawer .fx-ic{width:20px;height:20px}
.fx-drawer em{font-style:normal;letter-spacing:.5px;text-transform:none;font-weight:700;overflow:hidden;text-overflow:ellipsis}
.fx-beats{display:flex;gap:8px;flex:none}
.fx-beats i{flex:1;min-width:0;height:52px;border:1px solid var(--line);background:#fff;border-radius:12px;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:22px;font-weight:700;color:#9fb0c3}
.fx-beats.many{gap:4px}.fx-beats.many i{font-size:15px;border-radius:8px}
.fx-beats i.on{background:var(--main);border-color:var(--main);color:#fff}.fx-beats i.on.one{background:#e8a317;border-color:#e8a317}
/* popups */
.fx-ov{position:absolute;inset:0;z-index:50;background:rgba(28,39,51,.45);display:flex;justify-content:center;padding:14px 20px 20px;align-items:center}
.fx-ov.top{align-items:flex-start;padding-top:calc(14px + var(--sat,0px))}.fx-ov.bot{align-items:flex-end;padding-bottom:40px}
.fx-card{position:relative;z-index:70;background:#fff;border-radius:12px;padding:20px;width:100%;max-width:360px;box-shadow:0 12px 32px rgba(0,0,0,.25);display:flex;flex-direction:column;gap:10px;max-height:100%}
.fx-card.wide{max-width:none;padding:14px}
@media (min-width:1000px){.fx-card.wide{max-width:520px}}   /* a wide window: popups keep their size, so they fit on the screen */
.fx-card .big .bi{width:22px;height:22px;vertical-align:-3px;margin-right:6px}
.fx-from{text-align:center;line-height:1.15!important;white-space:normal!important;margin:0 0 4px;overflow-wrap:anywhere}
.fx-qr{background:#fff;padding:12px 0 4px}.fx-qr svg{display:block;width:100%;height:auto}
.fx-card .big{height:56px!important;width:100%;font-size:18px!important;letter-spacing:.5px!important;font-weight:800!important}
.fx-card .del{background:#fff;color:var(--red);border:1px solid var(--red)}
.fx-card .yes{background:var(--red);color:#fff;border:1px solid var(--red)}
.fx-card .fx-t.hero{width:56%;align-self:center;gap:6px;cursor:default}
.fx-card .fx-t.hero b{font-size:17px}.fx-card .fx-t.hero span{font-size:30px}.fx-card .fx-t.hero small{font-size:13px}.fx-card .fx-t.hero em{font-size:13px;top:8px;left:12px}
.fx-card .fx-t.hero.chain .fx-ic{width:30px;height:30px}
.fx-card .fx-mk.hero{cursor:default}
.fx-nm{display:flex;align-items:center;gap:12px;height:56px;border:1px solid var(--main);border-radius:8px;padding:0 14px}
.fx-nm span{font-size:22px;color:var(--main)}.fx-nm .fx-ic{width:26px;height:26px;color:var(--main)}
.fx-nm input{flex:1;min-width:0;border:0;outline:0;font:inherit;font-size:22px;font-weight:700;color:var(--text);background:transparent}
.fx-seg{display:flex;border:1px solid var(--main);border-radius:6px;overflow:hidden;width:100%;flex:none}
.fx-seg button{flex:1;height:32px!important;border:0;border-radius:0!important;background:#fff;color:var(--main);font-size:12px!important;letter-spacing:1px}
.fx-seg button.on{background:var(--main);color:#fff}
.fx-addbody{flex:1;min-height:0;overflow-y:auto;margin:0 -14px -14px;padding:0 14px 14px}
.fx-sep{border-top:1px solid var(--line);margin:0 -14px}
.fx-insb{height:44px!important;width:100%;letter-spacing:1px!important;font-weight:800!important;font-size:15px!important}
.fx-insb[disabled]{background:#fff;color:#9fb0c3;border:1px solid var(--line);cursor:default}
/* block editor */
.fx-ed{gap:10px;padding:14px}
.fx-ed .in{border:1px solid var(--line);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:10px}
.fx-lab{font-size:12px;font-weight:800;letter-spacing:2px;color:#3d658f}
.fx-name{display:flex;align-items:center;gap:12px}
.fx-name input{flex:1;min-width:0;height:44px;border:1px solid var(--line);border-radius:8px;background:#ecf3fb;padding:0 14px;font:inherit;font-size:20px;font-weight:600;color:var(--text);outline:0}
.fx-mtr{display:flex;gap:6px;align-items:center}
.fx-mtr .ar{flex:none;width:32px;height:52px!important;padding:0;font-size:18px}
.fx-mtrl{flex:1;display:flex;gap:6px;overflow-x:auto;scroll-behavior:smooth;scrollbar-width:none}.fx-mtrl::-webkit-scrollbar{display:none}
.fx-mtrl button{flex:0 0 calc((100% - 12px)/3.2);height:52px!important;font-size:24px!important;padding:0;border-radius:6px!important}
.fx-box{border:1px solid var(--line);border-radius:12px;padding:10px;display:flex;flex-direction:column;align-items:center;gap:6px;position:relative}
.fx-tbox{height:178px;justify-content:center}
.fx-stp{display:flex;align-items:center;justify-content:space-between;width:100%;gap:8px}
.fx-stp button{width:56px!important;height:56px!important;padding:0!important;border-radius:6px!important;font-size:28px!important;flex:none}
.fx-stp b{flex:1;text-align:center;font-size:48px;font-weight:800;line-height:1}
.fx-two{display:flex;gap:10px;width:100%;height:178px}
.fx-two .fx-box{flex:1;justify-content:center}
.fx-two .fx-box b{font-size:44px;font-weight:800;line-height:1.1}
.fx-two .pm{display:flex;gap:8px}
.fx-two .pm button{width:56px!important;height:56px!important;padding:0!important;border-radius:6px!important;font-size:28px!important}
.fx-x{position:absolute;top:6px;right:6px;width:28px!important;height:28px!important;padding:0!important;border:1px solid var(--line)!important;background:#fff!important;color:var(--muted)!important;border-radius:6px!important;font-size:16px!important;letter-spacing:0!important}
.fx-addon{height:28px!important;padding:0 12px!important;border-radius:6px!important;font-size:11px!important;letter-spacing:1.5px!important;font-weight:800!important}
.fx-edb{display:flex;gap:12px;align-items:center}
.fx-edb .fx-t{flex:none;width:30%;cursor:default;box-shadow:0 2px 6px rgba(37,61,86,.12)}
.fx-edb .fx-t b{font-size:12px}.fx-edb .fx-t span{font-size:18px}.fx-edb .fx-t small{font-size:10px}
.fx-edb .btns{flex:1;display:flex;flex-direction:column;gap:8px}
.fx-edb .btns button{width:100%;height:44px!important;font-size:18px!important;letter-spacing:0!important}
.fx-toast{position:absolute;left:50%;bottom:110px;transform:translateX(-50%);z-index:90;background:#1c2733;color:#fff;padding:10px 16px;border-radius:8px;font-size:14px;font-weight:600;white-space:nowrap;pointer-events:none}
`;

/* ---------------- state ---------------- */
let root=null,opts={},UI={chain:null},pop=null;
const P={on:false,ctx:null,next:0,beat:0,timer:null,q:[],raf:0,endAt:0,taps:[],ang:0};
let C=null; // loaded chain play state

function $(s){return root.querySelector(s)}
function $$(s){return [...root.querySelectorAll(s)]}
function toast(m){const t=document.createElement('div');t.className='fx-toast';t.textContent=m;root.appendChild(t);setTimeout(()=>t.remove(),1800)}

/* ---------------- tiles ---------------- */
function tileBlock(b,num,cls){return `<div class="fx-t ${kindOf(b)} ${cls||''}">${num!=null?`<em>${num}</em>`:''}<b>${esc(b.name)}</b><span>${tempoTxt(b)}</span><small>${b.ts[0]}/${b.ts[1]} · ${b.bars} bar${b.bars===1?'':'s'}</small></div>`}
function tilePreset(t,sub,num,cls){const p=PRE[t];return `<div class="fx-t k-${t} ${cls||''}" style="background:${p.bg};border-color:${p.c}">${num!=null?`<em>${num}</em>`:''}<b>${p.n}</b><span style="color:${p.c}">${p.sym}</span><small>${esc(sub)}</small></div>`}
function tileChain(c,num,cls,sub){const f=info(c);return `<div class="fx-t chain ${cls||''}">${num!=null?`<em>${num}</em>`:''}${ICON.chains}<b>${esc(c.name)}</b>${strip(f.kinds)}<small>${sub||`${f.n} block${f.n===1?'':'s'} · ${fmt(f.t)}`}</small></div>`}
function presetSub(it,prevBpm){if(it.t==='loop')return prevBpm?`${prevBpm} · until tap`:'until tap';if(it.t==='stop')return (it.n==null?4:it.n)?`count-off ${it.n==null?4:it.n}`:'no count-off';
 if(it.t==='hold')return it.sec?`${it.sec}s${it.n?` · count ${it.n}`:''}`:(it.n?`count ${it.n}`:'until tap');return ''}
/* A block of the show, as PLAN shows it: the sets you land on in it, tempo, bars and the drill's counts, its measures in a box, the meter in the corner. An arrow: nobody lands in it, it is on the way to that set. */
const setName=b=>b.sets.length?b.sets[0]+(b.sets.length>1?'–'+b.sets[b.sets.length-1]:''):b.next||b.m||'Start',n1=(n,w)=>`${n} ${w}${n===1?'':'s'}`,measName=b=>b.m1?b.m1+(b.m2!==b.m1?'–'+b.m2:''):'';
function tileShow(b,cls){const ar=!b.sets.length&&b.next;return `<div class="fx-t fx-ts ${kindOf(b)} ${cls||''}"><small class="ts">${b.ts[0]}/${b.ts[1]}</small><b>${ar?'<svg viewBox="0 0 24 18" role="img" aria-label="to"><path d="M2 9h19M14 2.5L21 9l-7 6.5"/></svg>':''}${esc(setName(b))}</b><span>${tempoTxt(b)}</span><small class="bc">${n1(b.bars,'bar')}, ${n1(b.ct,'count')}</small>${measName(b)?`<small class="ms">${esc(measName(b))}</small>`:''}</div>`}
function tileItem(it,num,cls,prevBpm){if(it.t==='ref'){const b=blk(it.id);return b?tileBlock(b,num,cls):`<div class="fx-t ${cls||''}"><b>missing</b></div>`}
 if(it.t==='chain'){const c=chn(it.id);return c?tileChain(c,num,cls):`<div class="fx-t ${cls||''}"><b>missing</b></div>`}
 if(it.t==='div')return `<div class="fx-t k-div ${cls||''}" style="background:#e8eef5;border-color:#253d56;color:#253d56"><b>Marker</b><span style="color:#253d56">⚑</span><small style="color:#253d56">${esc(it.name||'Marker')}</small></div>`;
 if(it.t==='follow')return `<div class="fx-t ${cls||''}">${num!=null?`<em>${num}</em>`:''}<b>Follow</b><span>${prevBpm||'↳'}</span><small>${it.bars||1} bar${(it.bars||1)===1?'':'s'}</small></div>`;
 if(!PRE[it.t])return `<div class="fx-t ${cls||''}">${num!=null?`<em>${num}</em>`:''}<b>${esc(it.t)}</b></div>`;
 return tilePreset(it.t,presetSub(it,prevBpm),num,cls)}
function cardChain(c,cls,extra){const f=info(c);return `<div class="fx-cc ${cls||''}" ${extra||''}><div class="r1"><b>${esc(c.name)}</b><small>${f.n} block${f.n===1?'':'s'} · ${f.wait?'about ':''}${fmt(f.t)}</small></div>${strip(f.kinds)}</div>`}

/* ---------------- sorting ---------------- */
function sorted(list,how,tempo){const a=[...list];
 if(how==='name')a.sort((x,y)=>x.name.localeCompare(y.name,undefined,{numeric:true})||x.created-y.created);
 else if(how==='tempo')a.sort((x,y)=>tempo(x)-tempo(y)||x.name.localeCompare(y.name));
 else a.sort((x,y)=>(x.created||0)-(y.created||0));return a}

/* ---------------- render ---------------- */
function render(){if(!root)return;closePop(true);if(UI.plan){planPage();return}
 const run=DB.mode!=='build';
 root.innerHTML=`<div class="fx-top"><div class="fx-sw"><button data-mode="run" class="${run?'on':''}">${ICON.run}RUN</button><button data-mode="build" class="${run?'':'on'}">${ICON.build}BUILD</button></div>
  <button class="fx-act fx-gear" aria-label="Settings">⚙</button>
  ${opts.onPlan?`<button class="fx-ch fx-planb" id="fxPlan">${ICON.plan}<span>PLAN</span></button>`:''}
  ${opts.voice?`<button class="fx-voice" id="fxVoice">${opts.voice}</button>`:!opts.onHome?'':`<button class="fx-fc" id="fxHome" title="Back to the opening screen"><img src="${opts.logo||''}" alt=""><span>Field Commander</span></button>`}</div>`+(run?runHTML():buildHTML());
 $$('[data-mode]').forEach(b=>b.onclick=()=>{if(opts.store){if(b.dataset.mode==='run'&&opts.onRun)opts.onRun();else if(UI.chain){UI.chain=null;render()}return}UI.drawer=false;if(DB.mode===b.dataset.mode&&b.dataset.mode==='build'&&UI.chain){UI.chain=null}DB.mode=b.dataset.mode;save();render()});
 if($('#fxHome'))$('#fxHome').onclick=()=>{stop();opts.onHome&&opts.onHome()};
 if($('#fxPlan'))$('#fxPlan').onclick=()=>opts.onPlan();
 if($('#fxVoice')&&opts.onVoice)opts.onVoice($('#fxVoice'));
 {const g=$('.fx-gear');if(g)g.onclick=()=>{opts.onGear&&opts.onGear()}}
 if(run)bindRun();else bindBuild();}

/* ======== BUILD ======== */
function buildHTML(){const tab=DB.tab||'blocks';
 const tabs=`<div class="fx-tabs">${[['blocks','BLOCKS'],['chains','CHAINS']].map(([k,l])=>`<button data-tab="${k}" class="fx-ch ${tab===k?'on':''}">${ICON[k]}${l}</button>`).join('')}</div>`;
 if(tab==='chains'&&UI.chain&&chn(UI.chain))return tabs+builderHTML();
 if(tab==='chains')return tabs+chainsHTML();
 return tabs+blocksHTML()}
function blockSections(list,tileFn){const st=list.filter(b=>b.a===b.b),tc=list.filter(b=>b.a!==b.b);let h='';
 if(st.length)h+=`<div class="fx-gl">STEADY</div>`+st.map(tileFn).join('');
 if(tc.length)h+=`<div class="fx-gl">TEMPO CHANGE</div>`+tc.map(tileFn).join('');return h}
function blocksHTML(){const list=sorted(saved(DB.blocks),DB.sortB,b=>b.a);
 return `<div class="fx-panel"><div class="fx-hd"><div class="fx-hl">${ICON.blocks}<span class="fx-ttl">Blocks</span><button class="fx-sortb" data-sort="B" aria-label="Sort">${ICON.sort}</button></div><button class="fx-act fx-new" id="fxNewB">+ NEW BLOCK</button></div>
 <div class="fx-scroll"><div class="fx-grid">${list.length?blockSections(list,b=>tileBlock(b,null,'" data-b="'+b.id)):'<div class="fx-gl">No blocks yet. Tap + NEW BLOCK.</div>'}</div></div></div>`}
/* a chain from the show, drawn like any other (opts.reh.look reads it from the show) */
function cardShow(id,extra,cls){const o=opts.reh.look(id),p=/^data-s=/.test(extra||'')&&id.startsWith('p:')&&opts.reh.adds?id.slice(2):'';return `<div class="fx-cc fx-sg ${cls||''}" ${extra||''}><div class="r1">${o.made?ICON.chains:''}<b>${esc(o.name)}</b><small>${esc(o.sub)}</small></div>${p?`<div class="fx-ar"><small>${esc(o.where||'')}</small><button class="fx-ch fx-am" data-am="${esc(p)}">+ MEASURES</button></div>`:o.where?`<small>${esc(o.where)}</small>`:''}${o.parts?`<div class="fx-pt">${o.parts.map(([n,t])=>`<i style="flex:${t}"><em>${esc(n)}</em></i>`).join('')}</div>`:''}</div>`}
/* measures the director added, under their part: tap to change them */
const cardAdds=id=>opts.reh.adds&&id.startsWith('p:')?opts.reh.adds(id.slice(2)).map(a=>`<div class="fx-cc fx-sg fx-kid fx-added" data-add="${esc(a.key)}"><div class="r1"><b>${esc(a.key)}</b><small>${esc(a.bars)}</small></div>${a.text?`<small>${esc(a.text)}</small>`:''}</div>`).join(''):'';
/* saved chains and blocks: not the day's copies (reh) and not what was changed inside them (sub) */
const saved=l=>l.filter(x=>!x.reh&&!x.sub);
function chainsHTML(){const R=opts.reh;if(R)R.purge();const day=R?R.list():[],shows=R?R.shows():[],heads=day.length||shows.length;
 const gl=(t,x)=>`<div class="fx-gl fx-gh"><span>${t}</span>${x||''}</div>`;
 const list=sorted(saved(DB.chains),DB.sortC,c=>{const s=resolve(flat(c.items).map(x=>x.it)).find(x=>x.k==='play');return s?s.a:0});
 const tr=shows.length?R.tree(list):{top:[],rest:list},mine=(c,k)=>cardChain(c,k,`data-c="${c.id}"`);
 return `<div class="fx-panel"><div class="fx-hd"><div class="fx-hl">${ICON.chains}<span class="fx-ttl">Chains</span><button class="fx-sortb" data-sort="C" aria-label="Sort">${ICON.sort}</button></div><button class="fx-act fx-new" id="fxNewC">+ NEW CHAIN</button></div>
 <div class="fx-scroll"><div class="fx-cards">${day.length?gl('REHEARSAL',`<button class="fx-ch fx-day" id="fxDay">${BI.cal}${esc(R.label(R.d.day).toUpperCase())}</button>`)+day.map(x=>x.s?cardShow(x.s,`data-rs="${esc(x.s)}"`):cardChain(x.c,'',`data-c="${x.c.id}"`)).join(''):''}${shows.length?gl(esc(R.title()))+tr.top.map(x=>cardShow(x.id,`data-s="${esc(x.id)}"`)+cardAdds(x.id)+x.kids.map(k=>k.c?mine(k.c,'fx-kid'):cardShow(k.id,`data-s="${esc(k.id)}"`,'fx-kid')).join('')).join(''):''}${tr.rest.length?(heads?gl('PRACTICE'):'')+tr.rest.map(c=>mine(c,'')).join(''):list.length?'':'<div class="fx-empty">No chains yet. Tap + NEW CHAIN.</div>'}</div></div></div>`}
function builderHTML(){const c=chn(UI.chain),f=info(c);let num=0,prevBpm=null;const segsTop=resolve(c.items.map(x=>x));
 const cells=c.items.map((it,i)=>{if(it.t==='div')return `<div class="fx-mk" data-i="${i}">⚑ ${esc(it.name||'Marker')}</div>`;num++;
   const s=segsTop[i];const pb=s&&(s.k==='loop'||it.t==='follow')?s.a:null;return tileItem(it,num,'" data-i="'+i,pb)}).join('');
 return `<div class="fx-panel"><div class="fx-hd"><div class="fx-hl" id="fxCName" style="cursor:pointer">${ICON.chains}<span class="fx-ttl">${esc(c.name)}</span></div><span class="fx-sum">${f.n} block${f.n===1?'':'s'} · ${f.wait?'~':''}${fmt(f.t)}</span></div>
 <div class="fx-scroll" id="fxBScroll"><div class="fx-grid" id="fxBGrid">${cells}<div class="fx-t plus" id="fxAddEnd"><span>+</span><small>ADD</small></div></div></div></div>
 <button class="fx-go" id="fxBPlay">${ICON.run.replace('16','22').replace('16','22')}PLAY</button>`}
/* PLAN: its own full page over whatever was on the screen, with RETURN to go back to it. Two sides, TO-DO and SCHEDULE, of one saved list
   (localStorage "fc_plan"), apart from blocks and chains. Item: {id,text,done,day,on,off,tie}; day is 'YYYY-MM-DD' or missing.
   TO-DO has ALL, then a section for each keyword in use, one open at a time. Keywords are found in the items' own words (planTags), plus or minus what was fixed by hand, so an edit sorts itself. An item can be under several.
   Tap the box to check it off, tap the words for Pick a day / Edit / Duplicate / Delete. */
const PLANK='fc_plan',PLANF='fc_plan_fold';let PLAN=[],FOLD={};
function planLoad(){try{const a=JSON.parse(localStorage.getItem(PLANK)||'[]');PLAN=Array.isArray(a)?a.filter(x=>x&&x.id&&typeof x.text==='string'):[]}catch(e){PLAN=[]}
 PLAN.forEach(x=>{if(!/^\d{4}-\d\d-\d\d$/.test(x.day||''))delete x.day;['on','off'].forEach(k=>{if(!Array.isArray(x[k])||!x[k].length)delete x[k]})});
 try{FOLD=JSON.parse(localStorage.getItem(PLANF)||'{}')||{}}catch(e){FOLD={}}}
/* the debrief's to-dos (ids that start with deb:): whether each one is done, kept apart, so the debrief knows a cleared one from a deleted one (fc-show.js todoState) */
function planDeb(){try{const l=PLAN.filter(x=>x.id.startsWith('deb:'));if(!l.length)return;const s=JSON.parse(localStorage.getItem('fc_plan_deb')||'{}')||{};l.forEach(x=>s[x.id]=x.done?1:0);localStorage.setItem('fc_plan_deb',JSON.stringify(s))}catch(e){}}
function planSave(){let ok=true;planDeb();try{localStorage.setItem(PLANK,JSON.stringify(PLAN))}catch(e){ok=false}planDraw();if(!ok)toast('Couldn’t save. This phone is out of space.')}
function planDraw(){const sc=$('.fx-scroll'),top=sc?sc.scrollTop:0;render();const s2=$('.fx-scroll');if(s2)s2.scrollTop=top}
const KW=Object.entries({
 'Music':'music tempo tempos sound sounds shape dynamic dynamics release releases vibrato rall cresc crescendo decrescendo articulate articulation accent accents phrase phrases phrasing breath timing impact texture oom entrance entrances ensemble play measure measures tuning intonation rhythm rhythms chord chords balance',
 'Brass':'brass trumpet trumpets tpt tpts horn horns baritone baritones euphonium euphoniums tuba tubas sousaphone sousaphones lb mellophone mellophones trombone trombones',
 'Woodwinds':'woodwind woodwinds ww wws sax saxes saxophone saxophones flute flutes piccolo piccolos clarinet clarinets oboe bassoon wind winds',
 'Percussion':'perc percussion drum drums drumline bd bds snare snares cymbal cymbals battery pit marimba vibraphone timpani',
 'Color Guard':'guard colorguard flag flags rifle rifles sabre sabres',
 'Visual':'visual visuals drill choreo choreography alignment interval intervals step steps suitcase suitcases pose poses levels turning flutter snappy marching posture prop props',
 'Electronics':'electronics eq mic mics micing microphone microphones speaker speakers feedback synth synths soundsystem'}).map(([k,v])=>[k,new Set(v.split(' '))]);
const NUMS=['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
function planTags(t){const s=t.toLowerCase().replace(/[’']s\b/g,'s').replace(/sound[ -]system/g,'soundsystem').replace(/drop dynamic/g,'dynamic'),w=s.match(/[a-z]+/g)||[];
 const out=KW.filter(([,v])=>w.some(x=>v.has(x))).map(x=>x[0]),n=x=>x==null?null:NUMS.includes(x)?NUMS.indexOf(x):+x,N='(\\d{1,2}|'+NUMS.slice(1).join('|')+')',P=new Set();
 for(const m of s.matchAll(new RegExp('\\bparts? '+N+'\\b(?:\\s*(-|–|to|through|and|&|,)\\s*'+N+'\\b)?','g'))){const a=n(m[1]),b=n(m[3]);P.add(a);if(b!=null){if(/and|&|,/.test(m[2]))P.add(b);else for(let i=a;i<=b;i++)P.add(i)}}
 return out.concat([...P].sort((a,b)=>a-b).map(x=>'Part '+x))}
/* Headers fixed by hand: x.on and x.off are what was added to, or taken off, the ones found in the words. A name of the user's own (+ NEW) lives as long as
   a to-do has it, and is found in other to-dos' words too. The full app adds the loaded show's part names. */
const kwN=s=>' '+String(s).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' ',isKW=k=>KW.some(x=>x[0]===k),isPart=k=>/^Part \d+$/.test(k),showParts=()=>opts.show?opts.show.parts():[];
const ownKW=()=>[...new Set(PLAN.flatMap(x=>x.on||[]))].filter(k=>!isKW(k)&&!isPart(k)&&!showParts().includes(k));
const kwAt=k=>{const i=KW.findIndex(x=>x[0]===k),p=showParts().indexOf(k);return i>=0?i:k==='Other'?9999:p>=0?100+p:isPart(k)?200+ +k.slice(5):999};
const kwSort=a=>[...new Set(a)].sort((a,b)=>kwAt(a)-kwAt(b)||a.localeCompare(b));
const autoTags=t=>planTags(t).concat([...showParts().filter(p=>!isPart(p)),...ownKW()].filter(k=>kwN(t).includes(kwN(k))));
/* what the words say, plus the part of the block the to-do goes with */
const autoOf=(text,x)=>{const t=tieOf({text,tie:x.tie}),a=autoTags(text);return t&&!a.includes(t.b.p)?a.concat(t.b.p):a};
const tagsOf=x=>kwSort(autoOf(x.text,x).filter(k=>!(x.off||[]).includes(k)).concat(x.on||[]));
/* [header, items] in a fixed order: the keywords, the parts, the user's own, then Other. Only headers with something under them. */
function planHeads(list){const M=new Map();list.forEach(x=>{const t=tagsOf(x);(t.length?t:['Other']).forEach(k=>{if(!M.has(k))M.set(k,[]);M.get(k).push(x)})});return kwSort([...M.keys()]).map(k=>[k,M.get(k)])}
/* The spot in the show a to-do goes with (the full app only, opts.show). x.tie: missing = found in its own words; {s,p,k} = picked by hand (show, part, first beat of the block), with set when it was made at a set in the Drill; 0 = taken off by hand. */
const tieOf=x=>!opts.show||x.tie===0?null:x.tie&&opts.show.get(x.tie)||opts.show.find(x.text);
const tieBtn=x=>{const t=tieOf(x);return t?`<button class="fx-ch fx-tie" data-tie="${esc(x.id)}" aria-label="Go to ${esc(t.lab)}">GO</button>`:''};   // opens the Met at the to-do's block, or the Drill at its set
const dKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dOf=k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const DN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const dLab=k=>{const d=dOf(k);return `${DN[d.getDay()]} ${MN[d.getMonth()].slice(0,3)} ${d.getDate()}`+(Math.abs(d-new Date())>180*864e5?`, ${d.getFullYear()}`:'')};
const ckBox=(on,plus)=>`<svg viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 2h16l5 5v16l-5 5H7l-5-5V7z" fill="${on?'currentColor':'#fff'}"/>${on?'<path d="M8.5 15.5l4.5 4.5 9-10" stroke="#fff" stroke-width="3"/>':plus?'<path d="M15 9.5v11M9.5 15h11" stroke-width="2.4"/>':''}</svg>`;
const chev=d=>`<svg class="cv" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="${{d:'M4 8l8 8 8-8',r:'M8 4l8 8-8 8',l:'M16 4l-8 8 8 8'}[d]}"/></svg>`;
/* one folding box, used by TO-DO, SCHEDULE and the pick-several popup */
const foldBox=(k,label,note,open,body)=>`<div class="fx-cc fx-fd"><div class="fx-fdh" role="button" tabindex="0" aria-expanded="${open}" data-f="${esc(k)}"><b>${esc(label)}</b><span>${note} ${chev(open?'d':'r')}</span></div>${open?body:''}</div>`;
const planRow=(x,on,plus,tag,tie,kws)=>`<div class="fx-pi ${x.done?'dn':''}" data-p="${esc(x.id)}"><span class="ck" role="checkbox" tabindex="0" aria-checked="${!!on}" aria-label="${esc(x.text)}">${ckBox(on,plus)}</span><div class="tx"><p>${esc(x.text)}</p>${kws&&tagsOf(x).length?`<div class="fx-k">${tagsOf(x).map(k=>`<span>${esc(k)}</span>`).join('')}</div>`:''}</div>${tie?tieBtn(x):''}${tag&&x.day?`<span class="fx-tag">${dLab(x.day)}</span>`:''}</div>`;
const doneOf=l=>`${l.filter(x=>x.done).length} of ${l.length} done`;
const planOpen=k=>k in FOLD?!!FOLD[k]:!(k[0]==='d'&&k.slice(2)<dKey(new Date()));   // open unless closed by hand; days gone by start closed
function foldSet(k,v){FOLD[k]=v?1:0;try{localStorage.setItem(PLANF,JSON.stringify(FOLD))}catch(e){}}
function planHTML(){planLoad();const day=UI.plan.tab==='day';let h;
 if(day){const D=[...new Set(PLAN.filter(x=>x.day).map(x=>x.day))].sort();
  h=D.map(d=>{const l=PLAN.filter(x=>x.day===d);return foldBox('d:'+d,dLab(d),doneOf(l),planOpen('d:'+d),l.map(x=>planRow(x,x.done,0,0,1)).join('')+`<div class="fx-pa" role="button" tabindex="0" data-add="${d}">${BI.plus}ADD TO-DOS</div>`)}).join('')||'<div class="fx-empty">Nothing scheduled yet. Tap + NEW DAY.</div>'}
 /* ALL has every to-do; each keyword in use has its own section under it. One is open at a time (UI.plan.sec), the one that was open last time when PLAN opens (PLAST). */
 else if(PLAN.length){const S=[['all','All',PLAN],...planHeads(PLAN).filter(([k])=>k!=='Other').map(([k,l])=>['t:'+k,k,l])];if(UI.plan.sec&&!S.some(s=>s[0]===UI.plan.sec))UI.plan.sec='all';
  h=S.map(([f,k,l])=>foldBox(f,k,doneOf(l),f===UI.plan.sec,l.map(x=>planRow(x,x.done,0,0,1,1)).join('')+(f==='all'&&l.some(x=>x.done)?`<div class="fx-pa del" role="button" tabindex="0" id="fxClr">${BI.del}CLEAR DONE</div>`:''))).join('')}
 else h='<div class="fx-empty">Nothing on the list yet. Tap + NEW ITEM.</div>';
 return `<div class="fx-panel"><div class="fx-hd"><div class="fx-hl">${day?BI.cal.replace('class="bi"','class="fx-ic"'):ICON.plan}<span class="fx-ttl">${day?'Schedule':'To-do'}</span></div><button class="fx-act fx-new" id="fxNewP">+ ${day?'NEW DAY':'NEW ITEM'}</button></div>
 <div class="fx-scroll"><div class="fx-cards">${h}</div></div></div>`}
/* done(): called by RETURN. It answers true when it closed the whole layer; otherwise BUILD comes back as it was. */
/* PLAN comes back the way it was left (GO, RETURN): the side, the open section and the scroll spot, until the app is closed. A section that has nothing left, or all of them closed, is ALL again. */
const PLAST={tab:'todo',sec:'all',y:0};
function plan(done){const sc=$('.fx-scroll'),y=PLAST.sec?PLAST.y:0,sec=PLAST.sec||'all';UI.plan={done,tab:PLAST.tab,sec,top:sc?sc.scrollTop:0};render();
 if(UI.plan.sec===sec){const s=$('.fx-panel .fx-scroll'),go=()=>{if(s&&s.isConnected)s.scrollTop=y};go();requestAnimationFrame(go)}}
function planPage(){const t=UI.plan.tab;root.innerHTML=`<div class="fx-top"><button class="fx-act fx-ret" id="fxRet">${ICON.ret}<span>RETURN</span></button><div class="fx-sw fx-psw"><button data-pt="todo" class="${t==='todo'?'on':''}">TO-DO</button><button data-pt="day" class="${t==='day'?'on':''}">SCHEDULE</button></div></div>`+planHTML();bindPlan();Object.assign(PLAST,{tab:t,sec:UI.plan.sec,y:0});
 const sc=$('.fx-panel .fx-scroll');sc.addEventListener('scroll',()=>{if(sc.isConnected)PLAST.y=sc.scrollTop});
 $('#fxRet').onclick=()=>{const p=UI.plan;UI.plan=null;if(p.done&&p.done()===true)return;render();const sc=$('.fx-scroll');if(sc)sc.scrollTop=p.top}}
const tapKey=(el,f)=>{el.onclick=f;el.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();f()}}};
/* The add box. opts.listen (the full app) puts the mic beside the words: hold it and talk like VOICE COMMANDS, or tap it and it stops when you do. */
/* PLAN opened from the Drill: a new to-do starts out tied to the block you were at (opts.show.here). Words that name another spot win over it, a block picked here wins over both, X takes it off.
   st keeps the box as it was while the block picker is up: text, pick (a tie, 0 = none), gone (X). */
function planEdit(x,st){const H=!x&&opts.show&&opts.show.here();st=st||{text:''};const card=openPop(`<div class="fx-pf"><input id="lN" maxlength="200" placeholder="Add a to-do" autocomplete="off" value="${esc(x?x.text:st.text)}">${opts.listen?`<button class="big fx-ch fx-mic" id="lV" aria-label="Speak it">${opts.mic||''}</button>`:''}</div><div class="fx-say" id="lE" role="status" hidden></div>${x?'<div class="fx-kws" id="lK"></div>':H?'<div class="fx-at" id="lB" hidden></div>':''}<button class="big fx-act" id="lS">Save</button>`,{fit:'top'}),inp=card.querySelector('#lN'),kw=x&&kwFix(card,inp,x);if(!x)inp.focus();
 const at=H?atSpot(card,inp,H,st):null;
 const ok=()=>{const t=inp.value.trim();if(!t){inp.focus();return}let it=x;if(x){x.text=t;kw()}else {PLAN.push(it={id:uid('p'),text:t,done:false});if(at)at(it)}if(UI.plan.tab==='todo'){const s=UI.plan.sec;if(s!=='all'&&!tagsOf(it).some(k=>'t:'+k===s))UI.plan.sec='all'}planSave();
  if(!x){const r=$(`[data-p="${it.id}"]`);if(r)r.scrollIntoView({block:'nearest'})}};
 card.querySelector('#lS').onclick=ok;inp.onkeydown=e=>{if(e.key==='Enter')ok()};if(opts.listen)micBind(card,inp);}
/* Paste a list (Settings, PASTE A TO-DO LIST): text in, to-dos out. Now one line = one to-do; anything smarter later (AI that reads loose notes) replaces only this step.
   Bullets, numbers and check boxes in front are dropped. A line that is only a heading (a keyword, a part, or a few words with a colon) isn't a to-do: it is a keyword for the lines under it,
   and under a part's heading a line that names no spot of its own goes with that part. */
const BUL=/^(?:[-*+•●○◦▪■□‣·–—✓✔☐☑☒]|\[[ xX]?\]|\(?\d{1,3}[.)])\s+/;
function listHead(t){const h=t.replace(/^#+\s*/,''),n=h.replace(/\s*:$/,'').trim(),mark=h!==t||n!==h;if(!kwN(n).trim()||/^(all|other)$/i.test(n))return null;
 const k=[...KW.map(x=>x[0]),...showParts(),...ownKW()].find(k=>kwN(k)===kwN(n));if(k)return[k];if(/^part (\d{1,2}|[a-z]+)$/i.test(n)&&planTags(n).length)return planTags(n);
 if(!mark||n.length>24||n.split(' ').length>3)return null;const a=autoTags(n);return a.length?a:[n]}
function listItems(text){let H=[];const out=[];String(text||'').split(/[\r\n\u2028\u2029]+/).forEach(l=>{l=l.replace(/[\u200b\ufeff]/g,'').replace(/\s+/g,' ').trim();while(BUL.test(l))l=l.replace(BUL,'');
  if(!/[\p{L}\p{N}]/u.test(l))return;const h=listHead(l);if(h){H=h;return}
  const x={id:uid('p'),text:l.slice(0,200),done:false},S=opts.show,p=S&&H.find(k=>S.parts().includes(k));
  if(p&&!S.find(x.text)){const o=S.find(p+' '+x.text);if(o&&o.b.p===p)x.tie=S.tie(p,o.b.k)}
  const a=autoOf(x.text,x),on=H.filter(k=>!a.includes(k));if(on.length)x.on=on;out.push(x)});return out}
function pasteList(text){const list=listItems(text);if(!list.length){listBox();return}
 const P=new Set(list.map(x=>x.id)),card=openPop(`<div class="fx-hl fx-dh">${BI.paste.replace('class="bi"','class="fx-ic"')}<span class="fx-ttl">Paste a list</span></div><div class="fx-scroll fx-pks"><div class="fx-cards"><div class="fx-cc fx-fd" id="aL"></div></div></div><button class="big fx-act" id="aS"></button>`,{fit:'full',cls:'fx-pkc'}),L=card.querySelector('#aL'),go=card.querySelector('#aS');
 const draw=()=>{L.innerHTML=list.map(x=>planRow(x,P.has(x.id),1,0,0,1)).join('');go.disabled=!P.size;go.textContent=P.size?`Add ${P.size} to-do${P.size===1?'':'s'}`:'Add to-dos';
  L.querySelectorAll('[data-p]').forEach(e=>{const f=()=>{const i=e.dataset.p;P.has(i)?P.delete(i):P.add(i);draw()};tapKey(e.querySelector('.ck'),f);e.querySelector('.tx').onclick=f})};
 go.onclick=()=>{const add=list.filter(x=>P.has(x.id));if(!add.length)return;PLAN.push(...add);UI.plan.tab='todo';UI.plan.sec='all';planSave();const r=$(`[data-p="${add[0].id}"]`);if(r)r.scrollIntoView({block:'nearest'})};draw()}
/* the phone wouldn't hand over what was copied, or there was nothing: paste it by hand */
function listBox(){const card=openPop(`<div class="fx-pf"><textarea id="lL" placeholder="Paste your list here" autocomplete="off"></textarea></div><button class="big fx-act" id="lG">Next</button>`,{fit:'top'}),t=card.querySelector('#lL');t.focus();
 t.onpaste=()=>setTimeout(()=>{if(t.isConnected&&t.value.trim())pasteList(t.value)});card.querySelector('#lG').onclick=()=>t.value.trim()?pasteList(t.value):t.focus()}
/* The block under the words. Returns what Save does with it: the tie. */
function atSpot(card,inp,H,st){const box=card.querySelector('#lB'),S=opts.show;
 const now=()=>{if(st.pick!==undefined)return{tie:st.pick,o:st.pick?S.get(st.pick):null};const w=S.find(inp.value),h=S.get(H);
  return w&&(st.gone||!h||!(w.part&&w.b.p===h.b.p||w.b.p===h.b.p&&w.b.k===h.b.k))?{o:w}:st.gone||!h?{o:null}:{tie:H,o:h}};
 const draw=()=>{const {tie,o}=now();box.hidden=!o;if(!o){box.innerHTML='';return}
  box.innerHTML=tileShow(o.b,'" role="button" tabindex="0" id="lT')+`<div class="nm">${ICON.chains}<span>${esc(o.b.p)}</span></div><button class="fx-ch" id="lO" aria-label="Take the block off"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M4 4l16 16M20 4L4 20"/></svg></button>`;
  tapKey(box.querySelector('#lT'),()=>{st.text=inp.value;const again=()=>planEdit(null,st);blkPick({text:st.text,tie:tie||S.tie(o.b.p,o.b.k)},st.text.trim()?planHero({text:st.text.trim()}):'',t=>{st.pick=t;again()},again)});
  box.querySelector('#lO').onclick=()=>{if(tie===H)st.gone=1;else st.pick=0;if(st.gone&&S.find(inp.value))st.pick=0;draw()}};
 inp.addEventListener('input',draw);inp.addEventListener('words',draw);draw();
 return it=>{const {tie}=now();if(tie===undefined)return;it.tie=tie}}
let hear=null;   // the listening in progress, dropped when its popup closes
function micBind(card,inp){const b=card.querySelector('#lV'),say=card.querySelector('#lE');let t0=0,quiet=0;
 const msg=m=>{say.textContent=m||'';say.hidden=!m},off=()=>{b.classList.remove('on');inp.placeholder='Add a to-do';clearTimeout(quiet)};
 const start=()=>{msg('');const base=inp.value.trim(),me={};let got=false;
  const wait=ms=>{clearTimeout(quiet);quiet=setTimeout(()=>{if(hear===me&&me.tap)me.stop()},ms)};
  me.drop=()=>{if(hear===me)hear=null;off();if(me.stop)me.stop()};hear=me;b.classList.add('on');inp.placeholder='Listening…';
  me.stop=opts.listen({text(t){if(hear!==me||!t)return;got=true;t=base?base+' '+t:t[0].toUpperCase()+t.slice(1);inp.value=t.slice(0,200);inp.scrollLeft=inp.scrollWidth;inp.dispatchEvent(new Event('words'));wait(1800)},
   end(err){if(hear!==me)return;hear=null;off();if(got)return;
    msg(err==='not-allowed'?'The microphone is blocked. Allow it in Settings, or type it.':err==='network'?'Listening needs the internet right now. You can type it.':err&&err!=='no-speech'&&err!=='aborted'?'Listening isn’t available here. Type it, or use the mic on your keyboard.':'Didn’t hear anything. Try again, type it, or use the mic on your keyboard.')}});
  me.wait=wait};
 b.onpointerdown=e=>{e.preventDefault();if(hear){const h=hear;h.tap=false;if(h.stop)h.stop();t0=0;return}t0=performance.now();start()};
 b.onpointerup=b.onpointercancel=b.onpointerleave=()=>{if(!t0)return;const quick=performance.now()-t0<400;t0=0;const h=hear;if(!h||!h.stop)return;if(quick){h.tap=true;h.wait(8000)}else h.stop()};
 b.onkeydown=e=>{if(e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();if(e.repeat)return;if(hear){if(hear.stop)hear.stop()}else{start();if(hear){hear.tap=true;hear.wait(8000)}}};
 inp.addEventListener('input',()=>{msg('');if(hear)hear.drop()})}
/* Every keyword as a button, on or off for this to-do; + NEW makes one. Nothing is kept until Save, which calls what this returns. */
function kwFix(card,inp,x){const box=card.querySelector('#lK'),on=new Set(x.on||[]),off=new Set(x.off||[]),mine=new Set(on);let adding=false;
 const auto=()=>autoOf(inp.value,x),has=k=>on.has(k)||auto().includes(k)&&!off.has(k);
 const flip=k=>{if(has(k)){on.delete(k);if(auto().includes(k))off.add(k)}else{off.delete(k);if(!auto().includes(k))on.add(k)}};
 const all=()=>kwSort([...KW.map(k=>k[0]),...showParts(),...PLAN.flatMap(y=>tagsOf(y)),...auto(),...ownKW(),...mine]);
 const take=()=>{const i=box.querySelector('input');adding=false;if(!i)return;let n=i.value.trim().replace(/\s+/g,' ');if(!kwN(n).trim()||/^(all|other)$/i.test(n))return;const p=n.match(/^part (\d{1,2})$/i);n=p?'Part '+ +p[1]:all().find(k=>kwN(k)===kwN(n))||n;mine.add(n);if(!has(n))flip(n)};
 const draw=()=>{const top=box.scrollTop;box.innerHTML=all().map(k=>`<button class="fx-ch ${has(k)?'on':''}" aria-pressed="${has(k)}" data-k="${esc(k)}">${esc(k)}</button>`).join('')+(adding?'<input id="lW" maxlength="24" placeholder="New keyword" autocomplete="off" enterkeyhint="done">':'<button class="fx-ch" id="lA">+ NEW</button>');box.scrollTop=top;
  box.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{take();flip(b.dataset.k);draw()});
  if(adding){const i=box.querySelector('#lW');i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();take();draw()}};i.focus();i.scrollIntoView({block:'nearest'})}else box.querySelector('#lA').onclick=()=>{adding=true;draw()}};
 inp.addEventListener('input',()=>{if(!adding)draw()});inp.addEventListener('words',()=>{if(!adding)draw()});draw();
 return ()=>{take();x.on=[...on];x.off=[...off]}}
const planHero=x=>`<div class="fx-cc fx-pl"><p>${esc(x.text)}</p></div>`;
function planPop(x){const hero=planHero(x);
 const card=openPop(hero+`<button class="big fx-act" id="pT">${BI.cal}Pick a day</button>${opts.show?`<button class="big fx-ch" id="pB">${ICON.blocks.replace('fx-ic','fx-ic bi')}${tieOf(x)?'Change block':'Pick a block'}</button>`:''}<button class="big fx-ch" id="pE">${BI.edit}Edit</button><button class="big fx-ch" id="pD">${BI.dup}Duplicate</button><button class="big fx-ch del" id="pX">${BI.del}Delete</button>`,{cls:'fx-itp'});
 if(opts.show)card.querySelector('#pB').onclick=()=>blkPick(x,hero);
 card.querySelector('#pT').onclick=()=>calPop(x.day,d=>{if(d){x.day=d;foldSet('d:'+d,1)}else delete x.day;planSave()},hero);
 card.querySelector('#pE').onclick=()=>planEdit(x);
 card.querySelector('#pD').onclick=()=>{PLAN.splice(PLAN.indexOf(x)+1,0,Object.assign(JSON.parse(JSON.stringify(x)),{id:uid('p'),done:false,day:undefined}));planSave()};
 card.querySelector('#pX').onclick=()=>askDelete(hero,()=>{if(x.id.startsWith('deb:')){x.done=false;planDeb()}drop(PLAN,x);planSave()})}
/* The loaded show's parts, each a chain that opens to its blocks. One tap ties the to-do to that block. yes(tie) and back(): for the add box, which has no to-do yet. */
function blkPick(x,hero,yes,back){yes=yes||(t=>{x.tie=t;planSave()});const cur=tieOf(x),P=showParts();let open=cur?cur.b.p:P[0];
 const card=openPop(hero+`<div class="fx-scroll fx-pks"><div class="fx-cards" id="aL"></div></div><button class="big fx-ch" id="bN">No block</button>`,{fit:'full',cls:'fx-pkc',onClose:back}),L=card.querySelector('#aL');
 const draw=()=>{L.innerHTML=P.map(p=>{const l=opts.show.blocks(p);return l.length?foldBox(p,p,`${l.length} block${l.length===1?'':'s'}`,p===open,`<div class="fx-grid fx-bks">${l.map(b=>tileShow(b,(cur&&cur.b.p===b.p&&cur.b.k===b.k?'pk':'')+`" role="button" tabindex="0" data-k="${b.k}`)).join('')}</div>`):''}).join('')||'<div class="fx-empty">This show has no blocks yet.</div>';
  L.querySelectorAll('.pk').forEach(e=>e.insertAdjacentHTML('afterbegin','<i class="ck">✓</i>'));
  L.querySelectorAll('[data-f]').forEach(e=>tapKey(e,()=>{open=open===e.dataset.f?null:e.dataset.f;draw()}));
  L.querySelectorAll('[data-k]').forEach(e=>tapKey(e,()=>{const k=e.dataset.k;yes(opts.show.tie(open,k[0]==='@'?k:+k))}))};
 card.querySelector('#bN').onclick=()=>yes(0);draw();const e=L.querySelector('.pk')||L.querySelector('[aria-expanded=true]');if(e)e.scrollIntoView({block:'nearest'})}
/* A month to tap a day in. With hero it is for one item and has No day. */
function calPop(cur,yes,hero){const now=dKey(new Date()),m=dOf(cur||now);m.setDate(1);
 const card=openPop(`${hero||''}<div class="fx-mo"><button id="cL" aria-label="Month before">${chev('l')}</button><span id="cM" aria-live="polite"></span><button id="cR" aria-label="Next month">${chev('r')}</button></div><div class="fx-cal" id="cG"></div>${hero?'<button class="big fx-ch" id="cN">No day</button>':''}`,{cls:hero?'fx-calp':'fx-calp solo'});
 const draw=()=>{card.querySelector('#cM').textContent=`${MN[m.getMonth()]} ${m.getFullYear()}`;const n=new Date(m.getFullYear(),m.getMonth()+1,0).getDate(),lead=m.getDay();
  card.querySelector('#cG').innerHTML='SMTWTFS'.split('').map(x=>`<i>${x}</i>`).join('')+Array.from({length:42},(_,i)=>{const d=i-lead+1;if(d<1||d>n)return '<span></span>';const k=dKey(new Date(m.getFullYear(),m.getMonth(),d));return `<button class="fx-cd ${k===cur?'on':''} ${k===now?'now':''} ${k<now?'old':''}" data-d="${k}" aria-label="${dLab(k)}">${d}</button>`}).join('');
  card.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>yes(b.dataset.d))};
 card.querySelector('#cL').onclick=()=>{m.setMonth(m.getMonth()-1);draw()};card.querySelector('#cR').onclick=()=>{m.setMonth(m.getMonth()+1);draw()};
 if(hero)card.querySelector('#cN').onclick=()=>yes(null);draw()}
/* Put several to-dos on one day. An item under several headers is one item: one tap marks it under all of them. One that has a day moves to this one. */
function dayAdd(day){const list=PLAN.filter(x=>!x.done&&x.day!==day),P=new Set(),heads=planHeads(list),open=new Set(list.length>12?[]:heads.map(h=>h[0]));
 const card=openPop(`<div class="fx-hl fx-dh">${BI.cal.replace('class="bi"','class="fx-ic"')}<span class="fx-ttl">${dLab(day)}</span></div><div class="fx-scroll fx-pks"><div class="fx-cards" id="aL"></div></div><button class="big fx-act" id="aS"></button>`,{fit:'full',cls:'fx-pkc'}),L=card.querySelector('#aL'),go=card.querySelector('#aS');
 const draw=()=>{L.innerHTML=heads.map(([k,l])=>{const n=l.filter(x=>P.has(x.id)).length;return foldBox(k,k,n?n+' picked':'',open.has(k),l.map(x=>planRow(x,P.has(x.id),1,1)).join(''))}).join('')||'<div class="fx-empty">No to-dos left to add. Make one on TO-DO first.</div>';
  go.disabled=!P.size;go.textContent=P.size?`Add ${P.size} to-do${P.size===1?'':'s'}`:'Add to-dos';
  L.querySelectorAll('[data-f]').forEach(e=>tapKey(e,()=>{const k=e.dataset.f;open.has(k)?open.delete(k):open.add(k);draw()}));
  L.querySelectorAll('[data-p]').forEach(e=>{const f=()=>{const i=e.dataset.p;P.has(i)?P.delete(i):P.add(i);draw()};tapKey(e.querySelector('.ck'),f);e.querySelector('p').onclick=f})};
 go.onclick=()=>{if(!P.size)return;PLAN.forEach(x=>{if(P.has(x.id))x.day=day});foldSet('d:'+day,1);planSave()};draw()}
/* CLEAR DONE, at the end of ALL when something is ticked: asks, then deletes every ticked to-do. */
function clearDone(){const n=PLAN.filter(x=>x.done).length;askDelete(planHero({text:`${n} done to-do${n===1?'':'s'}`}),()=>{PLAN=PLAN.filter(x=>!x.done);planSave()},'Yes, clear')}
function bindPlan(){const cl=$('#fxClr');if(cl)tapKey(cl,clearDone);const day=UI.plan.tab==='day';$('#fxNewP').onclick=()=>day?calPop(null,dayAdd):planEdit(null);
 $$('[data-pt]').forEach(b=>b.onclick=()=>{if(UI.plan.tab!==b.dataset.pt){UI.plan.tab=b.dataset.pt;render()}});
 $$('[data-f]').forEach(e=>tapKey(e,()=>{const f=e.dataset.f;if(UI.plan.tab==='todo')UI.plan.sec=UI.plan.sec===f?'':f;else foldSet(f,!planOpen(f));planDraw()}));
 $$('[data-add]').forEach(e=>tapKey(e,()=>dayAdd(e.dataset.add)));
 $$('[data-p]').forEach(el=>{const x=PLAN.find(y=>y.id===el.dataset.p);tapKey(el.querySelector('.ck'),()=>{x.done=!x.done;planSave()});el.querySelectorAll('p,.fx-k').forEach(e=>e.onclick=()=>planPop(x));const b=el.querySelector('[data-tie]');if(b)b.onclick=()=>{const t=tieOf(x);if(t)opts.show.open(t.b,x.tie,t.set)}})}
function bindBuild(){
 $$('[data-tab]').forEach(b=>b.onclick=()=>{DB.tab=b.dataset.tab;UI.chain=null;save();render()});
 $$('[data-sort]').forEach(b=>b.onclick=()=>sortPop(b.dataset.sort));
 if($('#fxNewB'))$('#fxNewB').onclick=()=>blockEditor(null);
 $$('[data-b]').forEach(el=>el.onclick=()=>blockPop(el.dataset.b));
 if($('#fxNewC'))$('#fxNewC').onclick=()=>opts.share?newChainPop():newChain();
 $$('[data-c]').forEach(el=>el.onclick=()=>chainPop(el.dataset.c));
 $$('[data-s]').forEach(el=>el.onclick=()=>showPop(el.dataset.s));$$('[data-am]').forEach(el=>el.onclick=e=>{e.stopPropagation();opts.reh.add(el.dataset.am)});$$('.fx-added').forEach(el=>el.onclick=()=>opts.reh.edit(el.dataset.add));
 $$('[data-rs]').forEach(el=>el.onclick=()=>rehShowPop(el.dataset.rs));
 if($('#fxDay'))$('#fxDay').onclick=dayPop;
 if($('#fxBGrid'))bindBuilder();}

/* --- popups (shared) --- */
function openPop(html,o){o=o||{};closePop(true);const ov=document.createElement('div');ov.className='fx-ov '+(o.pos||'');
 ov.innerHTML=`<div class="fx-card ${o.cls||''}" ${o.style?`style="${o.style}"`:''}>${html}</div>`;root.appendChild(ov);pop={ov,onClose:o.onClose,lit:o.lit,fit:o.fit};fitPop();
 ov.addEventListener('click',e=>{if(e.target===ov)closePop()});if(o.lit)o.lit.classList.add('fx-lit');return ov.firstElementChild}
/* fit: the popup sits right over the page's panel, under the top row ('full': as tall as it too). On a phone held sideways it starts at the top, to leave room for the keyboard. */
function fitPop(){if(!pop||!pop.fit)return;const q=$('.fx-panel');if(!q)return;const o=root.getBoundingClientRect(),r=q.getBoundingClientRect(),low=o.height<500,t=low?14:r.top-o.top,c=pop.ov.firstElementChild,st=(e,k,v)=>e.style.setProperty(k,v,'important');
 st(pop.ov,'padding',`${t}px 0 0`);st(pop.ov,'align-items','flex-start');st(c,'width',Math.min(r.width,520)+'px');st(c,'max-width','none');if(pop.fit==='full'){st(c,'height',(low?o.height-28:r.height)+'px');st(c,'max-height','none')}}
function closePop(silent){if(hear)hear.drop();if(!pop)return;const p=pop;pop=null;p.ov.remove();if(p.lit)p.lit.classList.remove('fx-lit');if(!silent&&p.onClose)p.onClose()}
function sortPop(w){const cur=w==='B'?DB.sortB:DB.sortC;const card=openPop([['name','Name'],['created','Created'],['tempo','Tempo']].map(([k,l])=>`<button class="big ${cur===k?'fx-act':'fx-ch'}" data-k="${k}">${cur===k?'✓ ':''}${l}</button>`).join(''));
 card.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{if(w==='B')DB.sortB=b.dataset.k;else DB.sortC=b.dataset.k;save();render()})}
/* Same choices everywhere, same order: Edit, Duplicate, then the red one, which always asks first. */
function askDelete(hero,yes,label){openPop(hero+`<button class="big yes" id="pY">${label||'Yes, delete'}</button>`).querySelector('#pY').onclick=yes}
/* Take it out of the list itself: with opts.store the lists belong to the main app, and a new list would never be saved. */
function drop(list,x){const i=list.indexOf(x);if(i>=0)list.splice(i,1)}
function blockPop(id){const b=blk(id);if(!b)return;const card=openPop(tileBlock(b,null,'hero')+`<button class="big fx-act" id="pE">${BI.edit}Edit</button><button class="big fx-ch" id="pD">${BI.dup}Duplicate</button><button class="big fx-ch del" id="pX">${BI.del}Delete</button>`);
 card.querySelector('#pX').onclick=()=>askDelete(tileBlock(b,null,'hero'),()=>{
  drop(DB.blocks,b);DB.chains.forEach(c=>c.items=c.items.filter(it=>!(it.t==='ref'&&it.id===b.id)));save();render()});
 card.querySelector('#pE').onclick=()=>blockEditor(id);
 card.querySelector('#pD').onclick=()=>{const n=dupBlock(b);save();render();toast(`Made “${n.name}”`)}}
function dupBlock(b){const n=JSON.parse(JSON.stringify(b));n.id=uid('b');n.created=Date.now();n.name=copyName(b.name,saved(DB.blocks).map(x=>x.name));DB.blocks.push(n);return n}
function copyName(n,all){let k=2,base=n.replace(/ \d+$/,'');let m=`${base} ${k}`;while(all.includes(m))m=`${base} ${++k}`;return m}
/* the part of the show a saved chain goes with: SONGS lists it right under that part (c.part). None: it stays in PRACTICE */
function partPop(c){const A=opts.reh.parts(),now=A.includes(c.part)?c.part:'',card=openPop(cardChain(c,'','style="cursor:default"')+['',...A].map(p=>`<button class="big ${p===now?'fx-act':'fx-ch'}" data-p="${esc(p)}">${p===now?'✓ ':''}${p?esc(p):'No part'}</button>`).join(''),{cls:'fx-two'});
 card.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{if(b.dataset.p)c.part=b.dataset.p;else delete c.part;save();render();toast(b.dataset.p?`“${c.name}” is under ${c.part}`:`“${c.name}” is in Practice`)})}
function chainPop(id){const c=chn(id);if(!c)return;if(c.reh)return rehPop(c);const card=openPop(cardChain(c,'','style="cursor:default"')+`<button class="big fx-act" id="pE">${BI.edit}Edit</button>${opts.reh?`<button class="big fx-ch" id="pH">${BI.plus}Add to Rehearsal</button>`:''}${opts.reh&&opts.reh.parts().length?`<button class="big fx-ch" id="pP">${BI.link}${opts.reh.parts().includes(c.part)?'Goes with '+esc(c.part):'Goes with a part'}</button>`:''}<button class="big fx-ch" id="pD">${BI.dup}Duplicate</button>${opts.share?`<button class="big fx-ch" id="pS">${BI.share}Share</button>`:''}<button class="big fx-ch del" id="pX">${BI.del}Delete</button>`,{cls:'fx-two'});
 if(opts.share)card.querySelector('#pS').onclick=()=>shareChain(c);
 if(opts.reh)card.querySelector('#pH').onclick=()=>rehAdd(c);
 if(card.querySelector('#pP'))card.querySelector('#pP').onclick=()=>partPop(c);
 card.querySelector('#pX').onclick=()=>askDelete(cardChain(c,'','style="cursor:default"'),()=>{
  if(DB.loaded===c.id)unloadChain();if(opts.store&&opts.store.dropChain)opts.store.dropChain(DB.chains.indexOf(c));drop(DB.chains,c);DB.chains.forEach(x=>x.items=x.items.filter(it=>!(it.t==='chain'&&it.id===c.id)));DB.slots=DB.slots.map(s=>s===c.id?null:s);UI.chain=null;save();render()});
 card.querySelector('#pE').onclick=()=>{UI.chain=id;render()};
 card.querySelector('#pD').onclick=()=>{const n=JSON.parse(JSON.stringify(c));n.id=uid('c');n.created=Date.now();n.name=copyName(c.name,saved(DB.chains).map(x=>x.name));DB.chains.push(n);save();render();toast(`Made “${n.name}”`)}}

/* --- REHEARSAL: chains picked for one day (opts.reh; the list and the day live in Rehearsal.html, see REH there).
   A saved chain goes in as a copy. The copy uses the saved blocks until one is changed; then it gets its own (sub), so nothing saved is ever changed from here. --- */
const isDay=c=>!!(c.reh||c.sub);
/* everything that would differ from the saved chain it came from */
function daySig(c){return JSON.stringify([c.name,c.items.map(it=>{
 if(it.t==='ref'){const b=blk(it.id);return b&&b.sub?['b',b.name,b.ts,b.a,b.b,b.bars,b.crv||'lin']:['r',it.id]}
 if(it.t==='chain'){const n=chn(it.id);return n&&n.sub?(daySig(n)===n.sig?['c',n.src]:['n',daySig(n)]):['c',it.id]}
 return it})])}
function rehNew(){const R=opts.reh;if(!R.list().length)R.d.day=R.day()}
function rehAdd(c){const R=opts.reh;R.purge();if(DB.chains.some(x=>x.reh&&x.src===c.id&&daySig(x)===daySig(c))){closePop();toast('Already in Rehearsal');return}
 rehNew();const n=JSON.parse(JSON.stringify(c));n.id=uid('c');n.reh=Date.now();n.src=c.id;n.sig=daySig(n);DB.chains.push(n);R.save();save();render();toast('Added to Rehearsal')}
function showPop(id){const R=opts.reh,card=openPop(cardShow(id,'style="cursor:default"')+`<button class="big fx-act" id="pH">${BI.plus}Add to Rehearsal</button>`);
 card.querySelector('#pH').onclick=()=>{R.purge();const s=R.showId(id);if(R.d.shows.some(x=>x.s===s)){closePop();toast('Already in Rehearsal');return}
  rehNew();R.d.shows.push({s,k:Date.now()});R.save();render();toast('Added to Rehearsal')}}
function rehShowPop(s){const R=opts.reh,hero=cardShow(s,'style="cursor:default"');
 openPop(hero+`<button class="big fx-ch del" id="pX">${BI.del}Remove</button>`).querySelector('#pX').onclick=()=>askDelete(hero,()=>{const i=R.d.shows.findIndex(x=>x.s===s);if(i>=0)R.d.shows.splice(i,1);R.save();render()},'Yes, remove')}
function rehPop(c){const R=opts.reh,hero=cardChain(c,'','style="cursor:default"'),chg=daySig(c)!==c.sig;
 const card=openPop(hero+`<button class="big fx-act" id="pE">${BI.edit}Edit</button>${chg?`<button class="big fx-ch" id="pV">${BI.plus}Save to Practice</button>`:''}<button class="big fx-ch del" id="pX">${BI.del}Remove</button>`);
 card.querySelector('#pE').onclick=()=>{UI.chain=c.id;render()};
 if(chg)card.querySelector('#pV').onclick=()=>{const n=rehKeep(c);c.sig=daySig(c);save();render();toast(`Saved “${n.name}” to Practice`)};
 card.querySelector('#pX').onclick=()=>askDelete(hero,()=>{opts.store.dropChain(DB.chains.indexOf(c));drop(DB.chains,c);R.tidy();save();render()},'Yes, remove')}
/* a saved chain made from the day's copy, with saved blocks and chains of its own for whatever was changed */
function rehKeep(c){const made={},free=(n,l)=>{const all=saved(l).map(x=>x.name),base=n.replace(/ \(\d+\)$/,'');let m=n,k=2;while(all.includes(m))m=`${base} (${k++})`;return m};
 const items=c.items.map(it=>{const o=JSON.parse(JSON.stringify(it));if(!it.id)return o;if(made[it.id]){o.id=made[it.id];return o}
  if(it.t==='ref'){const b=blk(it.id);if(b&&b.sub){const n=JSON.parse(JSON.stringify(b));delete n.sub;n.id=uid('b');n.created=Date.now();n.name=free(b.name,DB.blocks);DB.blocks.push(n);o.id=n.id}}
  else{const x=chn(it.id);if(x&&x.sub)o.id=daySig(x)===x.sig&&chn(x.src)?x.src:rehKeep(x).id}
  made[it.id]=o.id;return o});
 const n={id:uid('c'),name:free(c.name,DB.chains),created:Date.now(),items,v2:1};DB.chains.push(n);return n}
/* changing something inside a day's chain: point the chain at its own copy of it */
function dayOwn(c,was,id){c.items.forEach(it=>{if(it.id===was)it.id=id})}
function dayChain(c,id){const x=chn(id);if(!x||x.sub||!isDay(c))return id;const n=JSON.parse(JSON.stringify(x));n.id=uid('c');n.sub=1;n.src=x.id;n.sig=daySig(n);DB.chains.push(n);dayOwn(c,id,n.id);save();return n.id}
function dayPop(){const R=opts.reh,D=[0,1,2,3,4,5,6].map(k=>R.day(k)),card=openPop(D.map(d=>`<button class="big ${d===R.d.day?'fx-act':'fx-ch'}" data-d="${d}">${d===R.d.day?'✓ ':''}${R.label(d)}</button>`).join(''));
 card.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{R.d.day=b.dataset.d;R.save();render()})}

function newChain(){const c={id:uid('c'),name:'New chain',created:Date.now(),items:[],v2:1};DB.chains.push(c);save();UI.chain=c.id;render();chainName(c.id,true)}

/* --- sharing (free version, opts.share): the whole chain rides inside the link or the QR code, nothing is stored online.
   The packing, checking and adding is FCPack in Rehearsal.html, the same format the phone saves in. --- */
const NAMEK='fc_name';
function shareChain(c){if(!flat(c.items).some(x=>x.it.t!=='div')){closePop();toast('Add a block first');return}
 let me='';try{me=localStorage.getItem(NAMEK)||''}catch(e){}if(me){shareHow(c,me);return}
 const card=openPop(`<div class="fx-name"><span class="fx-lab">YOUR NAME</span><input id="sN" maxlength="30" autocomplete="name"></div><button class="big fx-act" id="sS">${BI.share}Share</button>`,{pos:'top'});
 const inp=card.querySelector('#sN');inp.focus();
 const ok=()=>{const n=inp.value.trim();if(!n){inp.focus();return}try{localStorage.setItem(NAMEK,n)}catch(e){}shareHow(c,n)};
 card.querySelector('#sS').onclick=ok;inp.onkeydown=e=>{if(e.key==='Enter')ok()}}
async function shareHow(c,me){let link='';try{link=FCPack.link(await FCPack.shareOut(c,DB.blocks,DB.chains,me))}catch(e){console.warn(e);closePop();toast('This chain can’t be shared');return}
 const hero=cardChain(c,'','style="cursor:default"');
 const card=openPop(hero+`<button class="big fx-act" id="sL">${BI.link}Send link</button><button class="big fx-ch" id="sQ">${BI.qr}QR code</button>`);
 card.querySelector('#sL').onclick=()=>sendLink(c,link);
 card.querySelector('#sQ').onclick=async()=>{let q='';try{q=await qrSvg(link)}catch(e){console.warn(e);toast('Too big for a QR code. Use Send link.');return}openPop(hero+`<div class="fx-qr">${q}</div>`)}}
/* phones: a text message with the link in it. Anything else: copy the link. */
function sendLink(c,link){const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
 if(ios||/Android/.test(ua)){closePop();location.href=`sms:${ios?'&':'?'}body=${encodeURIComponent(`${c.name} (Field Commander chain): ${link}`)}`;return}
 const show=()=>{const i=openPop(`<div class="fx-name"><span class="fx-lab">LINK</span><input readonly value="${esc(link)}"></div>`).querySelector('input');i.focus();i.select()};
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(link).then(()=>{closePop();toast('Link copied')},show);else show()}
let qrLib=null;
function qrSvg(text){if(!qrLib)qrLib=new Promise((ok,no)=>{const s=document.createElement('script');s.src='/fc-qr.js';s.onload=ok;s.onerror=()=>{qrLib=null;no(new Error('no qr'))};document.head.appendChild(s)});
 return qrLib.then(()=>{const q=qrcode(0,'L');q.addData(text);q.make();const n=q.getModuleCount();let d='';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x)){let w=1;while(x+w<n&&q.isDark(y,x+w))w++;d+=`M${x} ${y}h${w}v1h-${w}z`;x+=w}
  return `<svg viewBox="-2 -2 ${n+4} ${n+4}" shape-rendering="crispEdges" role="img" aria-label="QR code"><path fill="#000" d="${d}"/></svg>`})}
function newChainPop(){const card=openPop(`<button class="big fx-act" id="nC">${BI.plus}New chain</button><button class="big fx-ch" id="nP">${BI.paste}Paste a shared chain</button>`);
 card.querySelector('#nC').onclick=newChain;
 card.querySelector('#nP').onclick=async()=>{let t='';try{t=await navigator.clipboard.readText()}catch(e){}const k=FCPack.code(t);if(k)incoming(k);else pasteBox()}}
/* the phone wouldn't hand over the copied link, or it wasn't one: paste it by hand */
function pasteBox(){const card=openPop(`<div class="fx-name"><span class="fx-lab">LINK</span><input id="nL" placeholder="Paste it here" autocomplete="off"></div>`,{pos:'top'}),inp=card.querySelector('#nL');inp.focus();
 inp.oninput=()=>{const k=FCPack.code(inp.value);if(k)incoming(k);else if(inp.value.trim().length>12)toast('That isn’t a shared chain')}}
async function incoming(k){let d;try{d=await FCPack.shareIn(k)}catch(e){console.warn(e);closePop();toast('That link didn’t work. Ask for a new one.');return}
 const B=DB.blocks,L=DB.chains;let hero='';try{DB.blocks=d.blocks;DB.chains=d.chains;hero=cardChain(d.chain,'','style="cursor:default"')}finally{DB.blocks=B;DB.chains=L}
 DB.tab='chains';UI.chain=null;render();
 openPop(`<div class="fx-ttl fx-from">${esc(d.from||'Someone')}<br>shared a chain</div>`+hero+`<button class="big fx-act" id="gA">${BI.plus}Add to my chains</button>`).querySelector('#gA').onclick=()=>{
  const m=FCPack.merge(d,DB.blocks,DB.chains);if(m.added)save();render();toast(m.added?`Added “${m.chain.name}”`:'You already have this chain')}}

/* --- block editor --- */
const CRVK=['lin','early','late','s'];
function crvIcon(k,up){const f=CRV[k]||CRV.lin,w=18,h=14,pts=[];for(let i=0;i<=20;i++){const t=i/20,y=f(t);pts.push((2+t*(w-4)).toFixed(1)+','+(up?h-2-y*(h-4):2+y*(h-4)).toFixed(1))}
 return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polyline points="${pts.join(' ')}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`}
/* host: where it opens when BUILD isn't (Show Setup). A computer's keyboard types into it too. */
function numPad(lab,cur,lo,hi,unit,done,host){let v='';const ov=document.createElement('div');ov.className='fx-kp-ov';
 ov.innerHTML=`<div class="fx-kp"><div class="lab">${lab}</div><div class="val"><span>${cur}</span><i></i></div><div class="rng">${lo} to ${hi} ${unit}</div><div class="g">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-n="${n}">${n}</button>`).join('')}<button class="dk" data-c>C</button><button data-n="0">0</button><button class="dk" data-bk>⌫</button></div><div class="r"><button class="cn">Cancel</button><button class="ok">Set</button></div></div>`;
 (host||root).appendChild(ov);const sp=ov.querySelector('.val span'),show=()=>{sp.textContent=v};show();
 const add=n=>{if(v.length<3){v=(v+n).replace(/^0+/,'');show()}},bk=()=>{v=v.slice(0,-1);show()};ov.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>add(b.dataset.n));
 ov.querySelector('[data-c]').onclick=()=>{v='';show()};ov.querySelector('[data-bk]').onclick=bk;
 const close=()=>{ov.remove();removeEventListener('keydown',key,true)},key=e=>{if(!ov.isConnected){close();return}if(e.metaKey||e.ctrlKey||e.altKey)return;e.stopPropagation();e.preventDefault();if(/^\d$/.test(e.key))add(e.key);else if(e.key==='Backspace')bk();else if(e.key==='Enter'&&!e.repeat)ok();else if(e.key==='Escape')close()};addEventListener('keydown',key,true);ov.querySelector('.cn').onclick=close;ov.addEventListener('click',e=>{if(e.target===ov)close()});
 const ok=()=>{close();if(v!=='')done(Math.max(lo,Math.min(hi,+v)))};ov.querySelector('.ok').onclick=ok}
/* day: the REHEARSAL chain it was opened from; a saved block then stays as it is and the chain gets its own */
function blockEditor(id,after,day){const src=id?blk(id):null;const e=src?JSON.parse(JSON.stringify(src)):{id:null,name:'',ts:[4,4],a:120,b:120,bars:4,chg:'smooth',crv:'lin'};let two=e.a!==e.b;
 const tile=()=>tileBlock(Object.assign({},e,{name:e.name||'Name'}));
 const card=openPop('',{cls:'wide fx-ed',onClose:after});
 const draw=()=>{const tsI=TSL.indexOf(e.ts.join('/'));
  card.innerHTML=`<div class="in"><div class="fx-name"><span class="fx-lab">NAME</span><input id="eN" maxlength="24" placeholder="Name" value="${esc(e.name)}"></div>
   <span class="fx-lab">METER</span><div class="fx-mtr"><button class="fx-ch ar" data-sc="-1">‹</button><div class="fx-mtrl" id="eM">${TSL.map(t=>`<button class="fx-ch ${t===e.ts.join('/')?'on':''}" data-ts="${t}">${t}</button>`).join('')}</div><button class="fx-ch ar" data-sc="1">›</button></div>
   ${two?`<div class="fx-two"><div class="fx-box"><span class="fx-lab">START</span><b data-v="a">${e.a}</b><div class="pm"><button class="fx-act" data-k="a" data-d="-1">−</button><button class="fx-act" data-k="a" data-d="1">+</button></div></div>
     <div class="fx-box"><button class="fx-x" id="eX" aria-label="Remove end tempo">✕</button><span class="fx-lab">END</span><b data-v="b">${e.b}</b><div class="pm"><button class="fx-act" data-k="b" data-d="-1">−</button><button class="fx-act" data-k="b" data-d="1">+</button></div></div></div>`
   :`<div class="fx-box fx-tbox"><span class="fx-lab">TEMPO</span><div class="fx-stp"><button class="fx-act" data-k="ab" data-d="-1">−</button><b data-v="a">${e.a}</b><button class="fx-act" data-k="ab" data-d="1">+</button></div><button class="fx-ch fx-addon" id="eEnd">+ END TEMPO</button></div>`}
   <div class="fx-box"><span class="fx-lab">BARS</span><div class="fx-stp"><button class="fx-act" data-k="bars" data-d="-1">−</button><b data-v="bars">${e.bars}</b><button class="fx-act" data-k="bars" data-d="1">+</button></div></div>
   <div class="fx-edb">${tile()}<div class="btns">${two?`<div class="fx-cv">${CRVK.map(k=>`<button data-crv="${k}" class="${(e.crv||'lin')===k?'on':''}" aria-label="${k}">${crvIcon(k,e.b>e.a)}</button>`).join('')}</div>`:''}<button class="fx-act" id="eS">Save</button></div></div></div>`;
  const nm=card.querySelector('#eN');nm.oninput=()=>{e.name=nm.value;const t=card.querySelector('.fx-edb .fx-t b');if(t)t.textContent=e.name||'Name'};
  const ml=card.querySelector('#eM');ml.style.scrollBehavior='auto';const on=ml.querySelector('.on');if(on)ml.scrollLeft=Math.max(0,on.offsetLeft-ml.offsetLeft-on.offsetWidth);ml.style.scrollBehavior='';
  card.querySelectorAll('[data-sc]').forEach(b=>b.onclick=()=>{ml.scrollLeft+= +b.dataset.sc*ml.clientWidth*0.6});
  card.querySelectorAll('[data-ts]').forEach(b=>b.onclick=()=>{e.ts=b.dataset.ts.split('/').map(Number);const sl=ml.scrollLeft;draw();card.querySelector('#eM').style.scrollBehavior='auto';card.querySelector('#eM').scrollLeft=sl});
  card.querySelectorAll('[data-d]').forEach(b=>hold(b,()=>{const k=b.dataset.k,d=+b.dataset.d;
   if(k==='bars')e.bars=Math.max(1,Math.min(64,e.bars+d));else if(k==='ab'){e.a=e.b=Math.max(30,Math.min(300,e.a+d))}else e[k]=Math.max(30,Math.min(300,e[k]+d));
   card.querySelectorAll('[data-v]').forEach(v=>v.textContent=e[v.dataset.v]);const pv=card.querySelector('.fx-edb .fx-t');if(pv)pv.outerHTML=tile();cvDraw()}));
  const cvDraw=()=>card.querySelectorAll('[data-crv]').forEach(b=>b.innerHTML=crvIcon(b.dataset.crv,e.b>e.a));
  card.querySelectorAll('[data-crv]').forEach(b=>b.onclick=()=>{e.crv=b.dataset.crv;card.querySelectorAll('[data-crv]').forEach(x=>x.classList.toggle('on',x===b))});
  card.querySelectorAll('b[data-v]').forEach(v=>v.onclick=()=>{const k=v.dataset.v,isB=k==='bars';
   numPad(isB?'BARS':!two?'TEMPO':k==='a'?'START':'END',e[k],isB?1:30,isB?64:300,isB?'bars':'BPM',n=>{if(isB)e.bars=n;else if(!two)e.a=e.b=n;else e[k]=n;draw()})});
  const en=card.querySelector('#eEnd');if(en)en.onclick=()=>{two=true;e.b=Math.min(300,e.a+20);draw()};
  const ex=card.querySelector('#eX');if(ex)ex.onclick=()=>{two=false;e.b=e.a;draw()};
  card.querySelector('#eS').onclick=()=>{e.name=(e.name||'').trim()||'Block';const v={name:e.name,ts:e.ts,a:e.a,b:e.b,bars:e.bars,crv:e.crv||'lin'};if(src&&day&&!src.sub){if(Object.keys(v).some(k=>JSON.stringify(v[k])!==JSON.stringify(k==='crv'?src.crv||'lin':src[k]))){const n=Object.assign(JSON.parse(JSON.stringify(src)),v,{id:uid('b'),sub:1});DB.blocks.push(n);dayOwn(day,src.id,n.id)}}else if(src){Object.assign(src,v)}else{e.id=uid('b');e.created=Date.now();DB.blocks.push(e)}
   save();const a=after;pop.onClose=null;closePop(true);render();if(a)a()};};
 draw()}
function hold(btn,fn){let t1=0,t2=0;const end=()=>{clearTimeout(t1);clearInterval(t2)};
 btn.onpointerdown=ev=>{ev.preventDefault();fn();t1=setTimeout(()=>{t2=setInterval(()=>{const b=document.body.contains(btn);if(!b){end();return}fn()},80)},420)};
 btn.onpointerup=btn.onpointerleave=btn.onpointercancel=end;}

/* --- chain builder --- */
function bindBuilder(){const c=chn(UI.chain),grid=$('#fxBGrid');
 $('#fxCName').onclick=()=>chainName(c.id,false);
 $('#fxAddEnd').onclick=()=>addPop(c,null);
 $('#fxBPlay').onclick=()=>{if(!flat(c.items).some(x=>x.it.t!=='div')){toast('Add a block first');return}if(opts.store){opts.onPlay&&opts.onPlay(c.id);return}loadChain(c.id);DB.mode='run';save();render();playChain()};
 grid.querySelectorAll('[data-i]').forEach(el=>{el.onclick=()=>{if(drag.moved)return;itemPop(c,+el.dataset.i,el)};dragHook(el,c)})}
function itemPop(c,i,el){const it=c.items[i];if(!it)return;const r=el.getBoundingClientRect(),rr=root.getBoundingClientRect();const lower=(r.top+r.height/2-rr.top)>rr.height*0.5;
 const canEdit=it.t==='ref'||it.t==='div'||it.t==='chain';
 const card=openPop(`<button class="big fx-ch" id="pI">${BI.plus}Insert after</button>${canEdit?`<button class="big fx-act" id="pE">${BI.edit}Edit</button>`:''}<button class="big fx-ch" id="pD">${BI.dup}Duplicate</button><button class="big fx-ch del" id="pR">${BI.del}Remove</button>`,{pos:lower?'top':'bot',lit:el,style:'padding:10px 20px 20px'});
 card.querySelector('#pI').onclick=()=>addPop(c,i);
 if(canEdit)card.querySelector('#pE').onclick=()=>{if(it.t==='ref')blockEditor(it.id,undefined,isDay(c)?c:null);else if(it.t==='div')markerName(c,i);else{UI.chain=dayChain(c,it.id);render()}};
 card.querySelector('#pD').onclick=()=>{c.items.splice(i+1,0,JSON.parse(JSON.stringify(it)));save();render()};
 card.querySelector('#pR').onclick=()=>{const hero=it.t==='div'?`<div class="fx-mk hero">⚑ ${esc(it.name||'Marker')}</div>`:tileItem(it,numOf(c,i),'hero');
  askDelete(hero,()=>{c.items.splice(i,1);save();render()},'Yes, remove')}}
function numOf(c,i){let n=0;for(let k=0;k<=i;k++)if(c.items[k].t!=='div')n++;return c.items[i].t==='div'?null:n}
function markerName(c,i){const it=c.items[i];const lit=$(`#fxBGrid [data-i="${i}"]`);const r=lit&&lit.getBoundingClientRect(),rr=root.getBoundingClientRect();const lower=r&&(r.top-rr.top)>rr.height*0.5;
 const card=openPop(`<div class="fx-nm"><span>⚑</span><input id="mN" maxlength="30" value="${esc(it.name||'Marker')}"></div><button class="big fx-act" id="mS">Save</button>`,{pos:lower?'top':'bot',lit});
 const inp=card.querySelector('#mN');inp.focus();inp.select();
 const ok=()=>{it.name=inp.value.trim()||'Marker';save();render()};card.querySelector('#mS').onclick=ok;inp.onkeydown=e=>{if(e.key==='Enter')ok()}}
function chainName(id,isNew){const c=chn(id);const card=openPop(`<div class="fx-nm">${ICON.chains}<input id="cN" maxlength="30" value="${esc(c.name)}"></div><button class="big fx-act" id="cS">Save</button>`,{pos:'top'});
 const inp=card.querySelector('#cN');inp.focus();inp.select();
 const ok=()=>{c.name=inp.value.trim()||'Chain';save();render()};card.querySelector('#cS').onclick=ok;inp.onkeydown=e=>{if(e.key==='Enter')ok()};}
/* + ADD popup. at=null: tap adds to the end. at=i: Insert after item i (strip + INSERT). */
function addPop(c,at){const st={side:'blocks',src:'user',pick:null};const ins=at!=null;
 const card=openPop('',{cls:'wide',pos:'bot',style:`height:${Math.min(600,root.clientHeight-70)}px;padding:14px;gap:10px`});
 const pickTile=()=>{if(!st.pick)return `<div class="fx-t slot"><span>+</span><small>PICK ONE</small></div>`;return tileItem(st.pick,null,'pk')};
 const draw=()=>{let strip='';if(ins){const cur=c.items[at],nx=c.items[at+1];
   const t=it=>it?tileItem(it,it.t==='div'?null:numOf(c,c.items.indexOf(it)),''):'<div></div>';
   strip=`<div class="fx-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));padding:0 12%;flex:none">${t(cur)}${pickTile()}${nx?t(nx):'<div></div>'}</div>
    <button class="fx-act fx-insb" id="aIns" ${st.pick?'':'disabled'}>INSERT</button><div class="fx-sep"></div>`}
  let body='';
  if(st.side==='blocks'&&st.src==='user'){const list=sorted(saved(DB.blocks),DB.sortB,b=>b.a);
   body=`<div class="fx-grid">${blockSections(list,b=>{const pk=st.pick&&st.pick.t==='ref'&&st.pick.id===b.id;return tileBlock(b,null,(pk?'pk':'')+'" data-ab="'+b.id).replace('<b>',pk?'<i class="ck">✓</i><b>':'<b>')})}</div>`}
  else if(st.side==='blocks'){body=`<div class="fx-grid">${['loop','stop','hold','div'].map(k=>{const pk=st.pick&&st.pick.t===k;return tilePreset(k,PRE[k].sub,null,(pk?'pk':'')+'" data-ap="'+k).replace('<b>',pk?'<i class="ck">✓</i><b>':'<b>')}).join('')}</div>`}
  else{body=`<div class="fx-grid">${sorted(saved(DB.chains),DB.sortC,()=>0).map(x=>{const bad=has(x.id,c.id);const pk=st.pick&&st.pick.t==='chain'&&st.pick.id===x.id;
    return bad?tileChain(x,null,'off',x.id===c.id?'this chain':'has this chain'):tileChain(x,null,(pk?'pk':'')+'" data-ac="'+x.id).replace('<svg',pk?'<i class="ck">✓</i><svg':'<svg')}).join('')}</div>`}
  card.innerHTML=strip+`<div class="fx-seg"><button data-side="blocks" class="${st.side==='blocks'?'on':''}">BLOCKS</button><button data-side="chains" class="${st.side==='chains'?'on':''}">CHAINS</button></div>`+
   (st.side==='blocks'?`<div class="fx-seg" style="width:70%;align-self:center"><button data-src="user" class="${st.src==='user'?'on':''}">USER</button><button data-src="presets" class="${st.src==='presets'?'on':''}">PRESETS</button></div>`:'')+
   `<div class="fx-addbody">${body}</div>`;
  card.querySelectorAll('[data-side]').forEach(b=>b.onclick=()=>{st.side=b.dataset.side;draw()});
  card.querySelectorAll('[data-src]').forEach(b=>b.onclick=()=>{st.src=b.dataset.src;draw()});
  const take=it=>{if(ins){st.pick=it;draw()}else{c.items.push(it);save();render()}};
  card.querySelectorAll('[data-ab]').forEach(el=>el.onclick=()=>take({t:'ref',id:el.dataset.ab}));
  card.querySelectorAll('[data-ap]').forEach(el=>el.onclick=()=>{const k=el.dataset.ap;take(k==='stop'?{t:'stop',n:4}:k==='hold'?{t:'hold',n:2,sec:0}:k==='div'?{t:'div',name:'Marker'}:{t:'loop'})});
  card.querySelectorAll('[data-ac]').forEach(el=>el.onclick=()=>take({t:'chain',id:el.dataset.ac}));
  const ib=card.querySelector('#aIns');if(ib&&st.pick)ib.onclick=()=>{c.items.splice(at+1,0,st.pick);save();render()}};
 draw()}
/* press and drag to reorder */
const drag={el:null,on:false,moved:false,t:0,x:0,y:0,g:null,bar:null,from:-1,to:-1};
function dragHook(el,c){el.addEventListener('pointerdown',e=>{if(e.button)return;drag.el=el;drag.on=false;drag.moved=false;drag.x=e.clientX;drag.y=e.clientY;drag.from=+el.dataset.i;clearTimeout(drag.t);drag.t=setTimeout(()=>dragStart(),380)})}
function dragStart(){const el=drag.el;if(!el||drag.on)return;drag.on=true;drag.moved=true;const rr=root.getBoundingClientRect(),r=el.getBoundingClientRect();
 const g=el.cloneNode(true);g.classList.add('fx-ghost');g.style.width=r.width+'px';g.style.height=r.height+'px';g.style.left=(r.left-rr.left)+'px';g.style.top=(r.top-rr.top)+'px';root.appendChild(g);drag.g=g;
 const bar=document.createElement('div');bar.className='fx-ins';bar.hidden=true;root.appendChild(bar);drag.bar=bar;el.classList.add('fx-drag');try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}}
function dragMove(e){if(!drag.el)return;if(!drag.on){if(Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y)>8){clearTimeout(drag.t);drag.el=null}return}
 e.preventDefault();const rr=root.getBoundingClientRect(),g=drag.g;g.style.left=(e.clientX-rr.left-g.offsetWidth/2)+'px';g.style.top=(e.clientY-rr.top-g.offsetHeight/2)+'px';
 g.style.display='none';const u=document.elementFromPoint(e.clientX,e.clientY);g.style.display='';const t=u&&u.closest&&u.closest('#fxBGrid [data-i], #fxAddEnd');const bar=drag.bar;bar.hidden=true;drag.to=-1;if(!t)return;
 const r=t.getBoundingClientRect();const show=(l,tp,w,h)=>{bar.hidden=false;Object.assign(bar.style,{left:(l-rr.left)+'px',top:(tp-rr.top)+'px',width:w+'px',height:h+'px'})};
 if(t.id==='fxAddEnd'){drag.to=chn(UI.chain).items.length;show(r.left-4,r.top,3,r.height);return}
 const i=+t.dataset.i;if(t.classList.contains('fx-mk')){const before=e.clientY<r.top+r.height/2;drag.to=before?i:i+1;show(r.left,before?r.top-4:r.bottom+1,r.width,3)}
 else{const before=e.clientX<r.left+r.width/2;drag.to=before?i:i+1;show(before?r.left-5:r.right+2,r.top,3,r.height)}
 const sc=$('#fxBScroll');if(sc){const sr=sc.getBoundingClientRect();if(e.clientY>sr.bottom-30)sc.scrollTop+=8;else if(e.clientY<sr.top+30)sc.scrollTop-=8}}
function dragEnd(){clearTimeout(drag.t);const was=drag.on,from=drag.from,to=drag.to;if(drag.g)drag.g.remove();if(drag.bar)drag.bar.remove();if(drag.el)drag.el.classList.remove('fx-drag');
 drag.el=null;drag.on=false;drag.g=drag.bar=null;if(was){setTimeout(()=>{drag.moved=false},50);const c=chn(UI.chain);if(c&&to>=0&&to!==from&&to!==from+1){const[m]=c.items.splice(from,1);c.items.splice(to>from?to-1:to,0,m);save();render()}}}
document.addEventListener('pointermove',dragMove,{passive:false});document.addEventListener('pointerup',dragEnd);document.addEventListener('pointercancel',dragEnd);
document.addEventListener('touchmove',e=>{if(drag.on)e.preventDefault()},{passive:false});
document.addEventListener('contextmenu',e=>{if(drag.el&&root&&root.contains(e.target))e.preventDefault()});

/* ======== RUN (metronome + chains) ======== */
function drawerHTML(){const dn=ICON.up.replace('<path','<path transform="rotate(180 5 3.5)"');
 return `<button class="fx-drawer" id="fxDrawer">${dn}${ICON.chains}<span>CHAINS</span>${dn}</button>
 <div class="fx-panel"><div class="fx-lab" style="display:flex;align-items:center;gap:8px;color:var(--main)">${ICON.chains.replace('fx-ic','fx-ic" style="width:20px;height:20px')}CHAINS</div>
 <div class="fx-scroll"><div class="fx-cards">${DB.chains.map(c=>cardChain(c,DB.loaded===c.id?'pk':'',`data-pc="${c.id}"`)).join('')||'<div class="fx-empty">No chains yet. Make one in BUILD.</div>'}
 ${DB.loaded?'<button class="fx-ch del" id="fxUnl" style="width:100%;color:var(--red);letter-spacing:1.5px">⏏&nbsp; UNLOAD</button>':''}</div></div></div>
 <div class="fx-beats" id="fxBeats"></div><button class="fx-go" id="fxPlay"></button>`}
function runHTML(){if(UI.drawer)return drawerHTML();const ticks=Array.from({length:30},(_,k)=>`<i class="${k%5===0?'tm':''}"></i>`).join('');const lc=DB.loaded&&chn(DB.loaded);
 return `<div class="fx-panel fx-metp" id="fxMet"><div class="fx-st" id="fxSt"></div><div class="fx-dial" id="fxDial"><div class="fx-tk" id="fxTk">${ticks}</div><div class="fx-knob" id="fxKnob"></div><div class="fx-cen" id="fxCen"><b id="fxBpm">${DB.bpm}</b><span>BPM</span></div></div>
 <div class="fx-ctl"><div class="fx-row"><button class="fx-act" data-d="-10">−10</button><button class="fx-act" data-d="-1">−1</button><button class="fx-act" id="fxTap">TAP</button><button class="fx-act" data-d="1">+1</button><button class="fx-act" data-d="10">+10</button></div>
 <div class="fx-ts"><button class="fx-ch ar" data-sc="-1">‹</button><div class="fx-tsl" id="fxTs">${TSL.map(t=>`<button class="fx-ch" data-ts="${t}">${t}</button>`).join('')}</div><button class="fx-ch ar" data-sc="1">›</button></div></div></div>
 <button class="fx-drawer" id="fxDrawer">${ICON.up}${ICON.chains}<span>CHAINS</span>${lc?`<em>· ${esc(lc.name)}</em>`:''}${ICON.up}</button>
 <div class="fx-beats" id="fxBeats"></div>
 <button class="fx-go" id="fxPlay"></button>`}
function bindRun(){if(UI.drawer){playBtn();beats(-1);
  $('#fxDrawer').onclick=()=>{UI.drawer=false;render()};
  $('#fxPlay').onclick=()=>{if(P.on)stop();else if(DB.loaded)playChain();else startFree()};
  $$('[data-pc]').forEach(el=>el.onclick=()=>{const id=el.dataset.pc;if(DB.loaded!==id)loadChain(id);UI.drawer=false;save();render()});
  const u=$('#fxUnl');if(u)u.onclick=()=>{unloadChain();UI.drawer=false;render()};return}
 dialSize();showBpm();playBtn();status();
 $$('#fxMet [data-d]').forEach(b=>hold(b,()=>bump(+b.dataset.d)));
 $$('#fxMet [data-ts]').forEach(b=>b.onclick=()=>{if(DB.loaded)return;DB.ts=b.dataset.ts;save();showBpm();if(P.on&&!C){const f=cancelAfter(P.ctx.currentTime+0.03);if(f)P.next=f.at;P.beat=0;tick()}});
 $$('#fxMet [data-sc]').forEach(b=>b.onclick=()=>{$('#fxTs').scrollLeft+= +b.dataset.sc*140});
 $('#fxPlay').onclick=()=>{if(P.on)stop();else if(DB.loaded)playChain();else startFree()};
 $('#fxTap').onclick=()=>{if(P.on&&C){C.tap=true;tick();return}const n=performance.now();P.taps=P.taps.filter(t=>n-t<2000);P.taps.push(n);if(P.taps.length>5)P.taps.shift();
  if(P.taps.length>1){const d=(P.taps[P.taps.length-1]-P.taps[0])/(P.taps.length-1);setBpm(60000/d)}};
 const d=$('#fxDial');let last=null,acc=0;const ang=e=>{const r=d.getBoundingClientRect();return Math.atan2(e.clientX-r.left-r.width/2,-(e.clientY-r.top-r.height/2))*180/Math.PI};
 d.onpointerdown=e=>{d.setPointerCapture(e.pointerId);last=ang(e);acc=curBpm()};
 d.onpointermove=e=>{if(last==null)return;let a=ang(e),da=a-last;if(da>180)da-=360;if(da<-180)da+=360;last=a;acc+=da/10;P.ang+=da;setBpm(acc,true)};
 d.onpointerup=d.onpointercancel=()=>{last=null};
 $('#fxDrawer').onclick=()=>{UI.drawer=true;render()};
 const ts=$('#fxTs'),sel=$('#fxTs .on');ts.style.scrollBehavior='auto';if(sel){const x=sel.offsetLeft-ts.offsetLeft;if(x+sel.offsetWidth>ts.clientWidth)ts.scrollLeft=x-70}ts.style.scrollBehavior='';}
function chainsPick(){const card=openPop(`<div class="fx-cards" style="overflow-y:auto;min-height:0">${DB.chains.map(c=>cardChain(c,DB.loaded===c.id?'pk':'',`data-pc="${c.id}"`)).join('')||'<div class="fx-empty">No chains yet. Make one in BUILD.</div>'}</div>`,{style:'max-height:80%'});
 card.querySelectorAll('[data-pc]').forEach(el=>el.onclick=()=>{const id=el.dataset.pc;if(DB.loaded===id)unloadChain();else loadChain(id);save();render()});}
function curBpm(){return C?Math.round(C.show||DB.bpm):DB.bpm}
function bump(d){setBpm(curBpm()+d)}
function setBpm(v,drag){v=Math.max(30,Math.min(300,Math.round(v)));if(C){const old=curBpm();C.nudge+=v-old;C.show=v}else{DB.bpm=v;save();relay()}showBpm(drag)}
function beats(on,one){const el=$('#fxBeats');if(!el)return;const n=+(C?(C.ts||[4,4])[0]:DB.ts.split('/')[0]);
 if(el.children.length!==n){el.innerHTML=Array.from({length:n},(_,k)=>`<i>${k+1}</i>`).join('');el.classList.toggle('many',n>6)}
 [...el.children].forEach((x,k)=>{x.classList.toggle('on',k===on);x.classList.toggle('one',k===on&&k===0)})}
function showBpm(drag){const b=$('#fxBpm');if(!b)return;const v=curBpm();b.textContent=v;if(!drag)P.ang=((v-120)*10)%360;dial();
 const ts=C?(C.ts||[4,4]).join('/'):DB.ts;$$('#fxTs button').forEach(x=>x.classList.toggle('on',x.dataset.ts===ts));const tl=$('#fxTs');if(tl)tl.classList.toggle('dim',!!C);
 beats(-1);const tap=$('#fxTap');if(tap)tap.textContent=P.on&&C?'NEXT':'TAP'}
function dialSize(){const d=$('#fxDial'),pn=d&&d.parentNode;if(!pn)return;const W=pn.clientWidth-20,H=pn.clientHeight-20-pn.querySelector('.fx-ctl').offsetHeight-pn.querySelector('.fx-st').offsetHeight-16;
 const sz=Math.max(120,Math.floor(Math.min(W*0.72,H,320)));d.style.width=d.style.height=sz+'px';d.style.setProperty('--dz',sz+'px')}
function dial(){const d=$('#fxDial');if(!d)return;const w=d.clientWidth,k=$('#fxKnob'),kw=k.offsetWidth,R=w*0.325,a=(P.ang-90)*Math.PI/180;
 k.style.left=(w/2+R*Math.cos(a)-kw/2)+'px';k.style.top=(w/2+R*Math.sin(a)-kw/2)+'px';
 d.querySelectorAll('#fxTk i').forEach((e,i)=>e.style.transform=`rotate(${i*12+180+P.ang}deg) translateY(${w*0.44}px)`)}
function playBtn(){const p=$('#fxPlay');if(!p)return;p.classList.toggle('on',P.on);p.innerHTML=P.on?'■&nbsp; STOP':`${ICON.run.replace(/16/g,'22')}PLAY`}
function status(txt){const s=$('#fxSt');if(!s)return;if(txt!=null){s.textContent=txt;return}
 if(!C){s.textContent='';return}const c=chn(DB.loaded);if(!c){s.textContent='';return}const f=info(c);s.textContent=`${c.name} · ${f.n} block${f.n===1?'':'s'} · ${f.wait?'~':''}${fmt(f.t)}`}

/* ---------------- sound engine ---------------- */
/* Timing is copied from the main app (Rehearsal.html), which was tuned for accuracy:
   - clicks are scheduled on the audio clock (sample-accurate buffer sources), up to HORIZON ahead
   - the scheduler is woken by a Web Worker every TICK_MS, so it keeps going when the screen is busy or throttled
   - lights follow the sound you hear: audio clock minus the device's output delay, minus the Light sync
     nudge the main app saves (rm_vsync, same site, same setting) */
const HORIZON=0.6,TICK_MS=20;let BUF=null,worker=null,timer=0,wake=null;const queued=[];
function ac(){if(!P.ctx)P.ctx=new (window.AudioContext||window.webkitAudioContext)();mediaUnlock();if(!BUF)buildClicks();return P.ctx}
/* iPhone (copied from the main app): play as media so the clicks are heard with the ringer/silent switch off,
   and wake the audio on the first touch */
let unlockAud=null;
function silentWav(){const sr=8000,n=sr/2,b=new ArrayBuffer(44+n*2),v=new DataView(b);const w=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};
 w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
 return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))}
function mediaUnlock(){if(!root||!document.body.contains(root))return;try{if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback'}catch(e){}
 try{if(!unlockAud){unlockAud=new Audio(silentWav());unlockAud.loop=true;unlockAud.setAttribute('playsinline','');unlockAud.volume=0.01}if(unlockAud.paused)unlockAud.play().catch(()=>{})}catch(e){}
 try{if(!P.ctx)P.ctx=new (window.AudioContext||window.webkitAudioContext)();if(P.ctx.state!=='running')P.ctx.resume()}catch(e){}}
['pointerdown','touchend','keydown'].forEach(ev=>document.addEventListener(ev,mediaUnlock,{capture:true,passive:true}));
/* start only once the audio clock is really running (iPhone starts it a moment after the tap) */
function whenRunning(fn){const x=P.ctx;if(x.state==='running'){fn();return}let done=false;const go=()=>{if(done)return;done=true;fn()};x.resume().then(go).catch(go);setTimeout(()=>{if(x.state==='running')go()},300)}
function buildClicks(){const x=P.ctx,sr=x.sampleRate,amps={set:.55,bar:.5,beat:.38},F={set:1760,bar:1320,beat:1000};
 const mk=(f,amp)=>{const n=Math.round(sr*0.06),b=x.createBuffer(1,n,sr),d=b.getChannelData(0);for(let i=0;i<n;i++){const t=i/sr;d[i]=amp*Math.min(1,t/0.0015)*Math.exp(-t/0.012)*(Math.sin(2*Math.PI*f*t)+0.35*Math.sin(4*Math.PI*f*t))}return b};
 BUF={one:mk(F.bar,amps.bar),beat:mk(F.beat,amps.beat),ci:mk(F.set*1.5,.6)}}
function click(t,kind,beat){const x=P.ctx,src=x.createBufferSource();src.buffer=BUF[kind]||BUF.beat;src.connect(x.destination);src.start(Math.max(t,x.currentTime));queued.push({src,at:t,beat});if(queued.length>400)queued.splice(0,queued.length-400)}
function cancelAfter(t){let first=null;for(let k=queued.length-1;k>=0;k--){const q=queued[k];if(q.at>t){try{q.src.stop()}catch(e){}if(!first||q.at<first.at)first=q;queued.splice(k,1)}}P.q=P.q.filter(e=>e.t<=t);return first}
function outLat(){const x=P.ctx;if(!x)return 0;let l=(x.outputLatency||0)+(x.baseLatency||0);if(!x.outputLatency&&/iPhone|iPad|Macintosh/.test(navigator.userAgent)&&'ontouchend' in document)l=Math.max(l,0.04);return l}
function vsync(){try{const v=localStorage.getItem('rm_vsync');return v===null?0:(+v||0)}catch(e){return 0}}
function vNow(){return P.ctx.currentTime-outLat()-vsync()/1000}
function startTimer(){if(!worker){try{worker=new Worker(URL.createObjectURL(new Blob(['let id=0;onmessage=e=>{clearInterval(id);if(e.data>0)id=setInterval(()=>postMessage(0),e.data);}'],{type:'text/javascript'})));worker.onmessage=()=>tick()}catch(e){worker=null}}
 if(worker)worker.postMessage(TICK_MS);else timer=setInterval(tick,TICK_MS)}
async function keepAwake(on){try{if(on&&'wakeLock' in navigator&&!wake){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null})}else if(!on&&wake){await wake.release();wake=null}}catch(e){}}
function vis(ev){P.q.push(ev);if(P.q.length>400)P.q.shift()}
function startFree(){ac();whenRunning(startFree2)}
function startFree2(){stopTimers();P.on=true;P.beat=0;P.q=[];P.next=P.ctx.currentTime+0.06;startTimer();tick();loop();keepAwake(true);playBtn();showBpm()}
function tick(){if(!P.on)return;if(C)return chainTick();const beats=+DB.ts.split('/')[0];
 while(P.next<P.ctx.currentTime+HORIZON){const one=P.beat%beats===0;click(P.next,one?'one':'beat',P.beat);vis({t:P.next,one,bt:P.beat%beats});P.next+=60/DB.bpm;P.beat++}}
/* tempo or meter changed while the free metronome plays: take back the clicks queued ahead and re-lay them from the next one */
function relay(){if(!P.on||C||!P.ctx)return;const f=cancelAfter(P.ctx.currentTime+0.03);if(f){P.next=f.at;P.beat=f.beat}tick()}
function stopTimers(){if(worker)worker.postMessage(0);clearInterval(timer);timer=0;cancelAnimationFrame(P.raf);P.raf=0;if(P.ctx)cancelAfter(P.ctx.currentTime);keepAwake(false)}
function stop(){const was=P.on;P.on=false;P.endAt=0;stopTimers();P.q=[];if(C){C.show=null;resetChain()}if(root){playBtn();showBpm();if(was)status()}}
function loop(){cancelAnimationFrame(P.raf);const f=()=>{if(!P.on)return;const now=vNow();let last=null,st=null,bp=null;while(P.q.length&&P.q[0].t<=now){last=P.q.shift();if(last.st!=null)st=last.st;if(last.bpm)bp=last}
  if(last&&root){if(bp&&C){C.show=Math.round(bp.bpm);C.ts=bp.ts||C.ts;showBpm()}if(st!=null)status(st);
   if(last.one!=null){const c=$('#fxCen');if(c){c.classList.remove('beat','one');void c.offsetWidth;c.classList.add(last.one?'one':'beat');setTimeout(()=>c.classList.remove('beat','one'),110)}if(last.bt!=null)beats(last.bt)}}
  if(P.endAt&&now>=P.endAt){stop();status('Done · tap PLAY to start again');return}P.raf=requestAnimationFrame(f)};P.raf=requestAnimationFrame(f)}
/* chains */
function loadChain(id){const c=chn(id);if(!c)return;if(P.on)stop();DB.loaded=id;save();resetChain()}
function unloadChain(){if(P.on)stop();DB.loaded=null;C=null;save()}
function resetChain(){const c=DB.loaded&&chn(DB.loaded);if(!c){C=null;return}const f=flat(c.items),items=f.map(x=>x.it),segs=resolve(items);const first=segs.find(s=>s.k==='play'||s.k==='loop'||s.k==='wait');
 const keep=C&&C.id===c.id?C.nudge:0;
 C={id:c.id,f,items,segs,i:0,bar:0,beat:0,tap:false,held:false,waitEnd:0,ci:0,nudge:keep,ts:first?first.ts:[4,4],show:first?Math.round((first.a||DB.bpm)+keep):DB.bpm}}
function playChain(){if(!DB.loaded)return;const c=chn(DB.loaded);if(!c)return;resetChain();if(!C.segs.some(s=>s.k!=='div'&&s.k!=='skip')){toast('This chain is empty');return}
 ac();whenRunning(()=>{stopTimers();P.on=true;P.q=[];P.endAt=0;P.next=P.ctx.currentTime+0.08;startTimer();tick();loop();keepAwake(true);playBtn();showBpm()})}
function partOf(i){for(let k=i;k>=0;k--){const it=C.items[k];if(it.t==='div')return it.name||'Marker'}return ''}
function nameOf(i){const it=C.items[i];if(it.t==='ref'){const b=blk(it.id);return b?b.name:''}return PRE[it.t]?PRE[it.t].n:''}
function label(i,txt){const p=partOf(i);return (p?p+' · ':'')+nameOf(i)+(txt?' · '+txt:'')}
function chainTick(){const x=P.ctx,h=x.currentTime+HORIZON;let g=0;
 while(P.on&&!P.endAt&&P.next<h&&g++<300){const s=C.segs[C.i];
  if(!s){P.endAt=P.next;return}
  if(s.k==='div'||s.k==='skip'){C.i++;C.bar=C.beat=0;continue}
  if(s.k==='wait'){if(!C.held){C.held=true;C.waitEnd=s.sec?P.next+s.sec:0;vis({t:P.next,st:label(C.i,s.sec?`${s.sec}s or tap NEXT`:'tap NEXT to go on')})}
   const up=C.waitEnd&&C.waitEnd<=h;if(C.tap||up){P.next=C.tap?Math.max(P.next,x.currentTime+0.1):Math.max(P.next,C.waitEnd);C.tap=false;C.held=false;C.waitEnd=0;C.i++;C.bar=C.beat=0;C.ci=s.n||0;continue}return}
  const n=s.ts[0];
  if(C.beat===0){if(s.k==='play'&&C.bar>=s.bars){C.i++;C.bar=0;C.tap=false;continue}if(C.tap&&C.bar>0){C.tap=false;C.i++;C.bar=0;continue}}
  if(C.ci>0&&C.bar===0&&C.beat===0){const cb=Math.max(20,s.a+C.nudge),sp=span(cb,s.ts),N=C.ci;C.ci=0;
   for(let k=0;k<N;k++){click(P.next,k===0?'one':'ci');vis({t:P.next,one:k===0,bt:k%s.ts[0],bpm:cb,ts:s.ts,st:`count-off ${k+1} of ${N}`});P.next+=sp}continue}
  const bpm=Math.max(20,Math.min(400,tempoAt(s,C.bar,C.beat)+C.nudge)),sp=span(bpm,s.ts);
  click(P.next,C.beat===0?'one':'beat');
  vis({t:P.next,one:C.beat===0,bt:C.beat,bpm,ts:s.ts,st:C.beat===0?label(C.i,s.k==='loop'?'tap NEXT to go on':`bar ${C.bar+1} of ${s.bars}`):null});
  P.next+=sp;C.beat++;if(C.beat>=n){C.beat=0;C.bar++}}}

/* ---------------- public ---------------- */
let cssDone=false;const css=()=>{if(!cssDone){const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);cssDone=true}};
function mount(el,o){opts=o||{};css();
 if(opts.store)loadStore();else load();root=el;root.classList.add('fxm');UI.chain=null;UI.plan=null;if(!opts.store&&DB.loaded&&chn(DB.loaded))resetChain();else{DB.loaded=null;C=null}render()}
function resize(){if(root&&$('#fxDial')){dialSize();dial()}}
addEventListener('resize',resize);addEventListener('resize',()=>requestAnimationFrame(()=>requestAnimationFrame(fitPop)));
window.FCMet={mount,pad(...a){css();numPad(...a)},hold,incoming,plan,paste:pasteList,stop:()=>{stop()},resize,_db:()=>DB,_reset:()=>{localStorage.removeItem(KEY)},_queued:()=>queued.map(q=>q.at)};
})();
