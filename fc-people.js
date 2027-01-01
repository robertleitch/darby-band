/* PEOPLE: which drill spots have joined the band, for the director. A view inside Show Setup's screen (ssuView 'people'), opened from Show Setup and from APP SETUP.
   Each phone that joined keeps one note on the server: its spot, or ~dm and such for someone with no spot. No names and no accounts (fc-publish.js, firestore.rules). Two phones on one spot count as joined, nothing more.
   #pplTop at the top belongs to the instructors (window.FCStaff, if it is there). */
window.FCPeople=(()=>{
const CATS=[['front','Front ensemble'],['dm','Drum majors'],['alt','Alternates'],['vol','Volunteers'],['other','Other']], esc=c2Esc; let busy=false, err='', from='';
const css=document.createElement('style'); css.textContent=`#ssu .ppn{margin:0 16px 12px;font-size:14px!important;color:#5d6773}#ssu .ppn.bad{color:#9a5b00}
#ssu .pps{margin:0 16px 16px}#ssu .pph{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px}#ssu .pph b{font-size:18px!important;font-weight:600!important}#ssu .pph small{font-size:13px!important;color:#5d6773}
#ssu .ppg{display:grid;grid-template-columns:repeat(auto-fill,minmax(48px,1fr));gap:6px}
#ssu .ppg span{display:flex;align-items:center;justify-content:center;height:40px;box-sizing:border-box;padding:0 2px 4px;border:1px solid transparent;border-image:var(--k-ch) 14 fill / 14px;font:italic 800 16px/1 "FC Head",system-ui!important;color:var(--k-main);white-space:nowrap}
#ssu .ppg span.on{border-image-source:var(--k-act);color:#fff}
#ssu .ppc{display:flex;justify-content:space-between;padding:12px 0;border-top:1px solid #cfdcec;font-size:16px!important}#ssu .ppc b{font-weight:600!important}#ssu .ppc span{color:#5d6773}`; document.head.appendChild(css);
const off=()=>SBX.demo?'In the Demo nobody joins.':SBX.on?'In the Sandbox nobody joins. Nothing leaves this device.':!FCPub.code?'The band joins with a code. You get yours when you press PUBLISH in Show Setup.':'';
const now=()=>off()?null:FCPub.people.last, count=()=>{ const x=now(); if(!x) return null; const on=new Set(x.on); return P.filter(p=>on.has(p.l.slice(0,12))).length; };
const words=()=>{ const n=count(); return off()?'See who has joined':n===null?'See who has joined':`${n} of ${P.length} spots joined`; };
const row=()=>off()?'':`<button class="deb" data-a="people"><span><b>People</b><small style="color:var(--muted)">${words()}</small></span><span aria-hidden="true">›</span></button>`;
async function load(){ if(off()||busy) return; busy=true; err=''; redraw(); try{ await FCPub.people(); }catch(e){ err=e.net?'No internet right now.':'Couldn’t get the list. '+e.message; } busy=false; redraw(); }
function redraw(){ const s=$('ssu'); if(s&&!s.hidden) { const y=s.scrollTop; ssuRender(); s.scrollTop=y; } card(); }
// looked at again when Show Setup opens, at most every 10 minutes
function peek(){ const x=now(); if(!off()&&(!x||Date.now()-x.t>6e5)) load(); }
function open(f){ from=f||''; if($('settings').open) $('settings').close(); ssuOpen(); ssuView='people'; ssuRender(); $('ssu').scrollTop=0; load(); }
function back(){ if(from==='aps'){ from=''; ssuClose(); fcAppSetup(); return; } ssuView='list'; ssuRender(); $('ssu').scrollTop=0; }
function render(){ const d=$('ssu'), x=now(), on=new Set(x?x.on:[]), why=off();
  let h=`<div class="top"><button data-p="back">‹ ${from==='aps'?'App setup':'Setup'}</button><b>PEOPLE</b><button data-p="clear"${x&&x.all?'':' style="visibility:hidden"'}>Clear all</button></div><div id="pplTop"></div>`;
  if(why) h+=`<p class="ppn">${why}</p>`; else {
    h+=`<p class="ppn${err?' bad':''}" role="status">${err?esc(err)+(x?' This is from '+esc(FCPub.clock(x.t))+'.':''):busy&&!x?'Getting the list…':'Dark = joined. White = not yet.'}</p>`;
    if(x){ spotSecs().forEach(([n,a])=>{ const j=a.filter(k=>on.has(P[k].l.slice(0,12))).length; h+=`<div class="pps"><div class="pph"><b>${esc(spotNice(n))}</b><small>${j} of ${a.length}</small></div><div class="ppg">${a.map(k=>{ const y=on.has(P[k].l.slice(0,12)); return `<span role="img" class="${y?'on':''}" aria-label="${esc(P[k].l)}, ${y?'joined':'not yet'}">${esc(P[k].l)}</span>`; }).join('')}</div></div>`; });
      h+=`<div class="pps">${CATS.map(([k,t])=>`<div class="ppc"><b>${t}</b><span>${x.cats[k]||0} joined</span></div>`).join('')}</div>`; } }
  d.innerHTML=h; d.querySelector('[data-p=back]').onclick=back; d.querySelector('[data-p=clear]').onclick=clear; if(window.FCStaff&&FCStaff.draw) FCStaff.draw(d.querySelector('#pplTop')); }
async function clear(){ if(busy||!await FCLook.yes('Clear this list? Use it for a new season. Nobody loses the show or their spot. Phones come back on the list by themselves after your next PUBLISH.','Clear the list')) return;
  busy=true; err=''; try{ await FCPub.clearPeople(); }catch(e){ err=e.net?'No internet right now. Nothing was cleared.':'Couldn’t clear it. '+e.message; } busy=false; redraw(); }
// the box in APP SETUP
function card(){ const c=$('pplCard'); if(!c) return; c.innerHTML='<div class="sl">People</div>'+lkRow('Who has joined',off()||words(),'OPEN','ppl','',false); c.querySelector('button').onclick=()=>open('aps'); }
return {open,row,render,peek,card,load}; })();
// Show Setup opened by itself before this file was in: draw it again with the People row
if(typeof ssuRender==='function'&&!document.getElementById('ssu').hidden){ ssuRender(); FCPeople.peek(); }
