/* PUBLISH: the director's finished show goes to everyone in the band who has the join code.
   Sending needs the director's Google sign-in (fc-save.js). Everyone else only types the code once, and their phone reads the show. They never sign in and can't change anything.
   Only what is named in SEND and payload() leaves the device. To-dos, the debrief, answers, chains, plans, history, recordings, Drive links and e-mail addresses never do.
   fc_pub  = the director's device: {uid,code,n,t,ids,back,q}. fc_join = a phone that joined: {code,n,t,ids,band}. n = the version number: one higher for every PUBLISH and every TAKE BACK. */
window.FCPub=(()=>{
const R=SBX.raw, rj=k=>{ try{ return JSON.parse(R.get(k)||'null'); }catch(e){ return null; } }, wj=(k,v)=>v?R.set(k,JSON.stringify(v)):R.del(k);
const signed=()=>!!R.get('fc_acct'), busyPlaying=()=>{ try{ return !!(playing||testing||(typeof C2!=='undefined'&&C2.on)); }catch(e){ return false; } };   // nothing here runs while the metronome plays
const code6=s=>{ const c=String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,''); return /^[A-Z]{3}[0-9]{3}$/.test(c)?c:''; }, nice=c=>c?c.slice(0,3)+'-'+c.slice(3):'';
function hash(s){ let a=0xdeadbeef, b=0x41c6ce57; for(let i=0;i<s.length;i++){ const c=s.charCodeAt(i); a=Math.imul(a^c,2654435761); b=Math.imul(b^c,1597334677); } return (b>>>0).toString(36)+(a>>>0).toString(36)+s.length.toString(36); }

/* ================= THE SERVER. Everything that knows which server it is sits in this block: to move to another one, change only this =================
   pub/<code>: owner, n, and j = {cur:{t,ids},old:[...]}, where ids names each file by what is in it. pub/<code>/files/<id>: one zipped file, 1 MB at most.
   The database rules (firestore.rules) let anyone open one of these by its code, never list them, and let only the owner write. */
const SRV=(()=>{ const FS='https://firestore.googleapis.com/v1/', DOCS='projects/field-commander-caddf/databases/(default)/documents';
  const pipe=async(b,T)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(T)).arrayBuffer());
  const b64=b=>{ let s=''; for(let i=0;i<b.length;i+=32768) s+=String.fromCharCode.apply(null,b.subarray(i,i+32768)); return btoa(s); }, un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  // ms: a weak signal can take a question and never answer. Then it counts as no internet, and whoever asked can ask again
  async function call(u,o,ms){ const a=new AbortController(), t=setTimeout(()=>a.abort(),ms||(o&&o.method==='POST'?120000:15000)); let r, j; try{ r=await fetch(u,{...o,signal:a.signal}); j=await r.json().catch(e=>{ if(a.signal.aborted||e.name!=='SyntaxError') throw e; return {}; }); }catch(e){ throw Object.assign(new Error('No internet right now.'),{net:true}); }finally{ clearTimeout(t); } if(!r.ok){ const e=(Array.isArray(j)?j[0]:j).error||{}; throw Object.assign(new Error((e.message||'The server said no')+' ('+r.status+')'),{code:r.status}); } return j; }
  const doc=async(p,ms)=>{ try{ return await call(FS+DOCS+'/'+p,{cache:'no-store'},ms); }catch(e){ if(e.code===404) return null; throw e; } };
  const mine=async o=>({...o,headers:{'content-type':'application/json',authorization:'Bearer '+await FCSave.auth.pass()}});
  return {
    zip:async s=>b64(await pipe(new TextEncoder().encode(s),new CompressionStream('gzip'))),
    async head(code){ const d=await doc('pub/'+code); return d?{n:+d.fields.n.integerValue,owner:d.fields.owner.stringValue,u:d.updateTime,...JSON.parse(d.fields.j.stringValue)}:null; },
    b64, async raw(code,id){ const d=await doc(`pub/${code}/files/${id}`,60000); if(!d) throw new Error('A part of the show is missing. Try again in a minute.'); return un64(d.fields.z.bytesValue); },
    async file(code,id){ return new TextDecoder().decode(await pipe(await this.raw(code,id),new DecompressionStream('gzip'))); },
    // the code this account already has, from any device
    async code(){ const n=`directors/${FCSave.auth.uid}/private/publish`; try{ return (await call(FS+DOCS+'/'+n,await mine({cache:'no-store'}))).fields.code.stringValue; }catch(e){ if(e.code===404) return ''; throw e; } },
    // who has joined: one note for each phone, {s: its spot}, under an id only that phone knows. The phone writes it without signing in; only the director can list them
    mark:(code,id,s)=>call(FS+DOCS+':commit',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({writes:[{update:{name:`${DOCS}/pub/${code}/phones/${id}`,fields:{s:{stringValue:s}}}}]})}),
    unmark:(code,id)=>call(FS+DOCS+':commit',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({writes:[{delete:`${DOCS}/pub/${code}/phones/${id}`}]})}),
    async phones(code){ const l=[]; let t=''; do{ const j=await call(`${FS}${DOCS}/pub/${code}/phones?pageSize=300${t?'&pageToken='+encodeURIComponent(t):''}`,await mine({cache:'no-store'})); (j.documents||[]).forEach(d=>l.push([d.name.split('/').pop(),d.fields&&d.fields.s?d.fields.s.stringValue:''])); t=j.nextPageToken||''; }while(t&&l.length<3000); return l; },
    async wipe(code,ids){ for(let i=0;i<ids.length;i+=400) await call(FS+DOCS+':commit',await mine({method:'POST',body:JSON.stringify({writes:ids.slice(i,i+400).map(id=>({delete:`${DOCS}/pub/${code}/phones/${id}`}))})})); },
    // the files that are new, then the head with the last of them, so nobody can see a show that isn't all there yet. One request takes 10 MB at most
    async save(code,was,head,add,drop,first){ const at=p=>`${DOCS}/pub/${code}${p}`, file=([id,z])=>({update:{name:at('/files/'+id),fields:{z:{bytesValue:z}}}}), post=async w=>call(FS+DOCS+':commit',await mine({method:'POST',body:JSON.stringify({writes:w})})), lots=[[]]; let size=0; for(const e of Object.entries(add)){ if(size+e[1].length>4e6){ lots.push([]); size=0; } lots[lots.length-1].push(e); size+=e[1].length; } const end=lots.pop();
      if(lots.length){ if(!was){ const x=await post([{update:{name:at(''),fields:{owner:{stringValue:FCSave.auth.uid},n:{integerValue:'0'},j:{stringValue:JSON.stringify({cur:{t:0,ids:{}},old:[]})}}},currentDocument:{exists:false}}]); was={u:x.writeResults[0].updateTime}; } for(const l of lots) await post(l.map(file)); }
      const w=[{update:{name:at(''),fields:{owner:{stringValue:FCSave.auth.uid},n:{integerValue:String(head.n)},j:{stringValue:JSON.stringify({cur:head.cur,old:head.old})}}},currentDocument:was?{updateTime:was.u}:{exists:false}},
        ...end.map(file), ...drop.map(id=>({delete:at('/files/'+id)}))];
      if(first) w.push({update:{name:`${DOCS}/directors/${FCSave.auth.uid}/private/publish`,fields:{code:{stringValue:code}}}}); await post(w); } }; })();

