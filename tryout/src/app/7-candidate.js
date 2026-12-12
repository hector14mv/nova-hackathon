// Candidate platform.
const old=load('tryout-v3',{})?.me,me={id:'p'+Math.random().toString(36).slice(2,10),name:'Noa Prieto',about:b('Estudio Ingeniería de Telecomunicación en la UPC. En mis prácticas de análisis de datos en Vela CX clasifiqué 340 llamadas de soporte. Usé SQL para estudiar abandonos en agentes de voz con IA. Busco mi primer puesto de producto en Barcelona.','I study Telecommunications Engineering at UPC. During my data analytics internship at Vela CX I classified 340 support calls. I used SQL to study dropouts in AI voice agents. I am looking for my first product role in Barcelona.'),areas:['product','data'],tags:['sql','voice','analytics','ai'],hours:2,known:SROLES.map(c=>c.id),...(old&&Array.isArray(old.tags)&&Array.isArray(old.areas)?old:{}),...load('tryout-me',{})};
const apps=load('tryout-apps',{}),keepMe=()=>{saveL('tryout-me',me.remember?me:{...me,about:''});saveL('tryout-apps',apps)};keepMe();
const readingCV=new WeakSet();
addEventListener('storage',e=>{
  if(e.key==='tryout-apps'&&e.newValue){
    const changed=load('tryout-apps',{});
    for(const [id,m] of Object.entries(changed))if(m?.done)apps[id]=m;
    draw();
  }
});
const U={v:'feed',rec:me.registered?1:0,fid:null,app:null,sid:null,msg:'',busy:0,metxt:''};
const sidOf=id=>id+'-'+me.id,mySubs=()=>Object.values(all('subs')).filter(s=>s.id==sidOf(s.role)).sort((a,z)=>z.at-a.at);
// A fictional local inbox item lets the two panes demo a reply immediately.
// It is never created in the shared artifact or for a different profile.
if(!window.claude && (apps.fellow?.example || !me.registered && me.name==='Noa Prieto' && !apps.fellow && !all('subs')[sidOf('fellow')])){
  const id=sidOf('fellow'),role=by('fellow');
  SEED.subs[id]=fixSub(id,{role:role.id,n:'01',at:T0-DAY,st:1,own:1,
    head:b('El segundo intento','The second attempt'),
    built:b('El abandono es de 8 sobre 12 frente a 2 sobre 18. Revisaría si el reconocimiento de fechas falla antes de atribuir el abandono al guion.','Dropout is 8 out of 12 versus 2 out of 18. I would check date recognition before blaming the script.'),
    qa:[[role.qs[0],b('Compararía cuatro llamadas con repetición que acaban bien con cuatro abandonos.','Compare four successful calls with a repeat prompt against four abandoned calls.')]],
    msgs:[{by:'co',t:b('Simulación de Tryout. Nos interesa tu análisis de los abandonos. ¿Podemos hablar el jueves?','Tryout simulation. We are interested in your analysis of dropped calls. Could we talk on Thursday?')}]});
  apps.fellow={done:1,example:true,resume:{name:'Noa Prieto',tags:['sql','voice','analytics'],cv:b('2026   Prácticas de análisis · Vela CX\nClasifiqué 340 llamadas de soporte y construí un panel de abandonos por intención con SQL.\n\n2022 – 2027   Ingeniería de Telecomunicación · UPC\nProyecto de fin de grado sobre errores de reconocimiento de fechas en asistentes de voz. Inglés C1.','2026   Analytics internship · Vela CX\nClassified 340 support calls and built a SQL dashboard for dropouts by intent.\n\n2022 – 2027   Telecommunications Engineering · UPC\nFinal project on date recognition errors in voice assistants. English C1.')}};
  keepMe();
}
function localProfile(value){
  me.tags=Object.keys(WORDS).filter(k=>WORDS[k].test(value));
  me.areas=Object.keys(AREA).filter(k=>AREA[k].some(q=>me.tags.includes(q)));
  if(/product manager|producto|product owner/i.test(value))me.areas.push('product');
  me.areas=[...new Set(me.areas)];U.msg='localCV';U.fid=null;keepMe();
}
function profileResult(){
  const matches=ranked().filter(x=>x.s>0);
  return `<div class="recommend" role="status"><b>${matches.length?matches.length+' '+t(matches.length===1?'cvOne':'cvCount'):t('cvNone')}</b>
    ${matches.slice(0,3).map(({c,tags})=>`<button data-a="pick" data-v="${c.id}">${who(c)} · ${esc(placeOf(c))}<small>${esc(tags.map(tagL).join(', ')||t(c.type))}</small></button>`).join('')}</div>`;
}
const ranked=()=>roles().filter(c=>!c.off).map(c=>matchRole(c,me)).sort((a,z)=>z.s-a.s);
const date=s=>new Date(s.at+(by(s.role)?.days||7)*DAY).toLocaleDateString(lang=='es'?'es-ES':'en-GB',{day:'numeric',month:'long'});
const left=m=>{const s=Math.max(0,Math.round((m.end-Date.now())/1e3)),p=n=>String(n).padStart(2,'0');return`${s>=86400?Math.floor(s/86400)+' '+t(s<172800?'oneDay':'d')+' · ':''}${p(Math.floor(s/3600)%24)}:${p(Math.floor(s/60)%60)}:${p(s%60)}`};
const backToList=k=>`<button class="backlist" data-view="${k}">${icon('back')}${t(k==='feed'?'backFeed':'backMine')}</button>`;
function listing(c,selected,submission,match){
  const fresh=submission?news('me',submission):!me.known.includes(c.id);
  const title=L(c.role);
  const id=submission?.id||c.id;
  return `<button id="${submission?'m':'f'}${id}" data-a="${submission?'openm':'pick'}" data-v="${id}" ${press(selected)} class="listing">
    <span class="byline"><span class="initial">${esc(c.co.slice(0,1))}</span>${esc(c.co)}${fresh?`<em>${t('fresh')}</em>`:''}${submission?icon('next'):''}</span>
    <b>${esc(title)}</b>
    ${match?.s?`<small class="matchReasons">${icon('spark')}${esc([...(match.ar?[t(c.type)]:[]),...match.tags.map(tagL)].slice(0,3).join(' · '))}</small>`:''}
    ${!submission&&c.id==='bcn'?voiceArt:''}
    ${!submission?`<small>${t(settings(c).kind)} · ${t(settings(c).deadline)}</small>`:''}
    ${!submission&&all('subs')[sidOf(c.id)]?`<small>${t('seemine')}</small>`:''}
    ${submission&&apps[c.id]?.example?`<small>${t('sampleApp')}</small>`:''}
    <small>${submission?t(submission.direct?'directChat':submission.acc?'chat':'m'+submission.st):esc(placeOf(c)||L(c.title))+' · '+c.hours+' h'}</small>
    ${c.src?`<small>${t('demo')}</small>`:''}
  </button>`;
}
function attachForm(m){
  return `<div class="attach">
    <label><input id="attach" type="checkbox" ${m.attach?'checked':''}>${t('attach')}</label>
    <p class="hint">${t('attachHint')}</p>
    ${m.attach?`<label for="cv-name">${t('name')}</label><input id="cv-name" type="text" data-m="cvName" maxlength="80" value="${esc(m.cvName)}">
    <label for="cv-body">${t('cvBody')}</label><textarea id="cv-body" rows="5" data-m="cvText" maxlength="9000" ${readingCV.has(m)?'disabled':''}>${esc(m.cvText)}</textarea>
    <label class="file">${t('cvFile')}<input id="cv-upload" ${readingCV.has(m)?'disabled':''} type="file" accept=".txt,.md,.pdf,.docx"></label>`:''}</div>`;
}
const VU={
feed:discover,
mine(){const l=mySubs(),w=Object.keys(apps).filter(id=>!apps[id].done&&by(id)&&!by(id).off&&!all('subs')[sidOf(id)]);if(!l.length&&!w.length)return top(t('timeline'))+`<div class="sheet"><p>${t('minee')}</p><div style="margin-top:14px">${btn('gofeed','feedh','go')}</div></div>`;
const s=l.find(x=>x.id==U.sid)||l[0],c=s&&by(s.role);if(s){U.sid=s.id;if(U.detail||P.me.clientWidth>860)see('me',s)}
return top(t('timeline'))+`<div class="feed ${U.detail?'detail':''}"><div class="list">${l.map(x=>listing(by(x.role),x===s,x)).join('')}${w.map(id=>`<button id="start${id}" data-a="start" data-v="${id}">${esc(by(id).co)}<b>${esc(L(by(id).title))}</b><small>${t('mw')}</small></button>`).join('')}</div>${s?`<div id="det" class="sheet">${backToList('mine')}<div class="row" style="flex-wrap:nowrap;align-items:flex-start">${mini(s.n)}<div><h2>${t(s.direct?'directChat':s.acc?'chat':'m'+s.st)}</h2><p>${who(c)}</p>${apps[c.id]?.example?`<small>${t('sampleApp')}</small>`:''}</div></div>
${s.st==0?`<p class="note" style="margin-top:16px">${c.src?`${t('demoend')} ${esc(c.co)}.`:`${t('rby')} ${date(s)}.`}</p>`:s.st==2?`${thread(s,c,'me')}<h3 style="margin-top:18px">${t('told')}</h3><blockquote>${esc(L(s.why))}</blockquote>`:`${thread(s,c,'me')}${demoNote(c)}<div class="form" style="margin-top:16px">${s.direct?`<p class="hint">${t('chatHint')}</p>`:s.acc||resumeOf(s)?'':`<p class="hint">${t('accp')}</p>`}${area('metxt','yourm',U.metxt||(s.direct||s.acc?'':t('accdef')),2)}<div>${btn('tell',s.direct||s.acc?'sendm':'acc','go')}</div></div>`}
${jobDetails(c)}<details class="owncv"><summary>${t('resume')}</summary>${resumeView(s)}</details><div class="decide"><h2>${t('sentw')}</h2>${work(s,1)}${s.qa.map((q,i)=>`<div><h3>${esc(L(q[0]))}</h3>${s.vids[i]?(video(s.vids[i])?`<div class="stage" style="margin-top:8px"><video src="${video(s.vids[i])}" controls playsinline></video></div>`:`<p class="hint">${t('noVid')}</p>`):''}${L(q[1])?`<p style="margin-top:6px">${esc(L(q[1]))}</p>`:''}</div>`).join('')}</div></div>`:''}</div>`},
net:networkView,
prof(){if(!me.registered)return cardSummary();return top(t('proh'),t('prop'))+cardSummary()+`<div class="two"><div class="sheet form"><div><label for="p-name">${t('name')}</label><input type="text" id="p-name" value="${esc(me.name)}"><p class="hint" style="margin-top:6px">${t('namep')}</p></div><div><label for="about">${t('about')}</label><textarea id="about" rows="5" placeholder="${t('aboutph')}">${esc(L(me.about))}</textarea></div><label class="consent"><input id="remember" type="checkbox" ${me.remember?'checked':''}>${t('rememberResume')}</label><div class="row"><label class="file">${t('upcv')}<input type="file" id="cvfile" accept=".pdf,.docx,.txt,.md"></label>${btn('local','scanCV','go')}${btn('readme',U.busy=='me'?'readingme':'readme','line','',U.busy)}</div><p class="hint">${t('cvHint')}</p>${msg(U)}${profileResult()}</div>
<div class="sheet form"><div><span class="lab">${t('areas')}</span><div class="chips">${TYPES.map(k=>`<button id="ar${k}" data-a="area" data-v="${k}" ${press(me.areas.includes(k))}>${t(k)}</button>`).join('')}</div></div><div><span class="lab">${t('skills')}</span><div class="chips">${me.tags.map((k,i)=>`<span class="tag">${esc(tagL(k))}<button data-a="deltag" data-v="${i}" aria-label="${t('del')}: ${esc(tagL(k))}">×</button></span>`).join('')}</div><div class="q" style="margin:12px 0 0"><input type="text" id="newtag" aria-label="${t('newt')}" placeholder="${t('newt')}">${btn('addtag','addt')}</div></div><div><span class="lab">${t('myh')}</span>${opts([1,2,3],me.hours,'myh',n=>`${t('upto')} ${n} h`)}</div><div>${btn('gofeed','goFeed','go')}</div></div></div>`}};
const steps=n=>`<ol class="steps">${['s1','s2','s3','s4'].map((k,i)=>`<li ${i==n?'aria-current="step"':''}>${i+1}. ${t(k)}</li>`).join('')}</ol>`;
const FL=[0,
(c,m)=>`<div class="two"><div class="sheet form"><h1>${t('h2')}</h1>${deliveryForm(c,m)}<div><label for="m-cut">${t('fc')}</label><textarea id="m-cut" data-m="cut">${esc(L(m.cut))}</textarea></div>${attachForm(m)}${msg(U)}<div class="row">${btn('submit',U.busy=='sub'?'subbing':'sub','go','',U.busy||readingCV.has(m)||savingMedia.has(m)||expired(m))}${btn('ex','ex','line','',U.busy)}</div>${canSave()?`<div>${btn('zipm','zipall')}</div>`:''}${look(c,'lookme')}${mats(c)}</div><div class="bib"><p style="margin:0;font-weight:600">${t('tl')}</p><div class="clock" data-left></div><div style="height:22px"></div>${bibIn(c)}</div></div>`,
videoForm,
(c,m)=>{const s=all('subs')[sidOf(c.id)]||{n:'',id:'',at:Date.now(),role:c.id};return`<div class="two"><div class="bib"><h2>${t('h4')}</h2><div class="num">${esc(s.n)}</div><p>${c.src?`${t('demoend')} ${esc(c.co)}.`:`${esc(c.co)} ${t('h4p')} ${date(s)}.`}</p></div><div class="sheet form"><h2>${t('timeline')}</h2><p>${t('neverShow')}</p><div class="row">${btn('openm','seemine','go',s.id)}${btn('gofeed','more','line')}<button data-view="net">${t('viewMatches')}</button></div></div></div>`}];
const meHtml=()=>{if(U.join)return registration('me');const m=U.app&&by(U.app)&&apps[U.app],main=m?steps(m.step)+`<details class="appjob"><summary>${who(by(U.app))} · ${esc(placeOf(by(U.app)))}</summary>${jobDetails(by(U.app))}</details>`+FL[m.step](by(U.app),m):VU[U.v]();return shell([['feed','feedS',roles().filter(c=>!c.off&&!me.known.includes(c.id)).length],['mine','mineS',mySubs().filter(s=>news('me',s)).length],['net','net',peopleBadge()],['prof','profS']],U.app?'':U.v,0,'',main)};
const goU=o=>{Object.assign(U,{msg:'',metxt:''},o);draw();up('me')};
const AU={
register(){beginRegistration('me',me.id)},
editCard(){beginRegistration('me',me.id,false,'',true)},
...socialActions,
record:recordClip,
async removefile(){
  const m=apps[U.app];if(!m.file||m.done||savingMedia.has(m))return;
  try{await discardMedia(m.file.key);delete m.file;U.msg='';keepMe()}catch{U.msg='storageError'}
  draw()
},
previous(){const m=apps[U.app];if(m.qi)m.qi--;else m.step=1;U.msg='';keepMe();draw();up('me')},
toggleRole(id,button){
  if(!by(id)||by(id).off)return;
  const prev=arr(me.savedRoles),remove=prev.includes(id);
  me.savedRoles=remove?prev.filter(x=>x!==id):[id,...prev];
  keepMe();
  U.saveError=arr(load('tryout-me',{}).savedRoles).includes(id)===remove;
  if(U.saveError)me.savedRoles=prev;
  if(!U.saveError&&remove&&U.rec===2&&U.fid===id){U.detail=false;U.fid=null}
  draw();
  const next=document.getElementById(button.id)||$('[data-a=scope][data-v="2"]',P.me);
  next?.focus({preventScroll:true});
},
scope(v){goU({rec:+v,detail:false,fid:null})},resetfilters(){goU({filter:{},jobQuery:"",filtersOpen:false,fid:null})},
view(v){goU({v,app:null,detail:false});if(v==='net'&&me.registered&&!window.claude)AU.refreshPeople()},
pick(v){if(U.v==='prof'){U.rec=1;U.filter={}}if(!me.known.includes(v))me.known.push(v);keepMe();goU({v:'feed',fid:v,detail:true})},
gofeed(){goU({v:'feed',app:null,fid:null,detail:false})},
openm(v){goU({v:'mine',app:null,sid:v,detail:true})},
area(v){const i=me.areas.indexOf(v);i<0?me.areas.push(v):me.areas.splice(i,1);U.fid=null;keepMe();draw()},deltag(v){me.tags.splice(+v,1);U.fid=null;keepMe();draw();$('#newtag',P.me).focus()},myh(v){me.hours=+v;U.fid=null;keepMe();draw()},
addtag(){const i=$('#newtag',P.me),k=i.value.trim()&&canon(i.value.slice(0,30));i.value='';if(k&&!me.tags.includes(k))me.tags.push(k);U.fid=null;keepMe();draw();$('#newtag',P.me).focus()},
local(){localProfile(L(me.about));draw();$('.recommend',P.me)?.scrollIntoView({block:'center'})},
async readme(){const x=L(me.about).trim();if(x.length<15){U.msg='need1';draw();return}U.busy='me';U.msg='';draw();const v=await ask('profile',{about:x},me.hours);
U.busy=0;if(x!==L(me.about).trim()){draw();return}U.fid=null;const tg=arr(v?.tags).map(s=>str(s,30)).filter(Boolean).map(canon);if(tg.length){me.tags=[...new Set(tg)].slice(0,8);const a=arr(v.areas).filter(k=>TYPES.includes(k));me.areas=a}
else{localProfile(x)}keepMe();draw();$('.recommend',P.me)?.scrollIntoView({block:'center'})},
async start(v){if(!await allowAction('me',me.id)||!['feed','mine'].includes(U.v)||U.join)return;if(!by(v)||all('subs')[sidOf(v)])return;if(by(v).off){goU({v:'feed',app:null});return}if(!apps[v]||apps[v].done){const c=by(v);apps[v]={step:1,link:'',built:'',cut:'',qs:[],ans:[],qi:0,end:Date.now()+windows[settings(c).deadline]*36e5}}if(apps[v].step===2&&!apps[v].videoFlow)Object.assign(apps[v],{step:1,qi:0,ans:[]});if(!me.known.includes(v))me.known.push(v);keepMe();goU({app:v})},
async ex(){
  const c=by(U.app),m=apps[U.app],e=startupWork[U.app]||EXW[U.app]||EXW[c.type]||EXW.data;
  exampleEvidence(c,m);Object.assign(m,{built:e[0],cut:e[1]});U.msg='';keepMe();draw();
  if(!m.link&&!m.file&&extensions[settings(c).format].includes('zip')){
    const content=zip([{path:'README.md',text:[L(c.title),L(m.built),L(m.cut)].join('\n\n')}]);
    await addMedia(new File([content],'tryout.zip',{type:'application/zip'}),'file');
  }
},
async submit(){const id=U.app,m=apps[id],c=by(id);if(expired(m)||savingMedia.has(m)||readingCV.has(m))return;
if(!L(m.built).trim()||!validWork(c,m)||m.link&&!safeSite(m.link)){U.msg='missingWork';draw();return}
if(!evidenceReady(c,m)){U.msg='reviewHint';draw();return}
if(!await allowAction('me',me.id)||U.app!==id||m!==apps[id]||expired(m))return;
if(m.attach&&(!m.cvName?.trim()||!m.cvText?.trim())){U.msg='cvRequired';draw();return}
m.resume=m.attach?{name:m.cvName.trim(),cv:m.cvText.trim(),tags:[...new Set([...(m.cvText===L(me.about)?me.tags:[]),...Object.keys(WORDS).filter(k=>WORDS[k].test(m.cvText))])]}:null;
// The first answer always requires a walkthrough, even for roles with no questions.
m.qs=[b(...T.walkthrough),...c.qs];m.own=m.qs.length;
if(!c.manual&&c.qs.length===1)m.qs.push(EXQ[1]);
m.step=2;m.qi=0;m.videoFlow=true;U.msg='';keepMe();draw();up('me');$('#theq',P.me)?.focus({preventScroll:true})},
sim(){const m=apps[U.app];m.ans[m.qi]={...m.ans[m.qi],t:startupWork[U.app]?.[2]||EXA[m.qi<m.own?0:m.qi-m.own+1]||EXA[0],s:1};keepMe();draw()},
async next(){const id=U.app,m=apps[id],c=by(id);
if(!m.videoFlow||m.done||expired(m)||savingMedia.has(m)||!validWork(c,m)||!answered(c,m,m.qi))return;
if(m.qi<m.qs.length-1){m.qi++;keepMe();draw();up('me');$('#theq',P.me).focus({preventScroll:true});return}
if(!evidenceReady(c,m)||!await allowAction('me',me.id)||U.app!==id)return;
if(!m.qs.every((_,i)=>answered(c,m,i))||!await checkSavedMedia(c,m))return;
if(U.app!==id||apps[id]!==m||m.done||expired(m)||all('subs')[sidOf(id)]||by(id)?.off)return;
const ex=id=='c1'&&m.built==EXW.c1[0]||m.built?.es&&m.built.es==EXW.c1[0].es,n=String(Math.max(0,...subsOf(id).map(s=>+s.n))+1).padStart(2,'0'),full=L(m.built).trim(),w=full.split(/(?<=[.!?:])\s/)[0],rest=full.slice(w.length).trim();m.done=1;m.step=3;keepMe();
put('subs',sidOf(id),{role:id,n,art:ex?3:null,st:0,head:ex?b('Salida de los domingos','Sunday group ride'):w.length>70?w.slice(0,w.lastIndexOf(' ',67))+'…':w.replace(/[.:]$/,''),built:!ex&&rest&&w.length<=70?rest:m.built,cut:m.cut,link:m.link,demo:m.demo||'',fields:evidenceData(c,m),own:m.own,ex:m.ex,qa:m.qs.map((q,i)=>[q,m.ans[i]?.t||'']),vids:m.ans.map(a=>a?.v||0),sims:m.ans.map(a=>a?.s?1:0),msgs:[],at:Date.now()});up('me')},
tell(){const s=all('subs')[U.sid],x=($('#metxt',P.me).value||'').trim();if(!x)return;U.metxt='';put('subs',s.id,{...(s.direct?{}:{acc:1,name:resumeOf(s)?.name||me.name.trim()||`${t('bibn')} ${s.n}`}),msgs:[...s.msgs,{by:'me',t:x}]})},
zipm(){const c=shown('me');save(zipName(c,''),candidateZip(c,lang))}};
