// Company platform.
const C={url:'',filter:'',v:'home',ws:CO,rid:null,sid:null,cur:0,mode:'',cotxt:'',msg:'',busy:0,t0:0,jd:'',ex:null,hours:2,days:7,res:null,note:'',ck:0,gw:0,pub:null};
const mineOf=ws=>roles().filter(c=>c.co==ws),teams=()=>[...new Set([CO,...roles().filter(c=>!c.off||subsOf(c.id).some(s=>!s.seed)).map(c=>c.co),C.ws])].filter(Boolean);
const dueIn=(s,c)=>c.days-Math.floor((Date.now()-s.at)/DAY),dueT=n=>n<0?t('late'):n==0?t('due0'):n==1?t('due1'):`${t('due')} ${n} ${t('d')}`;
const count=n=>n==1?`1 ${t('subs1')}`:`${n} ${t('subsn')}`;
const check=c=>!c.code?'':`<p class="note" role="status">${C.ck?t('ckrun'):c.check?.ok?esc(factsText({...c,mats:[]},lang)[0]):t(c.check?.ran?'ckbad':'ckno')}</p>`;
const guide=c=>{const f=factsText({...c,check:null},lang),g=c.guide;return`<div><h2>${t('gh')}</h2>${f.length?`<div class="hid"><b>${t('hid')}</b><ul>${f.map(h=>`<li>${esc(h)}</li>`).join('')}</ul></div>`:''}${g?g.rubric.map(r=>`<div class="mat"><h3>${esc(L(r.what))}</h3><p><b>${t('weak')}:</b> ${esc(L(r.weak))}</p><p><b>${t('strong')}:</b> ${esc(L(r.strong))}</p></div>`).join('')+`<div class="mat"><h3>${t('good')}</h3><p>${esc(L(g.answer))}</p></div>`:C.gw&&C.res==c?`<p class="note" role="status" style="margin-top:14px">${t('gwait')}</p>`:C.res==c?`<p class="note" style="margin-top:14px">${t('gfail')}</p><div style="margin-top:12px">${btn('gretry','gretry')}</div>`:''}</div>`};
const modelView=c=>{const m=modelOf(c);return m?`<div class="modeled ${m.ok?'ok':''}"><h2>${t('modelEd')}</h2><p class="hint">🔒 ${t('modelPriv')}</p><div class="ans">${esc(L(m.answer))}</div><h3>${t('keysH')}</h3><ul class="qs">${keysOf(c).map(k=>`<li>${esc(L(k))}</li>`).join('')}</ul></div>`:''};
const zips=c=>canSave()?`<div class="zips"><h2>${t('ziph')}</h2>${[['zipc','zipcp',candidateFiles,0],['zipe','zipep',companyFiles,C.res==c&&(C.gw||C.ck)]].map(([k,p,fn,w])=>`<div class="mat">${btn(k,k,'line','',w)}<p style="margin-top:10px">${t(w?'gwait':p)}</p><ul class="tree">${fn(c,lang).map(f=>`<li>${esc(f.path)}</li>`).join('')}</ul></div>`).join('')}</div>`:'';
const decide=(s,c)=>{if(rehearsing&&s.st===1)return pitchSent(s,c);if(s.st==2)return`${thread(s,c,'co')}<p class="note" role="status">${t('nos')}: ${quo(esc(L(s.why)))}</p>`;
if(C.mode)return`${s.direct?thread(s,c,'co'):''}${area('cotxt',C.mode=='no'?'why':'msgme',C.cotxt)}<div class="row">${btn('reply',C.mode=='no'?'send':C.mode==='meet'?'sendInvite':'sendm','go')}${btn('cancel','back','line')}</div>`;
if(s.st===1)return`<p class="note" role="status">${s.direct?t('directChat'):s.acc?`${t('met')} <b>${esc(displayName(s))}</b>.`:t('p0')}</p>${thread(s,c,'co')}
  ${sampleOf(s)?`<p class="hint">${t('seedm')}</p>`:''}
  ${area('cotxt','msgme',C.cotxt,2)}<div class="row">${btn('say','sendm','go')}${s.direct?btn('meet','inviteLater','line')+btn('no','no','line'):''}</div>`;
return`<div class="row">${rehearsing?'':btn('contact','contactNow','line')}${btn('meet','meet','go')}</div>`};
const VC={
home:desk,
roles(){const r=mineOf(C.ws);return top(t('rolesS'),t('rolesp'),btn('gonew','newS','go'))+(C.pub&&by(C.pub)?`<p class="note" role="status" style="margin-bottom:18px"><b>${t('pubd')}</b>${listedRoles().ids.includes(C.pub)&&mcpFeedback?' '+t(mcpFeedback):''}</p>`:'')+(r.length?`<div class="rows">${r.map(c=>{const s=subsOf(c.id),p=s.filter(x=>!x.st).length;return`<div><span class="kind">${t(c.type)}</span><div><h2>${esc(L(c.role))}</h2><p class="hint">${esc(placeOf(c))}</p><p>${esc(L(c.title))}</p><p class="${p?'wait':'hint'}">${c.off?t('off'):p?`${p} ${t('pend')}`:s.length?t('allr'):t('none')}</p></div><div class="row">${s.length?btn('subs','seeSubs','go',c.id):''}${btn('see','seeCh','line',c.id)}</div></div>`}).join('')}</div>`:`<p>${t('hnonep')}</p>`)+assistantLink('co')},
see(){const c=by(C.rid),s=subsOf(c.id);return top(esc(L(c.role)),'',s.length?btn('subs','seeSubs','go',c.id):'')+`<div class="two"><div>${bib(c)}${zips(c)}${mcpListing(c)}<div class="mat">${c.off?`<p>${t('offp')}</p>`:''}${btn('off',c.off?'puton':'takeoff','line')}</div></div><div class="form">${look(c,'look')}<div><h2>${t('requiredClip')}</h2><p>${t(settings(c).policy)} · ${t(settings(c).answers)} · ${t(settings(c).format)}</p><ul class="qs">${c.qs.map(q=>`<li>${esc(L(q))}</li>`).join('')}</ul></div>${mats(c)}${check(c)}${modelView(c)}${guide(c)}</div></div>`},
new(){if(C.busy)return top(t('newh'))+`<div class="bib" style="max-width:640px"><h2 role="status">${t(C.fix?'fixing':'reading')}</h2><p>${t('readp')}</p>${C.progress?agentProgress(C.progress):''}<div class="clock" data-el aria-hidden="true"></div><p style="margin-top:0" aria-hidden="true">${t('sec')}</p><div style="margin-top:18px">${btn('stop','stop','white')}</div></div>`;
if(C.res)return vRes();
return top(t('newh'),t('newp'))+(['mcpLoading','mcpInvalid'].includes(C.msg)?mcpNotice(C.msg):'')+`<div class="two"><div class="form"><div class="row">${btn('blank','manualStart','go')}<label class="file">${t('externalDraft')}<input type="file" id="draftfile" accept=".json"></label></div>${importer()}<div><label for="jd">${t('jd')}</label><textarea id="jd" class="big" placeholder="${t('jdph')}">${esc(L(C.jd))}</textarea></div><div class="row"><label class="file">${t('upjd')}<input type="file" id="jdfile" accept=".pdf,.docx,.txt,.md"></label></div><div><span class="lab">${t('exj')}</span><div class="chips">${JD.map((j,i)=>!j.c.src?'':`<button id="exj${i}" data-a="exj" data-v="${i}" ${press(C.ex==i)}>${companyMark(j.c)}${esc(j.c.co)}, ${esc(L(j.c.role))}</button>`).join('')}</div></div>
<div class="pair"><label>${t('hours')}<select id="challenge-hours" data-s="hours">${durationOptions(C.hours)}</select></label><div><span class="lab">${t('days')}</span>${opts([3,7,14],C.days,'days',n=>`${n} ${t('d')}`)}</div></div>${msg(C)}${C.source?'':`<div class="row">${btn('gen','gen','go','',C.loading)}${C.ex!=null?btn('ready','ready','line'):''}</div>`}</div>
${C.source?`<aside class="snapshot">${jobDetails(C.source)}<div class="form">${C.ex!=null?btn('ready','ready','go'):''}${btn('manual','manual','line')}${btn('gen','gen','line')}</div></aside>`:`<div class="field"><h2>${t('what')}</h2>${['data','design','eng','sales','growth'].map(k=>`<p style="margin-top:12px"><b>${t(k)}.</b> ${t('w_'+k)}.</p>`).join('')}</div>`}</div>`},
subs:desk,
ppl(){const l=mineOf(C.ws).flatMap(c=>subsOf(c.id).filter(s=>s.st==1).map(s=>[s,c]));return top(t('pplh'),l.length?t('pplp'):t('pple'))+(l.length?`<ul class="queue">${l.map(([s,c])=>`<li>${portrait(s)}<div><b>${esc(displayName(s))}</b><p>${esc(L(c.role))}. ${esc(L(s.head))}</p></div><span class="${s.acc||sampleOf(s)?'done':'wait'}">${t(news('co',s)?'newMail':s.direct?'directChat':s.acc?'p1':'p0')}</span>${btn('open','talk','line',s.id)}</li>`).join('')}</ul>`:'')}};
const publishLabel=c=>proofFor('co',c.co.trim())==='approved'?'pub':'verifyBeforePublish';
const vRes=()=>{const c=C.res;return top(t('rev'),C.msg?t(C.msg):c.manual?t('manualTip'):'',btn('pub',publishLabel(c),'go'))+`${agentProof(agentRuns.get(c))}<div class="two"><div>${bib(c,'poster')}<div class="row" style="margin-top:16px">${btn('redo','redo','line')}</div><div class="form" style="margin-top:22px">${area('note','adj',C.note,2).replace('<textarea',`<textarea placeholder="${t('adjph')}"`)}${msg(C)}<div>${btn('adj','adjb')}</div></div>${zips(c)}</div>
<div class="form"><div><label for="e-co">${t('company')}</label><input type="text" id="e-co" data-e="co" value="${esc(c.co)}"></div>${sourceFields(c)}<div><label for="e-title">${t('title')}</label><input type="text" id="e-title" data-e="title" value="${esc(L(c.title))}"></div><div><label for="e-task">${t('task')}</label><textarea id="e-task" data-e="task" rows="5">${esc(L(c.task))}</textarea></div>${editor(c)}${modelEditor(c)}${materialPicker(c)}${mats(c)}${check(c)}${c.manual?'':guide(c)}${mcpCreateOption(c)}<div>${btn('pubBottom',publishLabel(c),'go')}</div></div></div>`};
const coHtml=()=>{if(C.join)return registration('co');const s=mineOf(C.ws).flatMap(c=>subsOf(c.id)),real=mineOf(C.ws).some(c=>c.src);const main=VC[C.v]();return shell([['home','candidates',s.filter(x=>!x.st).length],['roles','rolesS'],['new','newS'],['ppl','ppl',s.filter(x=>news('co',x)).length]],C.v=='see'?'roles':C.v=='subs'?'home':C.v,0,`<strong>${esc(C.ws)}</strong>${statusControl('co',C.ws)}${real?`<p class="hint">${t('demo')}</p>`:''}`,main)};
async function doGuide(c){C.gw=1;draw();const g=cleanGuide(await ask('guide',{challenge:JSON.stringify(compact(c,lang)),facts:factsText(c,lang).join('\n')||'None.'},c.hours));if(g){c.guide=g;if(c.pid&&by(c.pid))put('roles',c.pid,{guide:g})}if(C.res==c||!C.res)C.gw=0;draw()}
// The Agent SDK generator comes first. Without an agent server, the single-call Claude API path below still works.
const agentAbsent=['offline','http','method','disabled','no_credentials'];
async function agentGenerate(kind,input,from,dead){
  const c=C.ctl=new AbortController(),base=C.res||from,jd=L(C.jd).trim();
  C.progress=newProgress();C.agentMsg='';draw();
  const request={company:L(from?.co||C.ws).slice(0,80),role:L(from?.role).slice(0,160),language:lang,timeLimitHours:C.hours,
    jobDescription:(jd.length>=40?jd:[base?.role,base?.title,base?.task].map(L).join('. ')).slice(0,9000)};
  if(kind!=='challenge')request.revision={challenge:JSON.parse(input.challenge),note:input.note||input.problem};
  try{
    const {challenge,run}=await agentDraft(request,C.progress,{signal:c.signal,onChange:()=>{if(!dead())refreshProgress('co',C.progress)}});
    const {employer,...draft}=challenge;
    return {...draft,co:from?.co||employer||C.ws,run};
  }catch(error){
    const absent=agentAbsent.includes(error?.code);
    C.agentMsg=absent?'':agentReason(error?.code);
    return {absent};
  }finally{C.progress=null}
}
async function gen(kind,input,keep){Object.assign(C,{busy:1,fix:0,t0:Date.now(),msg:'',agentMsg:''});draw();up('co');const from=keep||C.source||(C.ex!=null?JD[C.ex].c:null),run=C.run=(C.run||0)+1,dead=()=>!C.busy||C.run!=run,a=(k,i)=>ask(k,i,C.hours,c=>C.ctl=c);
const create=async(k,i)=>{
  const made=hasAgent()?await agentGenerate(k,i,from,dead):{absent:true};
  if(dead()||!made.absent)return made.title?made:null;
  draw();return cleanChallenge(await a(k,i));
};
let v=await create(kind,input);if(dead())return;
if(v?.code){v.check=await checkCode(v.code);if(dead())return;if(v.check.ran&&!v.check.ok){C.fix=1;draw();const z=await create('fix',{challenge:JSON.stringify(compact(v,lang)),problem:v.check.problem});if(dead())return;if(z?.code){z.check=await checkCode(z.code);if(dead())return;if(z.check.ok)v=z}}}
const proof=v?.run;if(v)delete v.run;
C.busy=0;if(v){C.res={...v,...(from?.src?{src:from.src,co:from.co,role:from.role,place:from.place,site:from.site,about:from.about,summary:from.summary||summaryOf(C.jd)}:{co:v.co||from?.co||C.ws}),hours:C.hours,days:C.days};if(!C.res.qs.length)C.res.qs=[''];if(proof)agentRuns.set(C.res,proof);else if(hasAgent())C.msg='agentApi'}else{C.res=keep||null;C.msg=C.agentMsg||why}
draw();up('co');if(v&&!v.guide)doGuide(C.res)}
const goC=o=>{Object.assign(C,{tab:'interview',cur:0,msg:'',mode:'',cotxt:''},o);draw();up('co')},curS=()=>all('subs')[C.sid];
const AC={
dropMaterial(i){const c=C.res;if(c?.manual&&!C.publishing&&!materialReads.has(c)&&c.mats[i]){c.mats.splice(+i,1);materialErrors.delete(c);draw()}},
linkAssistant(){return linkAssistant('co')},blank(){newDraft()},pubBottom(){AC.pub()},
contact(){Object.assign(C,{mode:'message',cotxt:''});draw();$('#cotxt',P.co).focus()},
fetchJob(){return importJob(C.url)},tryCareers(){return importJob(careersURL)},chooseJob(i){return importJob(C.jobs[i].src,true)},
jobBack(){clearSource();C.jd='';C.url=C.listURL;draw();filterJobs()},manual:manualJob,
view(v){goC({v,pub:null})},gonew(){goC({v:'new'})},see(v){goC({v:'see',rid:v})},subs(v){goC({v:'subs',reviewFilter:'',query:'',rid:v,sid:null,cur:0})},open(v){const s=all('subs')[v];goC({v:'subs',reviewFilter:'',query:'',rid:s.role,sid:v,cur:0});if(s.st)$('#dec',P.co)?.scrollIntoView({block:'center'})},
async mcpList(id){
 const c=by(id);
 if(!c||C.v!=='see'||C.rid!==id||c.co!==C.ws)return;
 const include=!listedRoles().ids.includes(id);
 if(include&&(c.off||!await allowAction('co',c.co)||by(id)!==c||C.rid!==id||C.v!=='see'))return;
 return setMcpListing(id,include);
},
async off(){
 const role=by(C.rid);
 if(role.off&&(!await allowAction('co',role.co)||by(C.rid)!==role))return;
 put('roles',role.id,{off:role.off?0:1});
 if(listedRoles().ids.includes(role.id))await syncListings()
},
exj(v){clearSource();C.jobs=null;C.url=JD[v].c.src;C.ex=+v;C.jd=JD[v].jd;C.msg='';draw()},days(v){C.days=+v;draw()},
gen(){const x=L(C.jd).trim();if(x.length<40){C.msg='short';draw();$('#jd',P.co).focus();return}C.note='';gen('challenge',{jd:x})},
async ready(){const j=JD[C.ex],c={...j.c,role:j.c.role.en||j.c.role,...(C.source?{src:C.source.src,role:C.source.role,place:C.source.place}:{}),mats:j.c.mats.map(m=>({...m})),qs:[...j.c.qs],hours:C.hours,days:C.days,key:j.c.src?j.k:'',model:undefined};C.preparedModel=j.c.model?{for:c,value:j.c.model}:null;goC({res:c,ck:c.code?1:0,gw:0});if(c.code){c.check=await checkCode(c.code);C.ck=0;draw()}},
adj(){const n=C.note.trim();if(!n){$('#note',P.co).focus();return}gen('change',{challenge:JSON.stringify(compact(C.res,lang)),note:n},C.res)},
gretry(){doGuide(C.res)},
useReference(){
 if(C.preparedModel?.for!==C.res||C.res.model)return;
 const {answer,keys}=C.preparedModel.value;
 C.res.model={answer,keys:[...keys],ok:0,edited:1};
 draw();$('#e-manswer',P.co)?.focus();
},mok(){if(!modelOf(C.res))return;C.res.model={...C.res.model,ok:1,edited:0};if(C.msg==='approveModel')C.msg='';draw()},mdraft(){C.msg='';doModel(C.res)},zipc(){const c=shown('co');save(zipName(c,''),candidateZip(c,lang))},zipe(){const c=shown('co');save(zipName(c,lang=='es'?'-solo-empresa':'-company-only'),companyZip(c,lang))},
stop(){C.ctl?.abort();C.busy=0;draw()},redo(){goC({res:null,gw:0,mw:0})},
async pub(){const c=C.res,company=c.co.trim();
// Plain manual drafts may omit a model. Once drafted or edited, it needs explicit approval.
const needsApproval=()=>{
  if(C.mw!==c&&(!c.model||(modelOf(c)&&c.model.ok)))return false;
  C.msg='approveModel';draw();
  $('#modeled',P.co)?.scrollIntoView({block:'center'});
  $(modelOf(c)?'#mok':'#e-manswer',P.co)?.focus();
  return true;
};
const invalid=()=>![c.co,c.role,c.title,c.task].every(v=>L(v).trim())||c.site&&!safeSite(c.site)||company.length>80;
if(invalid()){C.msg='invalidDraft';draw();up('co');return}
if(needsApproval())return;
if(C.publishing||materialReads.has(c))return;
C.publishing=true;
try{if(!await allowAction('co',company)||C.res!==c||c.co.trim()!==company||C.v!=='new'||C.join)return}finally{C.publishing=false}
if(invalid()){C.msg='invalidDraft';draw();up('co');return}
if(needsApproval())return;
const {key,...r}=c,id=key&&!by(key)?key:'n'+Date.now();
Object.assign(r,settings(c));
if(r.resource?.trim())r.mats=[...r.mats,{kind:'doc',name:'brief.txt',text:r.resource}];
if(r.manual)r.tags=[...new Set([...r.tags,...Object.keys(WORDS).filter(k=>WORDS[k].test([L(r.role),L(r.task),L(r.deliver)].join(' ')))])];
clearSource();C.jobs=null;C.url='';r.qs=r.qs.filter(q=>L(q).trim());r.co=r.co.trim()||C.ws;c.pid=id;Object.assign(C,{res:null,gw:0,jd:'',ex:null,note:'',ws:r.co});put('roles',id,{...r,id,off:0,at:Date.now()});goC({v:'roles',pub:id});if(mcpOptIn.has(c))await setMcpListing(id,true)},
clearReview(){goC({reviewFilter:'',query:''})},sel(v){goC({sid:v,cur:0})},
cur(v){
  C.cur=+v;draw();
  const audio=$('#co audio');
  if(audio){audio.currentTime=0;audio.play().catch(()=>audio.onerror())}
  $('#co .evidence')?.scrollIntoView({block:'nearest'});
},play:toggleAnswer,analyze:analyzeFit,section(v){C.tab=v;draw()},
meet(){Object.assign(C,{mode:'meet',cotxt:rehearsing?t('pitchInvite'):t('msgdef')});draw();$('#cotxt',P.co).focus()},no(){Object.assign(C,{mode:'no',cotxt:''});draw();$('#cotxt',P.co).focus()},cancel(){C.mode='';C.cotxt='';draw()},
reply(){const s=curS(),x=C.cotxt.trim(),direct=C.mode==='message',no=C.mode=='no';if(!x){$('#cotxt',P.co).focus();return}Object.assign(C,{mode:'',cotxt:'',reviewFilter:''});put('subs',s.id,no?{st:2,direct:false,why:x}:{st:1,direct,msgs:[...s.msgs,{by:'co',t:x}]})},
say(){const s=curS(),x=C.cotxt.trim();if(!x)return;C.cotxt='';put('subs',s.id,{msgs:[...s.msgs,{by:'co',t:x}]})}};