/* ================= what goes out ================= */
const SEND='title name credit sets perf tt sec beats mm sync steady tmap mv notes rits score props dv ev mus'.split(' ');
const J=k=>{ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } };
let memo=['',null];
// {show:text}, or null when no show has been built from the band's files
function payload(){ const raw=localStorage.getItem('fc_show'); if(!raw) return null; const sig=['rm_showed','rm_added','rm_rits','rm_score','rm_brand'].map(k=>localStorage.getItem(k)||'').join('|')+raw; if(memo[0]===sig) return memo[1];
  const S=J('fc_show'), E=J('rm_showed')||{}, C=J('rm_score')||{}, P={}; SEND.forEach(k=>{ if(S[k]!==undefined) P[k]=S[k]; });
  if(P.mus){ const {pdf,...m}=P.mus; if(m.mv.some(Boolean)) P.mus=m; else delete P.mus; }   // music that is only a PDF stays with the director
  // where people and props meet: only what the director confirmed, without the reasons and guesses
  const v=s=>(E.spots||{})[s.id]||(S.deb?s.v:'')||''; P.spots=(S.spots||[]).filter(v).map(({why,g,src,own,...s})=>({...s,v:v(s)}));
  const a=S.ans||{}; P.ans={}; ['hold','six3','six2','rit',...Object.keys(a).filter(k=>/^slow:/.test(k))].forEach(k=>{ const x=a[k]; if(x&&(x.v||x.t)) P.ans[k]=x.t?{t:x.t}:{v:x.v}; });   // the answers the field and the met play by
  const b={name:BR.name,short:BR.short,color:BR.color,sh:BR.sh,logo:BR.logo||SCH_LOGO};
  const show=JSON.stringify({v:1,show:P,brand:b,keep:{rm_showed:{ov:E.ov||{},hist:[],vers:[],pub:0,...(E.sp||!Object.keys(E.ov||{}).length?{sp:E.sp||1}:{}),spots:Object.fromEntries(P.spots.map(s=>[s.id,s.v]))},rm_added:J('rm_added')||[],rm_rits:J('rm_rits')||{},rm_score:{ch:C.ch||{},chk:{},unit:null,unitMoves:null}}});
  memo=[sig,{show}]; return memo[1]; }
