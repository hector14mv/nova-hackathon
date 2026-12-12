const joinButton=(key,label,style='line',disabled=false)=>`<button type="button" class="${style}" data-join="${key}" ${disabled?'disabled':''}>${t(label)}</button>`;
const joinField=(f,key,label,placeholder='',limit=100,kind='text')=>`<label for="join-${key}">${t(label)}
  <input type="${kind}" id="join-${key}" data-join-field="${key}" maxlength="${limit}" value="${esc(f[key]||'')}" placeholder="${esc(placeholder)}"></label>`;
const joinOwner=side=>side==='co'?C:U;
function beginRegistration(side,id,fromHome=false,state='',edit=false){
  const owner=joinOwner(side),business=side==='co',exists=registered(side,id);
  const step=edit?'interests':exists?'verify':business?'business':'cv';
  const submitted=me.registered?me.card:null;
  owner.join={step,id,fromHome,edit,company:business?id:'',locked:business&&!fromHome,
    cv:me.registered?me.cvText:'',name:submitted?.name||'',headline:submitted?.headline||'',
    github:submitted?.github||'',x:submitted?.x||'',linkedin:submitted?.linkedin||'',areas:[...(submitted?.areas||[])],
    hobbies:[...(submitted?.hobbies||[])],share:me.sharedUntil>Date.now(),mapVisible:!!me.mapVisible,
    state:state||proofFor(side,id),returnLabel:fromHome?'goDashboard':business&&C.res?'switchEdit':!business&&U.v==='feed'?'openRole':'gateBack'};
  draw();up(side);
  if(step==='verify'&&!state)refreshProof(side,owner.join,'check');
}
async function refreshProof(side,f,action){
  if(f.busy)return;
  f.busy=true;draw();
  const result=await verification(side,f.id,action);
  if(joinOwner(side).join!==f)return;
  f.busy=false;f.state=result.state;
  if(result.url)f.url=result.url;
  if(f.state!=='pending')f.url='';
  draw();up(side);
}
function cvStep(f){
  return `<div class="form"><p>${t('cvLead')}</p>
    <label class="file cvDrop">${icon('new')}<strong>${f.busy?t('studyCV'):esc(f.filename)||t('chooseCV')}</strong>
      <small>PDF · DOCX · TXT · MD · 8 MB</small>
      <input type="file" id="join-cvfile" accept=".pdf,.docx,.txt,.md" ${f.busy?'disabled':''}></label>
    <label for="join-cv">${t('pasteCV')}<textarea id="join-cv" rows="4" maxlength="9000" data-join-field="cv" ${f.busy?'disabled':''}>${esc(f.cv)}</textarea></label>
    <p class="hint">${t('privateCV')}</p><label class="consent"><input type="checkbox" data-join-field="remember" ${f.remember?'checked':''}>${t('rememberResume')}</label>${msg(f)}
    ${joinButton('continue','goNext','go',f.busy)}${joinButton('sampleCV','cvDemo','line',f.busy)}</div>`;
}
function interestsStep(f){
  const chips=(source,key,label)=>`<div><span class="lab">${t(label)}</span><div class="chips">${source.map(k=>`<button data-join="toggle" data-group="${key}" data-key="${k}" ${press(f[key].includes(k))}>${t(k)}</button>`).join('')}</div></div>`;
  return `<div class="form"><p>${t('profileLead')}</p>
    ${joinField(f,'name','screenName','',64)}${joinField(f,'headline','headline',t('headHint'))}
    ${chips(TYPES,'areas','workTopics')}${chips(hobbies,'hobbies','funTopics')}
    <div><h3>${t('socialLinks')}</h3><p class="hint">${t('socialHint')}</p></div>
    <div class="settings networks">${joinField(f,'x','socialX','@…',160)}${joinField(f,'linkedin','socialLI','linkedin.com/in/…',200)}${joinField(f,'github','socialGH','github.com/…',160)}</div>
    <label class="consent"><input type="checkbox" data-join-field="share" ${f.share?'checked':''}>${t('shareCard')}</label>
    ${f.share?`<label class="consent"><input type="checkbox" data-join-field="mapVisible" ${f.mapVisible?'checked':''}>${t('mapConsent')}</label>`:''}
    <p class="hint">${t('neverShow')} ${t('peopleConsent')}</p>${msg(f)}
    ${joinButton('save',f.edit?'saveProfile':'finishProfile','go',f.busy)}
    ${joinButton(f.edit?'close':'back','gateBack','line',f.busy)}</div>`;
}
function companyStep(f){
  return `<div class="form"><p>${t('companyLead')}</p>
    ${f.locked?`<h2>${esc(f.company)}</h2>`:joinField(f,'company','legalCompany','',80)}
    ${joinField(f,'contact','contactName')}${joinField(f,'email','contactMail','',140,'email')}
    ${msg(f)}${joinButton('saveBusiness','companyDone','go')}
    ${proofMode==='demo'?joinButton('sampleBusiness','companySample'):''}</div>`;
}
function registration(side){
  const f=joinOwner(side).join,company=side==='co';
  const steps=company?['business','verify']:['cv','interests','verify'],index=steps.indexOf(f.step);
  const title={cv:'startCV',interests:'whoAreYou',business:'createCompany',verify:company?'verifyCo':'verifyMe'}[f.step];
  const body={cv:cvStep,interests:interestsStep,business:companyStep,verify:verificationStep}[f.step](f,side);
  return shell([],null,0,'',`<section class="signup">
    <div class="pass"><div class="passArt">${clouds}${company?office:player}</div>
    <div><div class="passSteps" aria-label="${index+1} ${t('of')} ${steps.length}">${steps.map((k,i)=>`<span class="${i<=index?'active':''}"></span>`).join('')}</div>
    <h1>${t(title)}</h1></div></div>
    <div class="sheet">${body}${f.step==='cv'||f.step==='business'?joinButton('close',f.fromHome?'later':'gateBack','joblink'):''}</div>
    </section>`);
}
async function readRegistrationCV(file){
  const f=U.join;if(!f||f.busy)return;
  f.busy=true;f.msg='';draw();
  try{f.cv=await readFile(file);f.filename=file.name}catch{f.msg='nofile'}
  finally{f.busy=false;draw()}
}
async function joinAction(side,d){
  const owner=joinOwner(side),f=owner.join;
  if(d.join==='open'){beginRegistration(side,side==='co'?C.ws:me.id);return}
  if(!f||f.busy)return;
  f.msg='';
  switch(d.join){
    case 'close':
      if(side==='me'&&f.fromHome&&me.registered)Object.assign(U,{rec:1,fid:null,detail:false,v:'feed'});
      owner.join=null;break;
    case 'sampleCV':
      f.cv=t('exampleResume');f.nameEdited=false;f.example=true;f.filename='';break;
    case 'continue':
      if(f.cv.trim().length<20){f.msg='cvMin';break}
      if(!f.nameEdited)f.name=cvDisplayName(f.cv);
      f.step='interests';
      if(!f.areas.length)f.areas=Object.keys(AREA).filter(k=>AREA[k].some(tag=>WORDS[tag]?.test(f.cv)));
      if(/product manager|producto|product owner/i.test(f.cv)&&!f.areas.includes('product'))f.areas.push('product');
      break;
    case 'back':f.step='cv';break;
    case 'toggle':{
      const set=new Set(f[d.group]);set.has(d.key)?set.delete(d.key):set.add(d.key);
      f[d.group]=[...set];draw();return
    }
    case 'save':{
      const card=publicCard(f);
      if(!card.name||!card.areas.length||!card.hobbies.length){f.msg='profileMissing';break}
      if(card.x===null||card.linkedin===null||card.github===null){f.msg='invalidSocial';break}
      if(f.share||me.sharedUntil||me.networkPending){
        f.busy=true;draw();
        const ok=await syncCards(f.share?'publish':'remove',f.share?{...card,mapVisible:f.mapVisible}:undefined);
        if(!ok&&f.share)await syncCards('list');
        f.busy=false;if(!ok){f.msg=me.networkPending?'peerReconcile':'networkFail';break}
      }
      if(!f.edit){
        const selectedRole=U.fid;
        me.remember=!!f.remember;localProfile(f.cv);U.msg='';
        // When joining from a challenge, resume that challenge after verification.
        if(!f.fromHome)U.fid=selectedRole;
        me.showCases=!!f.example;
        if(!f.example&&apps.fellow?.example){
          delete apps.fellow;delete SEED.subs[sidOf('fellow')];
        }
      }
      Object.assign(me,{registered:true,mapVisible:!!(f.share&&f.mapVisible),name:card.name,areas:[...card.areas],card});
      keepMe();
      if(f.edit){owner.join=null;break}
      if(!f.fromHome&&U.rec===1&&U.fid&&!ranked().some(x=>x.c.id===U.fid&&x.s>0)){
        Object.assign(U,{rec:0,jobQuery:'',filter:{}});
      }
      f.cv=f.contact=f.email='';f.step='verify';return refreshProof(side,f,'check')
    }
    case 'sampleBusiness':f.email='team@example.org';f.contact='Alex Vega';break;
    case 'saveBusiness':{
      const company=f.company.trim();
      if(!company||!f.contact?.trim()||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email||'')){f.msg='contactBad';break}
      f.id=f.company=company;
      if(f.fromHome&&C.ws!==company)Object.assign(C,{ws:company,rid:null,sid:null,res:null,v:'home'});
      if(!registered('co',company))companyRecords.push({company});
      saveL('tryout-employers',companyRecords);
      f.cv=f.contact=f.email='';f.step='verify';return refreshProof(side,f,'check')
    }
    case 'simulate':case 'start':case 'check':return refreshProof(side,f,d.join);
  }
  draw();
  if(f.msg)$('[role=alert]',P[side])?.scrollIntoView({block:'center'});else up(side);
}
