/* Draws sheet music in the background, for fc-pages.js. A score file (MusicXML) goes in, pictures of its pages (SVG text) come out.
   The drawing is done by Verovio (www.verovio.org, LGPL-3.0, see lib/LICENSE-verovio.txt), the whole engine in one file, not changed. Loaded only when there is a page to draw. */
importScripts('/lib/verovio-toolkit-wasm.js?v=6.5.0');
let tk; const ready=new Promise(ok=>{ const go=()=>{ tk=new verovio.toolkit(); ok(); }; verovio.module.calledRun?go():verovio.module.onRuntimeInitialized=go; });
console.warn=console.error=console.log=()=>{};   // the engine writes a line for every small thing it finds in a file
const staff=s=>(/<staff>(.*?)<\/staff>/.exec(s)||[,'1'])[1], voice=s=>(/<voice>(.*?)<\/voice>/.exec(s)||[,'1'])[1], NOTE=/(<note[\s>][\s\S]*?<\/note>)/;
// Sibelius writes the end of an 8va line before the last note it covers, with a small offset: it goes after that note
const octs=src=>src.replace(/<measure [\s\S]*?<\/measure>/g,m=>{ if(!/<octave-shift[^>]*type="stop"/.test(m)) return m; const P=m.split(/(<note[\s>][\s\S]*?<\/note>|<direction[\s>][\s\S]*?<\/direction>)/);
  for(let i=1;i<P.length;i+=2){ if(!/^<direction/.test(P[i])||!/<octave-shift[^>]*type="stop"/.test(P[i])||!(+(/<offset[^>]*>([^<]*)/.exec(P[i])||[,0])[1]>0)) continue; let j=i+2; while(j<P.length&&!(/^<note/.test(P[j])&&staff(P[j])===staff(P[i]))) j+=2; if(j>=P.length) continue;
    while(j+2<P.length&&/^<note/.test(P[j+2])&&/<chord\s*\/>/.test(P[j+2])) j+=2; P[j]+=P[i].replace(/<offset[\s\S]*?<\/offset>/,''); P[i]=''; }
  return P.join(''); });
// a slide with a start and no end: it ends on the next note of the same voice
const slides=src=>src.replace(/<part id="[^"]+"[\s\S]*?<\/part>/g,p=>{ if(!/<(glissando|slide)/.test(p)) return p; const N=p.split(NOTE);
  for(let i=1;i<N.length;i+=2){ const m=/<(glissando|slide)[^>]*type="start"([^>]*)>/.exec(N[i]); if(!m) continue; let j=i+2; while(j<N.length&&(voice(N[j])!==voice(N[i])||/<chord\s*\/>|<rest|<grace/.test(N[j]))) j+=2; if(j>=N.length||new RegExp('<'+m[1]+'[^>]*type="stop"').test(N[j])) continue;
    const t=/line-type="[^"]*"/.exec(m[0]), s=`<${m[1]} type="stop"${t?' '+t[0]:''} />`; N[j]=/<notations>/.test(N[j])?N[j].replace('<notations>','<notations>'+s):N[j].replace('</note>',`<notations>${s}</notations></note>`); }
  return N.join(''); });
const S={}, first=s=>/<part id="([^"]+)"/.exec(s)[1];
function prep(t,off){ const src=slides(octs(t.replace(/<credit [\s\S]*?<\/credit>/g,'').replace(/<lyric([^>]*) number="[^"]*"/g,'<lyric$1 number="1"')
    // sticking under a grace note goes with the note it leads to: the engine has no place for it under the small one
    .replace(/(<note(?:(?!<\/note>)[\s\S])*?<grace(?:(?!<\/note>)[\s\S])*?)(<lyric[\s\S]*?<\/lyric>)(\s*<\/note>(?:(?!<\/note>)[\s\S])*)(<\/note>)/g,(m,a,l,c,e)=>a+c+l+e)
    .replace(/<print[^>]*?\/>/g,'').replace(/<print[\s\S]*?<\/print>/g,'').replace(/<direction[^>]*>(?:(?!<\/direction>)[\s\S])*?<words[^>]*>[\uf000-\uf0ff]<\/words>(?:(?!<\/direction>)[\s\S])*?<\/direction>/g,''))), D={};
  // the marks, tempos and rits are written on the top line only. Every instrument's own page needs them
  const f=first(src), p=new RegExp(`<part id="${f.replace(/[^\w-]/g,'\\$&')}">[\\s\\S]*?</part>`).exec(src)[0];
  let i=0; for(const m of p.matchAll(/<measure [\s\S]*?<\/measure>/g)){ const d=[...m[0].matchAll(/<direction[ >][\s\S]*?<\/direction>/g)].map(a=>a[0]).filter(a=>/<rehearsal|<metronome|>\s*(rit|rall|accel)/i.test(a)); if(d.length) D[i]=d.join(''); i++; }
  return {src,D,off}; }
const X=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;');
function xml(s,ids,full,names){ let x=s.src; const K=new Set(ids), F=ids[0];
  if(F!==first(x)) x=x.replace(/<part id="([^"]+)"[\s\S]*?<\/part>/g,(m,i)=>{ if(i!==F) return m; let k=-1; return m.replace(/<measure [^>]*>(\s*<attributes>[\s\S]*?<\/attributes>)?/g,a=>a+(s.D[++k]||'')); });
  if(!full) x=x.replace(/<part id="([^"]+)"[\s\S]*?<\/part>/g,(m,i)=>K.has(i)?m:'').replace(/<score-part id="([^"]+)"[\s\S]*?<\/score-part>/g,(m,i)=>K.has(i)?m:'').replace(/<part-group[^>]*\/>/g,'').replace(/<part-group[\s\S]*?<\/part-group>/g,'');
  x=x.replace(/<part id[\s\S]*?<\/part>/g,p=>{ let k=s.off; return p.replace(/<measure number="[^"]*"/g,()=>`<measure number="${k++}"`); });
  return x.replace(/<score-part id="([^"]+)"[\s\S]*?<\/score-part>/g,(m,i)=>{ m=m.replace(/<part-(name|abbreviation)-display[\s\S]*?<\/part-\1-display>/g,''); return ids.length===1?m.replace(/<part-name[^>]*>[^<]*<\/part-name>/,'<part-name></part-name>').replace(/<part-abbreviation[\s\S]*?<\/part-abbreviation>/,''):m.replace(/<part-name[^>]*>[^<]*<\/part-name>/,`<part-name>${X(names[i]||'')}</part-name>`); }); }
onmessage=async e=>{ await ready; const q=e.data; try{ if(q.src){ S[q.h]=prep(q.src,q.off); return postMessage({id:q.id}); }
    const x=xml(S[q.h],q.ids,q.full,q.names||{}), svgs=[];
    q.ws.forEach((w,i)=>{ tk.setOptions({pageWidth:w,pageHeight:60000,scale:100,breaks:'auto',header:'none',footer:'none',svgViewBox:true,pageMarginLeft:20,pageMarginRight:20,pageMarginTop:20,pageMarginBottom:30,condense:'none',multiRestStyle:'auto',spacingStaff:q.ids.length>1?8:12,spacingSystem:q.ids.length>1?8:4,justifyVertically:false,justificationSystem:1});
      if(i) tk.redoLayout(); else if(!tk.loadData(x)) throw new Error('The engine could not read it'); const o=[]; for(let p=1;p<=tk.getPageCount();p++) o.push(tk.renderToSVG(p)); svgs.push(o); });
    postMessage({id:q.id,svgs}); }catch(x){ postMessage({id:q.id,err:String(x&&x.message||x)}); } };