/* the sheet music (fc-pages.js): one file for each instrument line, holding its pages and notes in every score, so a phone gets its own line with one read and the list of files stays short. The full score stays with the director.
   A file = the length of its list, the list [[piece, bytes]...], then the pieces one after another (they are zipped already) */
const pack=async l=>{ const z=[]; for(const id of l){ const b=await FCPages.zip(id); if(!b) throw new Error('Some of the sheet music isn’t on this device anymore. Press PUBLISH again.'); z.push([id,b]); } const h=new TextEncoder().encode(JSON.stringify(z.map(([id,b])=>[id,b.length]))), o=new Uint8Array(4+h.length+z.reduce((n,x)=>n+x[1].length,0)); new DataView(o.buffer).setUint32(0,h.length); o.set(h,4); let at=4+h.length; for(const [,b] of z){ o.set(b,at); at+=b.length; } return SRV.b64(o); };
const unpack=b=>{ const n=new DataView(b.buffer,b.byteOffset).getUint32(0), o={}; let at=4+n; for(const [id,l] of JSON.parse(new TextDecoder().decode(b.subarray(4,at)))){ o[id]=b.slice(at,at+l); at+=l; } return o; };
// draws what isn't drawn yet, then {files, miss: lines that couldn't be drawn whole}
async function music(say){ const files={}, miss=[], G=window.FCPages; if(!G||!G.show) return {files,miss}; const need=async()=>(await G.list()).filter(x=>x.kind!=='score'&&x.part); let l=await need();
  if(l.some(x=>!x.here)){ let done=false; G.ready(null,{scores:false}).catch(()=>{}).then(()=>done=true); while(!done&&l.some(x=>!x.here)){ say(`Drawing the sheet music · ${l.filter(x=>x.here).length} of ${l.length}`); await new Promise(r=>setTimeout(r,700)); l=await need(); } if(l.some(x=>!x.here)){ await G.ready(null,{scores:false}).catch(()=>{}); l=await need(); } }
  const by={}; l.forEach(x=>(by[x.part]=by[x.part]||[]).push(x)); for(const k in by){ const p=by[k].filter(x=>x.here).map(x=>x.id).sort(); if(p.length<by[k].length) miss.push((G.show.lines.flat().find(x=>x[0]===k)||[,k])[1]); if(!p.length) continue; const z=await pack(p); if(z.length>1380000) throw new Error(`The music for ${k} is too big to send (over 1 MB).`); files['pg:'+k]={id:hash(z),p}; }
  return {files,miss}; }
const idsOf=p=>Object.fromEntries(Object.entries(p).map(([k,s])=>[k,hash(s)]));

