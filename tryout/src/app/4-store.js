// Shared data: roles and submissions. `db` (Claude artifact) reaches every device; without it, this browser only.
// `mine` holds what the shared store has not confirmed yet, so nothing is lost when it cannot be written.
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},saveL=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const KEY='tryout-v5',remote={roles:{},subs:{}};let mine=load(KEY,null),db=null;
const txt=(v,n=4000)=>v&&typeof v=='object'?{es:String(v.es??'').slice(0,n),en:String(v.en??'').slice(0,n)}:String(v??'').slice(0,n),arr=v=>Array.isArray(v)?v:[],okId=v=>/^[\w-]{1,80}$/.test(v);
// Other people can write these documents: force every field into its type before it reaches the page.
function fixRole(id,c){try{if(!okId(id)||!c||!c.title)return null;const r={...c,id,co:String(c.co??'').slice(0,80),place:String(c.place??'').slice(0,160),type:TYPES.includes(c.type)?c.type:'other',role:txt(c.role,160),title:txt(c.title,200),task:txt(c.task),deliver:txt(c.deliver),look:arr(c.look).map(x=>txt(x,400)),crit:arr(c.crit).slice(0,5).map(x=>txt(x,240)).filter(x=>x),qs:arr(c.qs).map(x=>txt(x,400)),tags:arr(c.tags).map(x=>txt(x,40)),hours:+c.hours||2,days:+c.days||7,off:c.off?1:0,mats:arr(c.mats),model:fixModel(c.model)};if(!r.model)delete r.model;
if(c.src&&!/^https:\/\//.test(c.src))delete r.src;if(r.guide&&!Array.isArray(r.guide.rubric))delete r.guide;if(r.code&&!(Array.isArray(r.code.files)&&r.code.test&&Array.isArray(r.code.solution)))delete r.code;for(const m of r.mats){if(!['csv','doc','screen'].includes(m.kind))return null;if(m.kind=='csv')build(m.spec)}candidateFiles(r,'es');factsText(r,'es');return r}catch{return null}}
function fixSub(id,s){try{if(!okId(id)||!s||!okId(s.role))return null;return{...s,id,n:String(s.n).replace(/\D/g,'').slice(0,4)||'0',name:typeof s.name==='string'?s.name.slice(0,80):'',direct:s.st===1&&s.direct===true,st:[1,2].includes(s.st)?s.st:0,acc:s.acc?1:0,ex:s.ex?1:0,own:+s.own||0,at:+s.at||0,art:[0,1,2,3].includes(s.art)?s.art:null,head:txt(s.head,200),built:txt(s.built),cut:txt(s.cut),link:typeof s.link==='string'?s.link.slice(0,400):'',why:txt(s.why),qa:arr(s.qa).map(q=>q&&!Array.isArray(q)?[txt(q.q,400),txt(q.a)]:[txt(q[0],400),txt(q[1])]),vids:arr(s.vids).map(v=>v?String(v).slice(0,80):0),sims:arr(s.sims),msgs:arr(s.msgs).map(m=>({by:m.by=='me'?'me':'co',t:txt(m.t)})),marks:s.marks&&typeof s.marks=='object'?s.marks:{},star:s.star?1:0,pool:s.pool?1:0,score:fixScore(s.score)}}catch{return null}}
// The company's model answer: never shown to candidates. ok = approved by the company.
function fixModel(m){if(!m||typeof m!='object')return null;const has=v=>String(typeof v=='object'?(v.es||'')+(v.en||''):v).trim(),answer=txt(m.answer,3000),keys=arr(m.keys).slice(0,6).map(x=>txt(x,300)).filter(has);return has(answer)||keys.length?{answer,keys,ok:m.ok?1:0,draft:['ai','local'].includes(m.draft)?m.draft:''}:null}
// A score is advice for the reviewer and feedback for the candidate: points 0-10 per criterion, total recomputed.
function fixScore(v){if(!v||typeof v!='object'||!Array.isArray(v.pts)||!v.pts.length)return null;const pts=v.pts.slice(0,6).map(n=>Math.max(0,Math.min(10,Math.round(+n)||0)));
return{k:['ai','demo','local'].includes(v.k)?v.k:'local',pts,why:arr(v.why).slice(0,6).map(x=>txt(x,300)),q:arr(v.q).slice(0,6).map(x=>txt(x,300)),sum:txt(v.sum,300),miss:txt(v.miss,300),tip:txt(v.tip,300),...(Array.isArray(v.kh)?{kh:v.kh.slice(0,6).map(x=>x?1:0),kq:arr(v.kq).slice(0,6).map(x=>txt(x,300))}:{}),total:scoreTotal(pts)}}
const fix={roles:fixRole,subs:fixSub};
for(const id in SEED.subs)SEED.subs[id]=fixSub(id,SEED.subs[id]);
const cleanAll=o=>{const r={roles:{},subs:{}};for(const k in r)for(const[id,v]of Object.entries(o?.[k]||{})){const x=fix[k](id,v);if(x)r[k][id]=x}return r};
if(!mine){mine={roles:{},subs:{}};// Roles from the older version were promised to stay in this browser: `loc` keeps them out of the shared store.
for(const c of arr(load('tryout-v3',{})?.mine))if(c?.id)mine.roles[c.id]={...c,co:c.co||CO,loc:1}}
mine=cleanAll(mine);
const all=k=>({...SEED[k],...remote[k],...mine[k]}),roles=()=>Object.values(all('roles')).sort((a,z)=>(z.at||0)-(a.at||0)),by=id=>all('roles')[id],subsOf=id=>Object.values(all('subs')).filter(s=>s.role==id).sort((a,z)=>a.at-z.at);
const writing={};
async function push(k,id){const s=mine[k][id];if(!db||writing[k+id]||s?.loc||k=='subs'&&by(s?.role)?.loc)return;writing[k+id]=1;try{for(let v;v=mine[k][id];){const d=JSON.parse(JSON.stringify(v));if(k=='subs')d.qa=d.qa.map(([q,a])=>({q,a}));await db.doc(k+'/'+id).set(d);if(mine[k][id]===v){remote[k][id]=v;delete mine[k][id];saveL(KEY,mine)}}}catch(e){console.warn('db',e?.code)}writing[k+id]=0}
function put(k,id,patch){mine[k][id]=fix[k](id,{...all(k)[id],...patch});saveL(KEY,mine);push(k,id);draw()}
addEventListener('storage',e=>{if(e.key==KEY&&e.newValue){mine=cleanAll(load(KEY,{}));draw()}});
(async()=>{try{db=await window.claude?.use('db')??null}catch{}if(!db)return;for(const k of['roles','subs'])db.collection(k).onSnapshot(s=>{remote[k]={};for(const d of s.docs){const x=fix[k](d.id,d.data());if(x)remote[k][d.id]=x}draw()},e=>{console.warn('db',e?.code);db=null;draw()});for(const k in mine)for(const id in mine[k])push(k,id);draw()})();
async function wipe(){if((me.sharedUntil||me.networkPending)&&!await syncCards('remove')){sure=2;draw();return}await syncListings(true);for(const k of[KEY,'tryout-portfolio','tryout-social','tryout-v3','tryout-apps','tryout-me','tryout-seen','tryout-employers','tryout-simulations'])try{localStorage.removeItem(k)}catch{}try{await idb('readwrite',s=>s.clear())}catch{}location.reload()}
// Videos stay on the device: IndexedDB, so the other tab can play them too.
const idb=(mode,operation)=>new Promise((resolve,reject)=>{
  const open=indexedDB.open('tryout',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('v');
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
    const connection=open.result,transaction=connection.transaction('v',mode);
    transaction.onabort=()=>reject(transaction.error);
    try{
      const request=operation(transaction.objectStore('v'));
      transaction.oncomplete=()=>resolve(request.result);
    }catch(error){reject(error)}
    finally{connection.close()}
  };
});
const urls=Object.create(null);
async function discardMedia(k){
  if(!k)return;
  if(urls[k])URL.revokeObjectURL(urls[k]);
  delete urls[k];
  await idb('readwrite',s=>s.delete(k));
}
async function keepVideo(f,clip=true){
  const key=(clip?'v':'f')+crypto.randomUUID();
  await idb('readwrite',s=>s.put(f,key));
  if(clip)urls[key]=URL.createObjectURL(f);
  return key;
}
function video(k){
  if(!/^v[\w-]{4,76}$/.test(k))return '';
  if(!(k in urls)){
    urls[k]='';
    idb('readonly',s=>s.get(k)).then(f=>{if(f){urls[k]=URL.createObjectURL(f);draw()}}).catch(()=>{});
  }
  return urls[k];
}
