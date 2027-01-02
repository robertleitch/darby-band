/* The Pyware movie, read straight from the band's Google Drive folder: small still pictures, evenly spaced from start to end.
   Nothing is downloaded first. The browser asks Drive only for the stretches of the movie it needs (byte ranges), the same way fc-show.js reads a big drill file.
   Needs fc-drive.js (FCK, gGet). */
(function(){
const VID=/\.(mov|mp4|m4v|webm)$/i, is=f=>/^video\//.test(f.m||f.mimeType||'')||VID.test(f.n||f.name||'');
const src=id=>'https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?'+new URLSearchParams({alt:'media',supportsAllDrives:'true',key:FCK});
const wait=ms=>new Promise(r=>setTimeout(r,ms)), E=(why,o)=>Object.assign(new Error(why),o);
// Google's own words when it won't hand over a file, instead of "the movie won't open"
async function part(id,a,z,from){ let r; try{ r=await fetch((from||src)(id),{headers:{Range:`bytes=${a}-${z}`}}); }catch(e){ throw E('Could not reach Google Drive. Check the internet connection.',{net:true}); }
  if(!r.ok){ const j=await r.json().catch(()=>({})); throw E('Google Drive would not open the movie: '+((j.error&&j.error.message||'').replace(/<[^>]+>/g,'')||'no reason given')+' ('+r.status+')',{code:r.status}); }
  if(r.status!==206){ r.body&&r.body.cancel(); throw E('Google Drive sent the movie all at once instead of in pieces.',{code:r.status}); }
  return new Uint8Array(await r.arrayBuffer()); }
const KIND={avc1:'H.264',avc3:'H.264',hvc1:'HEVC (H.265)',hev1:'HEVC (H.265)',av01:'AV1',vp09:'VP9',mp4v:'MPEG-4',jpeg:'Motion JPEG',mjpa:'Motion JPEG',mjpb:'Motion JPEG','rle ':'Apple Animation',ap4h:'Apple ProRes',ap4x:'Apple ProRes',apch:'Apple ProRes',apcn:'Apple ProRes',apcs:'Apple ProRes',apco:'Apple ProRes'};
// what kind of movie it is, from its own list of contents. '' = not a .mov or .mp4, or nothing this knows
async function kind(id,size,from){ const four=(b,o)=>String.fromCharCode(b[o],b[o+1],b[o+2],b[o+3]); let o=0;
  for(let n=0;n<40&&o+16<=size;n++){ const h=await part(id,o,o+15,from), v=new DataView(h.buffer); let len=v.getUint32(0); const t=four(h,4); if(!/^[a-z0-9 ]{4}$/i.test(t)) return ''; if(len===1) len=v.getUint32(8)*4294967296+v.getUint32(12); else if(len===0) len=size-o; if(len<8) return '';
    if(t==='moov'){ const b=await part(id,o,Math.min(o+Math.min(len,12e6),size)-1,from); for(let i=0;i<b.length-24;i++) if(b[i]===115&&four(b,i)==='stsd'){ const k=four(b,i+16); if(KIND[k]) return KIND[k]; } return ''; } o+=len; } return ''; }
/* read(id,{size,every,at,box,width,quality,onOpen,onStill,alive,from}) (at: only these seconds; box: only this part of the picture, [left,top,right,bottom] from 0 to 1): calls onStill({n,of,t,blob}) for each picture, in order, and gives back {kind,dur,w,h,stills,mb,openMs,ms}.
   A movie that won't open or stops says why: {kind} is what it is, {won't:'kind'} this browser can't play it, {won't:'stall'} nothing came. from: another address, for tests */
async function read(id,o){ o=o||{}; const t0=performance.now(), alive=o.alive||(()=>true), every=o.every||1.2, size=o.size||+(await gGet('drive/v3/files/'+id,{fields:'size',supportsAllDrives:'true'})).size, k=await kind(id,size,o.from);
  const v=document.createElement('video'); v.muted=true; v.playsInline=true; v.crossOrigin='anonymous'; v.preload='auto';
  const on=(ev,ms)=>new Promise((ok,no)=>{ const done=f=>x=>{ clearTimeout(z); v.removeEventListener(ev,a); v.removeEventListener('error',b); f(x); }, a=done(ok), b=done(()=>no(E(v.error&&v.error.code===2?'The connection to Google Drive dropped.':`This browser can’t play this movie${k?' ('+k+')':''}.`,{wont:v.error&&v.error.code===2?'stall':'kind',kind:k,say:v.error&&v.error.message||''}))), z=setTimeout(done(()=>no(E('Google Drive stopped sending the movie.',{wont:'stall',kind:k}))),ms); v.addEventListener(ev,a); v.addEventListener('error',b); });
  const load=async()=>{ const w=on('loadeddata',90000); v.src=(o.from||src)(id); v.load(); await w; };
  const drop=()=>{ v.removeAttribute('src'); v.load(); };
  try{ await load(); if(!v.videoWidth) throw E('This file has sound but no picture.',{wont:'kind',kind:k}); if(!isFinite(v.duration)||v.duration<=0) throw E('This movie doesn’t say how long it is.',{wont:'kind',kind:k});
    const dur=v.duration, openMs=performance.now()-t0, of=o.at?o.at.length:Math.max(1,Math.round(dur/every)), B=o.box||[0,0,1,1], sx=B[0]*v.videoWidth, sy=B[1]*v.videoHeight, sw=(B[2]-B[0])*v.videoWidth, sh=(B[3]-B[1])*v.videoHeight, c=document.createElement('canvas'), W=Math.round(Math.min(o.width||960,sw)); c.width=W; c.height=Math.round(W*sh/sw); const g=c.getContext('2d'); let mb=0; if(o.onOpen) o.onOpen({kind:k,dur,w:v.videoWidth,h:v.videoHeight,of,openMs});
    for(let n=0;n<of&&alive();n++){ const t=o.at?Math.min(Math.max(0,o.at[n]),dur-.05):(n+.5)*dur/of; for(let go=0;;go++){ try{ const w=on('seeked',45000); v.currentTime=t; await w; break; }catch(e){ if(e.wont!=='stall'||go>2||!alive()) throw E(e.message,{...e,at:t,n}); await wait(1500*(go+1)); await load().catch(()=>{}); } }
      g.drawImage(v,sx,sy,sw,sh,0,0,c.width,c.height); const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',o.quality||.7)); mb+=blob.size/1e6; if(o.onStill) await o.onStill({n,of,t,blob}); }
    return {kind:k,dur,w:v.videoWidth,h:v.videoHeight,stills:of,mb,openMs,ms:performance.now()-t0}; }
  finally{ drop(); } }
window.FCMovie={is,read,kind,src};
})();