/* ================= the director's side ================= */
let calm=false, busy='', err='', lost=[], tell=()=>{};
const pub=()=>{ const p=rj('fc_pub'); return p&&window.FCSave&&FCSave.on&&p.uid===FCSave.auth.uid?p:null; };
const newCode=()=>{ const L='ABCDEFGHJKLMNPQRSTUVWXYZ', r=crypto.getRandomValues(new Uint32Array(6)); return [...r].map((x,i)=>i<3?L[x%24]:'23456789'[x%8]).join(''); };
const showNm=()=>{ const d=J('fc_show'); return d&&(d.name||d.title)||''; };
const KEEP=4;   // versions TAKE BACK can still go back to
// files: {name:text}. Another device of the same director may have published in between: look again and go on from there
async function send(files,t){ for(let go=0;;go++){ const p=pub(); let code=p&&p.code||await SRV.code(), first=!code; if(first) code=newCode(); const was=await SRV.head(code); if(first&&was){ if(go<5) continue; throw new Error('Couldn’t make a code. Try again.'); }
    const ids=Object.fromEntries(Object.entries(files).map(([k,f])=>[k,f.id])), old=was&&was.n?[was.cur,...was.old].slice(0,KEEP):[], had=new Set(was?[was.cur,...was.old].flatMap(x=>Object.values(x.ids)):[]), use=new Set([ids,...old.map(x=>x.ids)].flatMap(x=>Object.values(x)));
    const add={}; for(const f of Object.values(files)) if(!had.has(f.id)) add[f.id]=f.z||await pack(f.p); const head={n:(was?was.n:0)+1,cur:{t,ids},old};
    try{ await SRV.save(code,was,head,add,[...had].filter(x=>!use.has(x)),first||!was); }catch(e){ if([400,404,409,412].includes(e.code)&&go<3) continue; throw e; }
    wj('fc_pub',{uid:FCSave.auth.uid,code,n:head.n,t,ids,back:old.length,nm:showNm()}); return first; } }
async function press(quiet){ calm=!!quiet; if(busy) return; if(SBX.demo) return; const p=payload(); if(!p) return;
  if(!window.FCSave||!FCSave.on){ if(await FCLook.yes('Sign in with Google first. That’s how the band’s phones know the show is from you.','Sign in')) location.href='/admin/#signin'; return; }
  // the band still has another show (the Google folder was changed since)
  { const x=pub(), n=showNm(), q=s=>String(s).replace(/[&<>]/g,''); if(x&&x.nm&&n&&x.nm!==n&&!await FCLook.yes(`Your band has ${q(x.nm)} now. Send ${q(n)} instead?`,'Yes, send it')) return; }
  busy='Sending…'; err=''; tell(); try{ const ids=idsOf(p), files={}; for(const k in p){ files[k]={id:ids[k],z:await SRV.zip(p[k])}; }
    if(files.show.z.length>1380000) throw new Error('This show is too big to send (over 1 MB zipped).');
    const m=await music(t=>{ busy=t; tell(); }); Object.assign(files,m.files); busy='Sending…'; tell();
    const at=pub(), k=Object.keys(files); if(at&&k.length===Object.keys(at.ids).length&&k.every(x=>at.ids[x]===files[x].id)){ busy=''; tell(); FCLook.tell('Nothing has changed since you published this show.'); return; }
    const q={uid:FCSave.auth.uid,files,t:Date.now()}; lost=m.miss; await go(q,true); }
  catch(e){ err=e.message; busy=''; tell(); } }
async function go(q,mark){ busy='Sending…'; tell(); try{ const first=await send(q.files,q.t); R.del('fc_pubq'); err=''; busy=''; if(mark) markSent(); tell(); const l=lost; lost=[]; if(l.length) await FCLook.tell(`Everything went out except some sheet music that couldn’t be drawn: ${l.join(', ')}.`); if(first&&!calm) share(); }
  catch(e){ busy=''; if(e.net){ try{ wj('fc_pubq',q); err=''; if(mark) markSent(); }catch(x){ err='No internet, and this device has no room to keep it for later. Press PUBLISH again when you’re online.'; } } else { R.del('fc_pubq'); err=e.code===403?'The server didn’t allow it ('+e.message+').':e.message; console.error(e); } tell(); } }
