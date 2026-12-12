// Candidate platform.
const old=load('tryout-v3',{})?.me,me={id:'p'+Math.random().toString(36).slice(2,10),name:'Noa Prieto',about:b('Llevo tres años en atención al cliente y aprendí SQL por mi cuenta para responder mis propias preguntas. Me gusta hablar con usuarios y montar pruebas pequeñas. Voy en bici a todas partes.','I have spent three years in customer support and taught myself SQL to answer my own questions. I like talking to users and setting up small tests. I cycle everywhere.'),areas:['product','data'],tags:['sql','research','mobility','experiments'],hours:2,known:SROLES.map(c=>c.id),cof:{},...(old&&Array.isArray(old.tags)&&Array.isArray(old.areas)?old:{}),...load('tryout-me',{})};
const apps=load('tryout-apps',{}),keepMe=()=>{saveL('tryout-me',me);saveL('tryout-apps',apps)};keepMe();
const readingCV=new WeakSet();
addEventListener('storage',e=>{
  if(e.key==='tryout-apps'&&e.newValue){
    const changed=load('tryout-apps',{});
    for(const [id,m] of Object.entries(changed))if(m?.done)apps[id]=m;
    draw();
  }
});
const U={v:'feed',fid:null,app:null,sid:null,msg:'',busy:0,metxt:''};
const sidOf=id=>id+'-'+me.id,mySubs=()=>Object.values(all('subs')).filter(s=>s.id==sidOf(s.role)).sort((a,z)=>z.at-a.at);
// A fictional local inbox item lets the two panes demo a reply immediately.
// It is never created in the shared artifact or for a different profile.
if(!window.claude && (apps['ride-data']?.example || me.name==='Noa Prieto' && !apps['ride-data'] && !all('subs')[sidOf('ride-data')])){
  const id=sidOf('ride-data');
  const role=by('ride-data');
  const answer=b('Movería cinco bicis a Norte y tres a Centro. Quedan dos reservas sin cubrir en Norte y una en Centro.','I would move five bikes to North and three to Central. Two bookings at North and one at Central remain uncovered.');
  SEED.subs[id]=fixSub(id,{role:role.id,n:'01',at:T0-DAY,st:1,own:1,
    head:b('Ocho bicis, dos paradas','Eight bikes, two stops'),built:answer,
    qa:[[role.qs[0],b('Comprobaría qué reservas siguen activas antes de cargar la furgoneta.','I would check which bookings are still active before loading the van.')]],
    msgs:[{by:'co',t:b('Hola, Noa. Nos interesa cómo has repartido las bicis. ¿Te viene bien hablar el jueves?','Hi Noa, we liked your plan for the bikes. Can we talk on Thursday?')}]});
  apps[role.id]={done:1,example:true,resume:{name:'Noa Prieto',tags:['sql','mobility','analytics'],cv:b('2023 – 2026   Operaciones · Giro\nAnalicé incidencias de viajes con SQL y preparé informes semanales de demanda para el equipo de movilidad.','2023 – 2026   Operations · Giro\nAnalysed ride incidents with SQL and prepared weekly demand reports for the mobility team.')}};
  keepMe();
}
const ranked=()=>roles().filter(c=>!c.off).map(c=>{const ar=me.areas.includes(c.type),tags=c.tags.filter(k=>me.tags.includes(k)),long=c.hours>me.hours;return{c,ar,tags,long,s:ar||tags.length>1?(ar?3:0)+tags.length*2-(long?1:0):0}}).sort((a,z)=>z.s-a.s);
const date=s=>new Date(s.at+(by(s.role)?.days||7)*DAY).toLocaleDateString(lang=='es'?'es-ES':'en-GB',{day:'numeric',month:'long'});
const left=m=>{const s=Math.max(0,Math.round((m.end-Date.now())/1e3)),p=n=>String(n).padStart(2,'0');return`${Math.floor(s/3600)}:${p(Math.floor(s/60)%60)}:${p(s%60)}`};
const backToList=k=>`<button class="backlist" data-view="${k}">${icon('back')}${t(k==='feed'?'backFeed':'backMine')}</button>`;
function listing(c,selected,submission){
  const fresh=submission?news('me',submission):!me.known.includes(c.id);
  const title=submission?L(c.role):L(c.title);
  const id=submission?.id||c.id;
  return `<button id="${submission?'m':'f'}${id}" data-a="${submission?'openm':'pick'}" data-v="${id}" ${press(selected)} class="listing">
    <span class="byline"><span class="initial">${esc(c.co.slice(0,1))}</span>${esc(c.co)}${fresh?`<em>${t('fresh')}</em>`:''}${icon('next')}</span>
    <b>${esc(title)}</b>
    ${!submission&&c.id==='c1'?cycleArt:''}
    ${!submission&&all('subs')[sidOf(c.id)]?`<small>${t('seemine')}</small>`:''}
    ${submission&&apps[c.id]?.example?`<small>${t('sampleApp')}</small>`:''}
    <small>${submission?t(submission.acc?'chat':'m'+submission.st):esc(L(c.role))+' · '+c.hours+' h'}</small>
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
feed(){const f=ranked(),c=f.find(x=>x.c.id==U.fid)?.c||f[0]?.c;if(!c)return top(t('feedh'),t('nofits'));U.fid=c.id;const ok=f.filter(x=>x.s>0),rest=f.filter(x=>x.s<=0),row=x=>listing(x.c,x.c.id===c.id),m=f.find(x=>x.c==c),done=all('subs')[sidOf(c.id)];
return top(t('explore'))+`<div class="feed ${U.detail?'detail':''}"><div class="list"><p class="grp">${t('fits')}</p>${ok.map(row).join('')||`<p>${t('nofits')}</p>`}${rest.length?`<p class="grp">${t('rest')}</p>${rest.map(row).join('')}`:''}</div><div id="det">${backToList('feed')}${bib(c)}<div class="sheet form" style="margin-top:20px"><div class="note">${m.ar?`<p>${t('likes')}: <b>${t(c.type)}</b>.</p>`:''}${m.tags.length?`<p>${t('shares')}: <b>${m.tags.map(k=>esc(tagL(k))).join(', ')}</b>.</p>`:''}${m.s>0?'':`<p>${t('nofit')}</p>`}${m.long?`<p>${t('long')} (${c.hours} h).</p>`:''}</div><div class="row">${done?btn('openm','seemine','go',done.id):btn('start',apps[c.id]?'cont':'start','go',c.id)}${done?'':`<span class="hint">${t('nosign')}</span>`}</div>${look(c,'lookme')}<div><h2>${t('vh')}</h2><ul class="qs">${c.qs.map(q=>`<li>${esc(L(q))}</li>`).join('')}<li>${t('vq2')}</li></ul></div>${mats(c)}</div></div></div>`},
mine(){const l=mySubs(),w=Object.keys(apps).filter(id=>!apps[id].done&&by(id)&&!all('subs')[sidOf(id)]);if(!l.length&&!w.length)return top(t('timeline'))+`<div class="sheet"><p>${t('minee')}</p><div style="margin-top:14px">${btn('gofeed','feedh','go')}</div></div>`;
const s=l.find(x=>x.id==U.sid)||l[0],c=s&&by(s.role);if(s){U.sid=s.id;if(U.detail||P.me.clientWidth>860)see('me',s)}
return top(t('timeline'))+`<div class="feed ${U.detail?'detail':''}"><div class="list">${l.map(x=>listing(by(x.role),x===s,x)).join('')}${w.map(id=>`<button id="start${id}" data-a="start" data-v="${id}">${esc(by(id).co)}<b>${esc(L(by(id).title))}</b><small>${t('mw')}</small></button>`).join('')}</div>${s?`<div id="det" class="sheet">${backToList('mine')}<div class="row" style="flex-wrap:nowrap;align-items:flex-start">${mini(s.n)}<div><h2>${t(s.acc?'chat':'m'+s.st)}</h2><p>${who(c)}</p>${apps[c.id]?.example?`<small>${t('sampleApp')}</small>`:''}</div></div>
${s.st==0?`<p class="note" style="margin-top:16px">${c.src?`${t('demoend')} ${esc(c.co)}.`:`${t('rby')} ${date(s)}.`}</p>`:s.st==2?`<h3 style="margin-top:18px">${t('told')}</h3><blockquote>${esc(L(s.why))}</blockquote>`:`${thread(s,c,'me')}${demoNote(c)}<div class="form" style="margin-top:16px">${s.acc||resumeOf(s)?'':`<p class="hint">${t('accp')}</p>`}${area('metxt','yourm',U.metxt||(s.acc?'':t('accdef')),2)}<div>${btn('tell',s.acc?'sendm':'acc','go')}</div></div>`}
<details class="owncv"><summary>${t('resume')}</summary>${resumeView(s)}</details><div class="decide"><h2>${t('sentw')}</h2>${work(s,1)}${s.qa.map((q,i)=>`<div><h3>${esc(L(q[0]))}</h3>${s.vids[i]?(video(s.vids[i])?`<div class="stage" style="margin-top:8px"><video src="${video(s.vids[i])}" controls playsinline></video></div>`:`<p class="hint">${t('noVid')}</p>`):''}${L(q[1])?`<p style="margin-top:6px">${esc(L(q[1]))}</p>`:''}</div>`).join('')}</div></div>`:''}</div>`},
net(){const g=mySubs().map(s=>[by(s.role),subsOf(s.role).filter(x=>x.id!=s.id)]);return top(t('neth'),g.some(x=>x[1].length)?t('matesp'):g.length?t('first'):t('nete'))+(g.length?'':btn('gofeed','feedh','white'))+g.filter(x=>x[1].length).map(([c,l])=>`<div class="sheet" style="margin-bottom:20px"><h2>${esc(L(c.title))}</h2><p class="hint">${who(c)}</p><div class="mates">${l.map(s=>`<div>${mini(s.n)}<p><b>${esc(L(s.head))}</b><br>${esc(L(s.built))}</p>${s.seed?btn('cof',me.cof[s.id]?'cofd':'cof','',s.id,me.cof[s.id]):''}</div>`).join('')}</div><p class="hint" style="margin-top:14px">${t('ncof')}</p></div>`).join('')},
prof(){return top(t('proh'),t('prop'))+`<div class="two"><div class="sheet form"><div><label for="p-name">${t('name')}</label><input type="text" id="p-name" value="${esc(me.name)}"><p class="hint" style="margin-top:6px">${t('namep')}</p></div><div><label for="about">${t('about')}</label><textarea id="about" rows="7" placeholder="${t('aboutph')}">${esc(L(me.about))}</textarea></div><div class="row"><label class="file">${t('upcv')}<input type="file" id="cvfile" accept=".pdf,.docx,.txt,.md"></label>${btn('readme',U.busy=='me'?'readingme':'readme','go','',U.busy)}</div>${msg(U)}</div>
<div class="sheet form"><div><span class="lab">${t('areas')}</span><div class="chips">${TYPES.map(k=>`<button id="ar${k}" data-a="area" data-v="${k}" ${press(me.areas.includes(k))}>${t(k)}</button>`).join('')}</div></div><div><span class="lab">${t('skills')}</span><div class="chips">${me.tags.map((k,i)=>`<span class="tag">${esc(tagL(k))}<button data-a="deltag" data-v="${i}" aria-label="${t('del')}: ${esc(tagL(k))}">×</button></span>`).join('')}</div><div class="q" style="margin:12px 0 0"><input type="text" id="newtag" aria-label="${t('newt')}" placeholder="${t('newt')}">${btn('addtag','addt')}</div></div><div><span class="lab">${t('myh')}</span>${opts([1,2,3],me.hours,'myh',n=>`${t('upto')} ${n} h`)}</div><div>${btn('gofeed','goFeed','go')}</div></div></div>`}};
const steps=n=>`<ol class="steps">${['s1','s2','s3','s4'].map((k,i)=>`<li ${i==n?'aria-current="step"':''}>${i+1}. ${t(k)}</li>`).join('')}</ol>`;
const FL=[0,
(c,m)=>`<div class="two"><div class="sheet form"><h1>${t('h2')}</h1><div><label for="m-link">${t('fl')}</label><input type="text" inputmode="url" id="m-link" data-m="link" placeholder="https://" value="${esc(m.link)}"></div><div><label for="m-built">${t('fb')}</label><textarea id="m-built" data-m="built">${esc(L(m.built))}</textarea></div><div><label for="m-cut">${t('fc')}</label><textarea id="m-cut" data-m="cut">${esc(L(m.cut))}</textarea></div>${attachForm(m)}${msg(U)}<div class="row">${btn('submit',U.busy=='sub'?'subbing':'sub','go','',U.busy||readingCV.has(m))}${btn('ex','ex','line','',U.busy)}</div>${canSave()?`<div>${btn('zipm','zipall')}</div>`:''}${mats(c)}</div><div class="bib"><p style="margin:0;font-weight:600">${t('tl')}</p><div class="clock" data-left></div><div style="height:22px"></div>${bibIn(c)}</div></div>`,
(c,m)=>{const a=m.ans[m.qi]||{},last=m.qi==m.qs.length-1,u=a.v&&video(a.v);return`<div class="two"><div class="bib"><p style="margin:0 0 10px;font-weight:600">${m.qi+1} ${t('of')} ${m.qs.length}</p><h2 tabindex="-1" id="theq">${esc(L(m.qs[m.qi]))}</h2><p>${m.qi<m.own?`${t('qfrom')} ${esc(c.co)}`:t(m.ex?'fromex':'qai')}</p></div><div class="sheet form"><div><h1>${t('h3')}</h1><p style="margin-top:6px">${t('h3p')}</p></div>${m.ex?`<p class="note">${t('exq')}</p>`:''}${u?`<div class="stage"><video src="${u}" controls playsinline></video></div>`:''}<div class="row"><label class="file ${a.v?'':'go'}">${t('rec')}<input type="file" id="rec" data-vid accept="video/*" capture="user"></label><label class="file">${t('up')}<input type="file" id="up" data-vid accept="video/*"></label></div><div><label for="m-say">${t('writ')}</label><textarea id="m-say" data-say>${esc(L(a.t))}</textarea></div><div class="row">${btn('next',last?'fin':'nx','go','',!(a.v||L(a.t).trim()))}${btn('sim','usex','line')}</div></div></div>`},
(c,m)=>{const s=all('subs')[sidOf(c.id)]||{n:'',id:'',at:Date.now(),role:c.id},o=subsOf(c.id).filter(x=>x.id!=s.id).slice(0,3);return`<div class="two"><div class="bib"><h2 style="font-size:32px">${t('h4')}</h2><div class="num">${esc(s.n)}</div><p style="font-weight:500">${c.src?`${t('demoend')} ${esc(c.co)}.`:`${esc(c.co)} ${t('h4p')} ${date(s)}.`}</p></div><div class="sheet"><h2>${t('mates')}</h2><p style="margin-top:6px">${t(o.length?'matesp':'first')}</p><div class="mates">${o.map(x=>`<div>${mini(x.n)}<p><b>${esc(L(x.head))}</b><br>${esc(L(x.built))}</p></div>`).join('')}</div><div class="decide"><div class="row">${btn('openm','seemine','go',s.id)}${btn('gofeed','more','line')}</div></div></div></div>`}];
const meHtml=()=>{const m=U.app&&by(U.app)&&apps[U.app],main=m?steps(m.step)+FL[m.step](by(U.app),m):VU[U.v]();return shell([['feed','feedS',roles().filter(c=>!c.off&&!me.known.includes(c.id)).length],['mine','mineS',mySubs().filter(s=>news('me',s)).length],['net','net'],['prof','profS']],U.app?'':U.v,0,'',main)};
const goU=o=>{Object.assign(U,{msg:'',metxt:''},o);draw();up('me')};
const AU={
view(v){goU({v,app:null,detail:false})},
pick(v){if(!me.known.includes(v))me.known.push(v);keepMe();goU({fid:v,detail:true})},
gofeed(){goU({v:'feed',app:null,fid:null,detail:false})},
openm(v){goU({v:'mine',app:null,sid:v,detail:true})},
area(v){const i=me.areas.indexOf(v);i<0?me.areas.push(v):me.areas.splice(i,1);U.fid=null;keepMe();draw()},deltag(v){me.tags.splice(+v,1);U.fid=null;keepMe();draw();$('#newtag',P.me).focus()},myh(v){me.hours=+v;U.fid=null;keepMe();draw()},
addtag(){const i=$('#newtag',P.me),k=i.value.trim()&&canon(i.value.slice(0,30));i.value='';if(k&&!me.tags.includes(k))me.tags.push(k);U.fid=null;keepMe();draw();$('#newtag',P.me).focus()},
async readme(){const x=L(me.about).trim();if(x.length<15){U.msg='need1';draw();return}U.busy='me';U.msg='';draw();const v=await ask('profile',{about:x},me.hours);
U.busy=0;U.fid=null;const tg=arr(v?.tags).map(s=>str(s,30)).filter(Boolean).map(canon);if(tg.length){me.tags=[...new Set(tg)].slice(0,8);const a=arr(v.areas).filter(k=>TYPES.includes(k));if(a.length)me.areas=a}
else{me.tags=Object.keys(WORDS).filter(k=>WORDS[k].test(x));const a=Object.keys(AREA).filter(k=>AREA[k].some(q=>me.tags.includes(q)));if(a.length)me.areas=a;U.msg='kw'}keepMe();draw()},
start(v){if(!apps[v]||apps[v].done){const c=by(v);apps[v]={step:1,link:'',built:'',cut:'',qs:[],ans:[],qi:0,end:Date.now()+c.hours*36e5}}if(!me.known.includes(v))me.known.push(v);keepMe();goU({app:v})},
ex(){const m=apps[U.app],e=EXW[U.app]||EXW[by(U.app).type]||EXW.c1;Object.assign(m,{link:'https://example.com/demo',built:e[0],cut:e[1]});U.msg='';keepMe();draw()},
async submit(){const id=U.app,m=apps[id],c=by(id);if(!L(m.built).trim()){U.msg='need';draw();$('#m-built',P.me).focus();return}if(readingCV.has(m))return;
if(m.attach&&(!m.cvName?.trim()||!m.cvText?.trim())){U.msg='cvRequired';draw();return}
m.resume=m.attach?{name:m.cvName.trim(),cv:m.cvText.trim(),tags:[...new Set([...(m.cvText===L(me.about)?me.tags:[]),...Object.keys(WORDS).filter(k=>WORDS[k].test(m.cvText))])]}:null;
U.busy='sub';U.msg='';draw();
const v=await ask('questions',{task:L(c.task),built:L(m.built),cut:L(m.cut),own:c.qs.map(L).join(' / ')},c.hours);
const g=arr(v?.questions).map(x=>str(x,240)).filter(Boolean).slice(0,2);m.ex=g.length<2?1:0;m.qs=[...c.qs,...(m.ex?EXQ:g)];m.own=c.qs.length;m.step=2;U.busy=0;keepMe();draw();if(U.app==id){up('me');$('#theq',P.me)?.focus({preventScroll:true})}},
sim(){const m=apps[U.app];m.ans[m.qi]={...m.ans[m.qi],t:EXA[m.qi<m.own?0:m.qi-m.own+1]||EXA[0],s:1};keepMe();draw()},
next(){const id=U.app,m=apps[id],c=by(id);if(m.qi<m.qs.length-1){m.qi++;keepMe();draw();up('me');$('#theq',P.me).focus({preventScroll:true});return}
const ex=id=='c1'&&m.built==EXW.c1[0]||m.built?.es&&m.built.es==EXW.c1[0].es,n=String(Math.max(0,...subsOf(id).map(s=>+s.n))+1).padStart(2,'0'),full=L(m.built).trim(),w=full.split(/(?<=[.!?:])\s/)[0],rest=full.slice(w.length).trim();m.done=1;m.step=3;keepMe();
put('subs',sidOf(id),{role:id,n,art:ex?3:null,st:0,head:ex?b('Salida de los domingos','Sunday group ride'):w.length>70?w.slice(0,w.lastIndexOf(' ',67))+'…':w.replace(/[.:]$/,''),built:!ex&&rest&&w.length<=70?rest:m.built,cut:m.cut,link:m.link,own:m.own,ex:m.ex,qa:m.qs.map((q,i)=>[q,m.ans[i]?.t||'']),vids:m.ans.map(a=>a?.v||0),sims:m.ans.map(a=>a?.s?1:0),msgs:[],at:Date.now()});up('me')},
tell(){const s=all('subs')[U.sid],x=($('#metxt',P.me).value||'').trim();if(!x)return;U.metxt='';put('subs',s.id,{acc:1,name:resumeOf(s)?.name||me.name.trim()||`${t('bibn')} ${s.n}`,msgs:[...s.msgs,{by:'me',t:x}]})},
cof(v){me.cof[v]=1;keepMe();draw()},zipm(){const c=shown('me');save(zipName(c,''),candidateZip(c,lang))}};
