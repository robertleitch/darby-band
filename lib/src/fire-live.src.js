// Google's Firestore code, cut down to one thing: watch one document. fc-rehearse.js loads it when REHEARSAL is turned on.
import {initializeApp,deleteApp} from 'firebase/app';
import {getFirestore,doc,onSnapshot,setLogLevel,terminate} from 'firebase/firestore';
setLogLevel('silent'); let n=0;
window.fcWatch=(project,path,got,bad)=>{ const a=initializeApp({projectId:project},'live'+(++n)), f=getFirestore(a);
  let off=onSnapshot(doc(f,path),s=>{ if(!s.metadata.fromCache) got(s.exists()?s.data():null); },e=>{ off=null; bad(e.code); });
  return ()=>{ if(off) off(); off=null; terminate(f).catch(()=>{}).then(()=>deleteApp(a)).catch(()=>{}); }; };