const queued=()=>{ const q=rj('fc_pubq'); return q&&window.FCSave&&FCSave.on&&q.uid===FCSave.auth.uid?q:null; };
const flush=()=>{ const q=queued(); if(q&&!busy&&!busyPlaying()) go(q); };
let markSent=()=>{};   // Show Setup writes the version in its HISTORY
// TAKE BACK: everyone goes back to the version before. The director's own show stays as it is
async function takeBack(){ const p=pub(); if(!p||busy) return false; busy='Taking it back…'; err=''; tell(); try{ const was=await SRV.head(p.code); if(!was||!was.old.length) throw new Error('There’s no version before this one.'); const [cur,...old]=was.old, use=new Set([cur,...old].flatMap(x=>Object.values(x.ids)));
    await SRV.save(p.code,was,{n:was.n+1,cur,old},{},[...new Set(Object.values(was.cur.ids))].filter(x=>!use.has(x)),false); wj('fc_pub',{...p,n:was.n+1,t:cur.t,ids:cur.ids,back:old.length}); busy=''; tell(); return true; }
  catch(e){ busy=''; err=e.net?'No internet. Try TAKE BACK again when you’re online.':e.message; tell(); return false; } }
// another device of this director may have published: know what is out there
async function look(){ if(!window.FCSave||!FCSave.on||SBX.demo||busy) return; try{ const p=pub(), code=p?p.code:await SRV.code(); if(!code) return; const h=await SRV.head(code); if(!h||busy||p&&p.n===h.n) return; wj('fc_pub',{uid:FCSave.auth.uid,code,n:h.n,t:h.cur.t,ids:h.cur.ids,back:h.old.length,...(p&&p.nm?{nm:p.nm}:{})}); tell(); }catch(e){} }
const clock=t=>{ const d=new Date(t), day=d.toDateString()===new Date().toDateString(); return (day?'':d.toLocaleDateString([],{month:'short',day:'numeric'})+', ')+d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}); };
// Show Setup's status line: [pill, orange?, words, PUBLISH can be pressed]
function stat(n){ if(SBX.demo) return ['DEMO',1,'Nothing leaves this device',false]; if(busy) return ['SENDING',1,busy,false]; if(queued()) return ['WAITING',1,'No internet. It goes out when you’re back on',true];
  const p=payload(), at=pub(); if(!p) return ['NO SHOW',1,'Build your show in APP SETUP first',false]; if(err) return ['NOT SENT',1,err,true]; if(!at) return ['NOT SENT',1,'Not published yet',true];
  const a=idsOf(p), same=a.show===at.ids.show; return same?['PUBLISHED',0,clock(at.t),true]:['DRAFT',1,n>0?`${n} change${n>1?'s':''} not published yet`:'Changed since you published it',true]; }
const link=c=>location.origin+'/join/#'+c;
let qrL=null; const qrOf=async t=>{ await (qrL=qrL||new Promise((ok,no)=>{ const s=document.createElement('script'); s.src='/fc-qr.js'; s.onload=ok; s.onerror=()=>{ qrL=null; s.remove(); no(new Error('offline')); }; document.head.appendChild(s); })); const q=qrcode(0,'M'); q.addData(t); q.make(); return q; };
// the QR code as a picture: black on white with its quiet edge, about 2000 dots wide, so it prints sharp on a full page
const qrPic=q=>{ const n=q.getModuleCount()+8, k=Math.ceil(2000/n), c=document.createElement('canvas'); c.width=c.height=n*k; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,n*k,n*k); g.fillStyle='#000'; for(let y=0;y<n-8;y++) for(let x=0;x<n-8;x++) if(q.isDark(y,x)) g.fillRect((x+4)*k,(y+4)*k,k,k); return new Promise(ok=>c.toBlob(ok,'image/png')); };
// the code, its QR, the link to send, and the QR as a picture
async function share(){ const p=pub(); if(!p) return; let pic=null, src=''; try{ pic=await qrPic(await qrOf(link(p.code))); src=URL.createObjectURL(pic); }catch(e){}
  const hand=!!navigator.share&&matchMedia('(pointer:coarse)').matches, o=FCLook.popup(`<div class="lb big">${nice(p.code)}</div><p class="sub">Your band’s join code. Everyone scans this once, or opens the link.</p>${src?`<img src="${src}" alt="QR code for ${nice(p.code)}" style="display:block;width:100%;max-width:280px;margin:0 auto">`:''}<button class="go" data-l>${hand?'Send':'Copy'} link and code</button>${src?'<button data-q>Save QR picture</button>':''}`,()=>{ if(src) setTimeout(()=>URL.revokeObjectURL(src),60000); });
  o.querySelector('[data-l]').onclick=async()=>{ const u=link(p.code), t=`Get the ${BR.short||BR.name} show on your phone: ${u} Your code is ${nice(p.code)}.`; try{ if(hand){ await navigator.share({text:t}); o.fcEnd(null); return; } await navigator.clipboard.writeText(t); o.fcEnd(null); FCLook.tell('Copied. Paste it in your newsletter, on Canvas or in a text.'); }catch(e){ if(e&&e.name==='AbortError') return; o.fcEnd(null); FCLook.ask('Copy this link',u); } };
  const b=o.querySelector('[data-q]'); if(b) b.onclick=async()=>{ const n=`Join ${(BR.short||BR.name||'the band').replace(/[^\w ]/g,'')} ${nice(p.code)}.png`, f=new File([pic],n,{type:'image/png'}); try{ if(hand&&navigator.canShare&&navigator.canShare({files:[f]})){ await navigator.share({files:[f]}); return; } }catch(e){ if(e&&e.name==='AbortError') return; } const a=document.createElement('a'); a.href=src; a.download=n; document.body.appendChild(a); a.click(); a.remove(); }; }

