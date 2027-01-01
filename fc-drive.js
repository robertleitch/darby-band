/* Reads a director's shared Google Drive folder and YouTube playlists from a pasted link. Used by the app (APP SETUP) and by the director setup.
   FCK is Google's kind of key that is meant to sit in a web page: it only answers on darbybandscores.org and only for Drive, the Drive picker and YouTube. It can only read. */
const FCK='AIzaSyBRaSQbBjrfGv8HWxxC9f4URU27kXm-ntw';
const GD_FOLDER='application/vnd.google-apps.folder';
// the id inside a pasted link ('' = that isn't one)
const gdLinkId=s=>{ s=String(s||'').trim(); const m=/drive\.google\.com\/(?:.*\/)?folders\/([\w-]{15,})/.exec(s)||/drive\.google\.com\/.*[?&]id=([\w-]{15,})/.exec(s); return m?m[1]:''; };
const ytLinkId=s=>{ s=String(s||'').trim(); const m=/(?:youtube\.com|youtu\.be)\/.*[?&]list=([\w-]{10,})/.exec(s); return m?m[1]:''; };
async function gGet(u,q){ let r; try{ r=await fetch('https://www.googleapis.com/'+u+'?'+new URLSearchParams({...q,key:FCK})); }catch(e){ throw Object.assign(new Error('Could not reach Google. Check the internet connection.'),{net:true}); }
  const j=await r.json().catch(()=>({})); if(!r.ok) throw Object.assign(new Error((j.error&&j.error.message||'Google said no').replace(/<[^>]+>/g,'')+' ('+r.status+')'),{code:r.status}); return j; }
async function gAll(u,q,max=20){ let out=[], pt=''; for(let i=0;i<max;i++){ const j=await gGet(u,{...q,...(pt?{pageToken:pt}:{})}); out=out.concat(j.files||j.items||[]); pt=j.nextPageToken||''; if(!pt) break; } return out; }
const gdKids=id=>gAll('drive/v3/files',{q:`'${id}' in parents and trashed=false`,fields:'nextPageToken,files(id,name,mimeType,modifiedTime)',pageSize:'1000',supportsAllDrives:'true',includeItemsFromAllDrives:'true'});
// find Drill, Scores and Audio wherever they sit: in the linked folder itself or inside its SHOW folder. Loose files are sorted by what they are.
async function gdRead(folder){ const info=await gGet('drive/v3/files/'+folder,{fields:'id,name,mimeType',supportsAllDrives:'true'});
  if(info.mimeType!==GD_FOLDER) throw new Error('That link is a file, not a folder. Paste the link to the band’s folder.');
  const isF=f=>f.mimeType===GD_FOLDER, sort=(a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}), nm=f=>f.name.trim().toLowerCase();
  let top=await gdKids(folder); const wrap=top.filter(f=>isF(f)&&['show','field commander files'].includes(nm(f)));
  for(const w of wrap) top=top.concat(await gdKids(w.id));
  const subs=[], got={Drill:[],'Show Music':[],'Other Music':[],Audio:[]}, put=(k,fs,sub)=>fs.filter(f=>!isF(f)).sort(sort).forEach(f=>got[k].push({id:f.id,n:f.name,m:f.mimeType,t:f.modifiedTime||'',...(sub?{sub}:{})}));
  const other=async (k)=>{ put('Other Music',k); for(const d of k.filter(isF).sort(sort)){ const x=(await gdKids(d.id)); subs.push(d.name); put('Other Music',x,d.name); } };
  const has=new Set(), at={};   // at: the folders' own ids, to open them in Google Drive
  for(const f of top.filter(isF).sort(sort)){ const n=nm(f);
    if(n==='drill'||n==='audio'){ const k=n==='drill'?'Drill':'Audio'; has.add(k); at[k]=f.id; put(k,await gdKids(f.id)); }
    else if(n==='show music'){ has.add('Scores'); at['Show Music']=f.id; put('Show Music',await gdKids(f.id)); }
    else if(n==='other music'){ has.add('Scores'); at['Other Music']=f.id; await other(await gdKids(f.id)); }
    else if(n==='scores'||n==='music'){ has.add('Scores'); at.Scores=f.id; const k=await gdKids(f.id); put('Show Music',k);
      for(const d of k.filter(isF)){ if(nm(d)==='show music'){ at['Show Music']=d.id; put('Show Music',await gdKids(d.id)); } else if(nm(d)==='other music'){ at['Other Music']=d.id; await other(await gdKids(d.id)); } } } }
  top.filter(f=>!isF(f)).forEach(f=>{ const x=/\.(\w+)$/.exec(nm(f)), k=!x?'':/^3d[a-z]$/.test(x[1])?'Drill':/^(musicxml|mxl|xml|sib|sibz)$/.test(x[1])?'Show Music':/^(mp3|wav|m4a|aac|ogg|aif|aiff|flac)$/.test(x[1])?'Audio':''; if(k){ has.add(k==='Show Music'?'Scores':k); put(k,[f]); } });
  return {name:info.name,got,subs,at,miss:['Drill','Scores','Audio'].filter(s=>!has.has(s))}; }
const gdWhy=e=>e.code===404?'The app can’t open this folder. In Google Drive, share it as “Anyone with the link”, then tap CHECK FOR NEW.':e.message;
