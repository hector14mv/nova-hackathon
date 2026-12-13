const optionsHTML=(keys,selected,label=t)=>keys.map(k=>`<option value="${esc(k)}" ${selected===k?'selected':''}>${esc(label(k))}</option>`).join('');
function durationOptions(current){
  const values=[...new Set([1,2,3,4,6,8,12,24,48,72,96,120,144,168,336,current])].sort((a,b)=>a-b);
  return optionsHTML(values,current,n=>durationLabel(n,lang));
}
const dueAt=app=>new Date(app.end).toLocaleString(lang==='es'?'es-ES':'en-GB',{dateStyle:'medium',timeStyle:'short'});
const challengeClock=app=>`<p style="margin-top:0;font-weight:600">${t('tl')}</p><div class="clock" data-left></div>
  <p>${t('submitBy')} ${esc(dueAt(app))}</p>`;
function editor(c){
  const config=settings(c);
  const select=(key,label,keys)=>`<label>${t(label)}<select id="e-${key}" data-e="${key}">${optionsHTML(keys,config[key])}</select></label>`;
  const lines=(key,label,value)=>`<label>${t(label)}<textarea id="e-${key}" data-e="${key}" rows="3" maxlength="3000">${esc(value)}</textarea></label>`;
  return `<div class="settings">
    ${select('type','jobType',TYPES)}${select('sector','industry',industries)}
    ${select('kind','kindLabel',kinds)}<label>${t('hours')}<select id="e-hours" data-e="hours">${durationOptions(challengeHours(c))}</select></label>
    ${select('format','formatLabel',formats)}${select('policy','videoPolicy',policies)}
    </div><div id="reviewChecklist">${checklist(c)}</div>${lines('deliver','deliver',L(c.deliver))}${lines('resource','draftContent',c.resource||'')}
    ${lines('look','reviewKeys',c.look.map(L).join('\n'))}
    <strong>${t('requiredClip')}</strong>${lines('q','questionList',c.qs.map(L).join('\n'))}
    ${select('answers','extraPolicy',['flexReply','videoReply'])}`;
}
// The model answer: Claude drafts it, the company edits and approves it. Candidates never see it.
const modelStatus=c=>{const m=c.model;return C.mw===c?t('mDrafting'):!modelOf(c)?t('mNone'):m.ok?t('mApproved'):m.edited?t('mEdited'):t(m.draft==='ai'?'mByClaude':m.draft==='local'?'mByLocal':'mPrepared')};
function modelEditor(c){
  const m=c.model||{},busy=C.mw===c;
  return `<details class="reviewReference" ${busy||m.edited||m.draft||C.msg==='approveModel'?'open':''}><summary>${t('privateExample')}</summary><div class="modeled ${m.ok?'ok':''}" id="modeled"><h2>${t('modelEd')}</h2><p class="hint">🔒 ${t('modelEdP')}</p>
    ${!c.model&&C.preparedModel?.for===c?btn('useReference','useReference','line'):''}
    <p class="note mstat" id="mstat" role="status">${modelStatus(c)}</p>
    <label>${t('mAnswer')}<textarea id="e-manswer" data-e="manswer" rows="10" maxlength="3000" ${busy?'disabled':''}>${esc(L(m.answer))}</textarea></label>
    <label>${t('mKeys')}<textarea id="e-mkeys" data-e="mkeys" rows="5" maxlength="1800" ${busy?'disabled':''}>${esc((m.keys||[]).map(L).join('\n'))}</textarea></label><p class="hint">${t('mKeysHint')}</p>
    <div class="row">${btn('mok','mok','go','',busy||m.ok||!modelOf(c))}${btn('mdraft',modelOf(c)?'mredraft':'mdraft','line','',busy)}</div></div></details>`;
}
async function doModel(c){
  C.mw=c;draw();
  const v=cleanModel(await ask('model',{challenge:JSON.stringify(compact(c,lang)),facts:factsText(c,lang).join('\n')||'None.'},c.hours));
  if(C.mw!==c)return;
  C.mw=0;
  if(C.res!==c)return;
  c.model=v||(modelOf(c)?c.model:draftModel(c));
  if(!v)C.msg='modelLocal';
  draw();
}
function newDraft(data={}){
  const field=k=>typeof data[k]==='string'?data[k].slice(0,2000):'';
  const lines=k=>arr(data[k]).filter(x=>typeof x==='string').slice(0,10).map(x=>x.slice(0,400));
  if(data.src&&!safeSite(data.src))throw Error('Invalid source');
  const tags=Object.keys(WORDS).filter(k=>WORDS[k].test([field('role'),field('task'),field('deliver')].join(' ')));
  const c={co:field('co')||C.ws,role:field('role'),title:field('title'),task:field('task'),place:field('place'),
    deliver:field('deliver'),resource:field('resource'),src:field('src'),site:field('site'),about:field('about'),
    type:choice(data.type,TYPES,'eng'),tags,look:lines('look'),qs:lines('qs'),hours:challengeHours({hours:data.timeLimitHours??data.hours??C.hours}),days:C.days,mats:draftMaterials(data.materials),manual:true};
  if(field('modelAnswer').trim()||lines('keyPoints').length){
    c.model={answer:field('modelAnswer'),keys:lines('keyPoints').slice(0,6),ok:0,edited:1};
  }
  C.hours=c.hours;
  clearSource();C.jobs=null;C.url='';C.ex=null;C.jd='';
  goC({v:'new',res:{...c,...settings({...c,...data,type:c.type})},gw:0,ck:0});
}
function acceptDraft(data){
  if(!data||!['co','role','title','task'].every(k=>typeof data[k]==='string'&&data[k].trim()))throw Error('Missing fields');
  newDraft(data);
}
function jobMarker(c,detail=false){
  const saved=arr(me.savedRoles).includes(c.id),label=t(saved?'unsaveJob':'saveJob');
  return `<button type="button" class="jobMarker" id="${detail?'detail':'list'}-save-${esc(c.id)}" data-a="toggleRole" data-v="${esc(c.id)}"
    ${press(saved)} title="${label}" aria-label="${label} · ${esc(c.co)} · ${esc(L(c.role))}">${icon('bookmark')}${detail?`<span>${t(saved?'savedJob':'saveJob')}</span>`:''}</button>`;
}
function discover(){
  if(U.mcpError)return top(t('explore'))+mcpNotice(U.mcpError)+
    (U.mcpError==='mcpLoading'?'':btn('discardMcp','seeChallenges','line'));
  const open=ranked(),filter=U.filter||{},rec=U.rec===1,saved=U.rec===2;
  const bookmarks=arr(me.savedRoles),savedCount=open.filter(x=>bookmarks.includes(x.c.id)).length;
  const cities=c=>String(placeOf(c)).split(/\s*[/,·]\s*/).map(s=>s.trim()).filter(Boolean);
  const offices=[...new Set(open.flatMap(x=>cities(x.c)))].sort();
  const city=offices.includes(me.city)?me.city:'';
  const matches=open.filter(({c,s})=>saved?bookmarks.includes(c.id):(!rec||s>0)&&
    (!U.jobQuery||[c.co,L(c.role),placeOf(c)].join(' ').toLowerCase().includes(U.jobQuery.trim().toLowerCase()))&&
    ['sector','kind','type'].every(k=>!filter[k]||filter[k]===settings(c)[k])&&
    (!filter.office||cities(c).includes(filter.office))&&(!filter.near||cities(c).includes(city)));
  if(saved)matches.sort((a,b)=>bookmarks.indexOf(a.c.id)-bookmarks.indexOf(b.c.id));
  else if(!rec)matches.sort((a,b)=>(b.c.at||0)-(a.c.at||0));
  const select=(key,label,keys,translate=t)=>`<label>${t(label)}<select id="filter-${key}" data-filter="${key}"><option value="">${t('allOptions')}</option>${optionsHTML(keys,filter[key],translate)}</select></label>`;
  const total=Object.values(filter).filter(Boolean).length;
  const controls=`<div class="discover">
    <div class="tabswitch">${['allShort','suggested','savedJobs'].map((k,i)=>`<button id="scope-${i}" data-a="scope" data-v="${i}" ${press((U.rec||0)===i)}>${t(k)}${i===2&&savedCount?`<span>${savedCount}</span>`:''}</button>`).join('')}</div>
    ${saved?`<p class="hint">${t('savedLocal')}</p>`:`<input type="text" id="role-query" value="${esc(U.jobQuery||'')}" placeholder="${t('jobQuery')}" aria-label="${t('jobQuery')}"><details class="filterpanel" ${U.filtersOpen!==false?'open':''}><summary id="filter-toggle">${icon('filters')}${t('filters')} ${total?'('+total+')':''}</summary>
    <div class="settings">${select('sector','industry',industries)}${select('office','office',offices,x=>x)}
    ${select('type','jobType',TYPES)}${select('kind','kindLabel',kinds)}
    ${offices.length?`<label>${t('myCity')}<select id="filter-city" data-filter="city"><option value="">${t('chooseCity')}</option>${optionsHTML(offices,city,x=>x)}</select></label>
    <label class="near"><input id="near" type="checkbox" data-filter="near" ${city?'':'disabled'} ${filter.near?'checked':''}>${t('nearby')}</label>`:''}
    ${btn('resetfilters','clearFilters','line')}</div></details>`}
    ${saved?'':`<p class="grp" role="status">${matches.length} · ${t(rec?'suggested':'allJobs')}</p>`}</div>`;
  const item=matches.find(x=>x.c.id===U.fid)||matches[0],c=item?.c;
  U.fid=c?.id;
  const rows=matches.map(x=>`<div class="jobRow">${listing(x.c,x.c===c,null,x)}${jobMarker(x.c)}</div>`).join('');
  const empty=saved?`<div class="emptySaved">${icon('bookmark')}<p>${t('emptySaved')}</p>${btn('scope','seeChallenges','line','0')}</div>`:`<p>${t(rec&&!total&&!U.jobQuery?.trim()?'nofits':'noResults')}</p>`;
  return `<header class="exploreHeader">
      ${top(t('explore'),'',`<button class="line" data-view="prof">${t('cvRank')}</button>`)}
      ${U.saveError?`<p class="note" role="alert">${t('saveError')}</p>`:''}
      ${controls}
    </header>
    <div class="feed explorer ${c&&U.detail?'detail':''}"><div class="list jobResults">${rows||empty}</div>
    ${c?previewChallenge(c,item):''}</div>`;
}
function challengeTiming(c,app){
  const hours=challengeHours(c);
  const deadline=app?dueAt(app):t('fromStart').replace('{time}',durationLabel(hours,lang));
  return `<dl class="challengeTiming"><dt>${t(app?'submitBy':'submitWindow')}</dt><dd>${esc(deadline)}</dd></dl>
    ${app?'':`<div class="briefLock">${icon('lock')}${t('unlock')}</div>`}`;
}
function previewChallenge(c,item){
  const done=all('subs')[sidOf(c.id)],cfg=settings(c),ready=me.registered&&proofFor('me',me.id)==='approved';
  const app=apps[c.id];
  return `<div id="det">${backToList('feed')}${mcpReview(c)}${jobDetails(c,item,true)}
    ${done?'':`<div class="bib">${challengeTiming(c,app)}</div>`}
    <div class="sheet form entry">
    ${done?btn('openm','seemine','go',done.id):`
      <strong>${t(cfg.format)} · ${t('requiredClip')}</strong>
      <p class="hint">${t(cfg.policy)}${cfg.policy!=='uploadOnly'&&canShareScreen()?' · '+t('videoNext'):''}</p>
      ${!ready&&!app?`<p class="hint">${t('gateLead')}</p>`:''}
      ${btn('start',!ready?'verifyBeforeStart':stagedInput(c.id).length?'mcpBegin':app?'cont':'pitchStart','go',c.id)}`}
    ${c.src?`<small>${t('demop')}</small>`:''}</div></div>`;
}