/* ================= everyone else's side ================= */
const OWN=['rm_showed','rm_added','rm_rits','rm_score','rm_sections','rm_brand','fc_showsrc','fc_showans','fc_ai','rm_testshow','rm_anchors'];
const joined=()=>signed()||SBX.demo?null:rj('fc_join');
// puts a published show on this phone. Their own chains, drill spot, part and settings stay
function put(code,h,txt){ const x=JSON.parse(txt.replace(/</g,'‹')); if(!x.show||!x.show.sets||x.show.sets.length<2) throw new Error('That show didn’t come through. Try again.'); const was=(()=>{ try{ return JSON.parse(R.get('fc_show')||'null'); }catch(e){ return null; } })(), old=['fc_show',...OWN].map(k=>[k,R.get(k)]);
  try{ OWN.forEach(k=>R.del(k)); if(was&&was.beats) R.set('fc_showprev','!'+JSON.stringify({title:was.title,files:1,sets:was.sets.map(s=>({l:s.l,s:s.s,c:s.c,...(s.mus?{mus:1}:{})})),beats:was.beats.map(b=>b.slice(0,4)),rits:(was.rits||[]).map(r=>r.a)})); else R.del('fc_showprev');
    R.set('fc_show',JSON.stringify(x.show)); for(const k of ['rm_showed','rm_added','rm_rits','rm_score']) R.set(k,JSON.stringify(x.keep[k])); const b=x.brand||{}; R.set('rm_brand',JSON.stringify({...b,logo:/^data:image\//.test(b.logo||'')?b.logo:'',drive:''}));
    wj('fc_join',{code,n:h.n,t:h.cur.t,ids:h.cur.ids,band:b.short||b.name||''}); }
  catch(e){ old.forEach(([k,v])=>{ if(v===null) R.del(k); else try{ R.set(k,v); }catch(x){} }); throw e.name==='QuotaExceededError'?new Error('This phone has no room left for the show.'):e; } }
/* sheet music: a phone fetches its own line as soon as it joins or the band gets a new one, so it is there with no signal: the section it plays in, or every line for somebody with no spot on the field (drum major, volunteer) and for an instructor. Another line comes when somebody opens it. fc_pgs = {line: the file it has} */
const getting={}; let soon=0;
function fetchLine(k){ const j=joined(), h=j&&j.ids['pg:'+k]; if(!h) return Promise.resolve(null); return getting[h]=getting[h]||(async()=>{ const o=unpack(await SRV.raw(j.code,h)); for(const id in o) await FCPages.keep(id,o[id]); wj('fc_pgs',{...(rj('fc_pgs')||{}),[k]:h}); return o; })().finally(()=>{ delete getting[h]; }); }
const source=async id=>{ const x=(await FCPages.list()).find(x=>x.id===id); if(!x||!x.part) return null; const o=await fetchLine(x.part); clearTimeout(soon); soon=setTimeout(pages,1500); return o&&o[id]||null; };
let paging=false, retry=0, wait=0; const again=()=>{ clearTimeout(retry); wait=Math.min(wait?wait*2:20000,300000); retry=setTimeout(()=>{ if(!document.hidden) pages(); },wait); };
async function pages(){ const G=window.FCPages, j=joined(); if(!G||!j||!G.show||paging) return; if(busyPlaying()) return again(); paging=true; clearTimeout(retry);
  try{ const l=await G.list(), here=new Set(l.filter(x=>x.here).map(x=>x.part)), has=rj('fc_pgs')||{}, all=Object.keys(j.ids).filter(k=>k.startsWith('pg:')).map(k=>k.slice(3)), need=new Set();
    // the band's music changed: the new one comes in over the old one, so there is never a moment without. A line that isn't in the show any more goes
    for(const k of Object.keys(has)) if(!all.includes(k)){ await G.drop(l.filter(x=>x.part===k).map(x=>x.id)); delete has[k]; wj('fc_pgs',has); } else if(has[k]!==j.ids['pg:'+k]) need.add(k);
    const w=new Set(await G.want()); l.forEach(x=>{ if(w.has(x.id)) need.add(x.part); });
    const cat=R.get('fc_cat'), i=P.findIndex(p=>p.l===R.get('fc_spot')), c=R.get('fc_front')||cat==='front'?'front':i>=0&&G.show.who[P[i].n]; if(window.FCStaff&&FCStaff.on||cat&&cat!=='front') all.forEach(k=>need.add(k)); else if(c) G.show.lines.flat().forEach(x=>{ if(x[2]===c) need.add(x[0]); });
    for(const k of need){ if(!all.includes(k)||has[k]===j.ids['pg:'+k]&&here.has(k)) continue; if(busyPlaying()) return again(); await fetchLine(k); } wait=0; }   // here: what the phone threw away to make room is fetched again
  catch(e){ if(!e.net) console.warn(e); again(); } finally{ paging=false; } }
async function join(s){ const c=code6(s); if(!c) throw new Error('A code is 3 letters and 3 numbers, like KMT-482.'); if(signed()) throw new Error('This device is signed in as a director. Its own show is already here.');
  const h=await SRV.head(c); if(!h||!h.cur.ids.show) throw new Error('No band has that code. Check it with your director.'); const t=await SRV.file(c,h.cur.ids.show);
  if(!rj('fc_join')&&R.get('fc_show')&&!await FCLook.yes('This device has a show of its own. Joining the band takes it off this device.','Join the band')) return false;
  if((rj('fc_join')||{code:c}).code!==c) ['fc_spot','fc_front','fc_cat','fc_mpart'].forEach(k=>R.del(k));   // another band: another spot
  put(c,h,t); SBX.pick(false); R.set('fc_testver','paid'); R.del('fc_testview'); R.del('fc_metonly',sessionStorage); return true; }
/* the phone's note for PEOPLE (fc_mark = {code,id,s,n}): written after the show is open, and never waited for. Written again when the spot changes, and once for every new version, so a list the director cleared fills up again.
   fc_cat = no drill spot: front, dm, alt, vol or other. An instructor's phone (FCStaff) is not in this list */
let marking=false, markT=0; const spotKey=()=>{ const c=R.get('fc_cat'); return (c?'~'+c:R.get('fc_front')?'~front':R.get('fc_spot')||'').slice(0,12); };
async function mark(){ if(marking) return; clearTimeout(markT); if(busyPlaying()){ markT=setTimeout(mark,30000); return; } marking=true; const key=()=>{ const j=joined(); return j&&!(window.FCStaff&&FCStaff.on)?spotKey():''; }, was=key();
  try{ const j=joined(), s=was; let m=rj('fc_mark'); if(m&&(!s||m.code!==j.code)){ await SRV.unmark(m.code,m.id); R.del('fc_mark'); m=null; }
    if(s&&!(m&&m.s===s&&m.n===j.n)){ if(!m){ m={code:j.code,id:[...crypto.getRandomValues(new Uint8Array(20))].map(x=>(x%36).toString(36)).join('')}; wj('fc_mark',m); } await SRV.mark(j.code,m.id,s); wj('fc_mark',{...m,s,n:j.n}); } }
  catch(e){ if(!e.net) console.warn('mark',e.message); } finally{ marking=false; } if(key()!==was) mark(); }
// the director's side of it: {t,all,on:[spots],cats:{dm:2}}, kept on the device so the last list is there with no signal
async function people(){ const p=pub(); if(!p) return null; const l=await SRV.phones(p.code), on=new Set(), cats={}; l.forEach(([,s])=>{ if(s[0]==='~') cats[s.slice(1)]=(cats[s.slice(1)]||0)+1; else if(s) on.add(s); }); wj('fc_people',{uid:p.uid,code:p.code,t:Date.now(),all:l.length,on:[...on],cats}); return people.last; }
Object.defineProperty(people,'last',{get(){ const p=pub(), x=rj('fc_people'); return p&&x&&x.uid===p.uid&&x.code===p.code?x:null; }});
async function clearPeople(){ const p=pub(); if(!p) return; await SRV.wipe(p.code,(await SRV.phones(p.code)).map(x=>x[0])); await people(); }
function leave(){ if(!rj('fc_join')) return; setTimeout(mark,0); ['fc_join','fc_staff','fc_show','fc_showprev','fc_spot','fc_front','fc_cat','fc_mpart','fc_pgs',...OWN].forEach(k=>R.del(k)); }
/* the music of a newer show comes first and the show after it, so a signal that goes away halfway leaves the old show whole instead of a new one without its music. A phone with no room for both gets the show, and its music after */
const early={}; async function musicFirst(code,ids){ const now=(joined()||{}).ids||{}, got={}; for(const k of Object.keys(rj('fc_pgs')||{})){ const id=ids['pg:'+k]; if(!id||id===now['pg:'+k]) continue;
    if(!early[id]||!await FCPages.zip(early[id])){ const o=unpack(await SRV.raw(code,id)); try{ for(const p in o) await FCPages.keep(p,o[p]); }catch(e){ console.warn(e); return got; } early[id]=Object.keys(o)[0]; } got[k]=id; } return got; }
let last=0, opened=Date.now(), touched=false, working=false;
// is there a newer show? It opens by itself when the app is opened or unlocked, never while the met plays and never under someone's fingers. No signal: the one on the phone stays
async function check(o){ o=o||{}; const j=joined(); if(!j||working||busyPlaying()) return false; if(!o.now&&Date.now()-last<60000) return false; last=Date.now(); working=true;
  try{ const h=await SRV.head(j.code); if(!h||h.n===j.n) return false; const same=h.cur.ids.show===j.ids.show, t=same?'':await SRV.file(j.code,h.cur.ids.show), mu=same||!window.FCPages?{}:await musicFirst(j.code,h.cur.ids); if(!same&&(busyPlaying()||!o.now&&touched&&Date.now()-opened>8000)){ last=0; return false; }
    if(same){ wj('fc_join',{...j,n:h.n,t:h.cur.t,ids:h.cur.ids}); pages(); return false; } put(j.code,h,t); wj('fc_pgs',{...(rj('fc_pgs')||{}),...mu}); location.reload(); return true; }
  catch(e){ if(!e.net) console.warn(e); last=0; return false; } finally{ working=false; } }
function start(){ if(joined()&&window.FCPages) FCPages.source=source; ['pointerdown','keydown'].forEach(n=>addEventListener(n,()=>touched=true,{capture:true,passive:true}));
  const begin=()=>setTimeout(()=>{ if(joined()&&window.fcMuSpot){ const a=fcMuSpot.ask; fcMuSpot.ask=()=>{ a(); pages(); }; } pages(); check().then(mark); look().then(flush); },700); document.readyState==='complete'?begin():addEventListener('load',begin);
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) return; opened=Date.now(); touched=false; pages(); check().then(mark); look().then(flush); }); addEventListener('online',()=>{ wait=0; pages(); check().then(mark); flush(); });
  if((joined()||signed())&&navigator.storage&&navigator.storage.persist&&!/Firefox/.test(navigator.userAgent)) navigator.storage.persist().catch(()=>{}); }   // ask the phone not to clear the show when it is short of room (Firefox would put up a question)
return {qrOf,mark,people,clearPeople,start,pages,press,stat,takeBack,share,join,leave,check,look,payload,code6,nice,clock, onChange:f=>tell=f, onSent:f=>markSent=f, get joined(){ return !!joined(); },get band(){ return (joined()||{}).band||''; },get t(){ return (joined()||{}).t||0; },get code(){ return ((joined()||pub())||{}).code||''; },get n(){ return ((joined()||pub())||{}).n||0; },get canBack(){ const p=pub(); return !!(p&&p.back&&!busy&&!queued()); }}; })();
