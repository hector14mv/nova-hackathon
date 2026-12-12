// Challenge settings and discovery share the same vocabulary.
const industries=['healthTech','hrTech','techFirm','consumer','financeSector','other'];
const kinds=['software','pitchSales','campaign','research','uxCase'];
const formats=['allFormats','webLink','pdfFile','zipFile'];
const policies=['bothVideo','cameraOnly','uploadOnly'];
const windows={weekWindow:168,dayWindow:24,shortWindow:2};
const choice=(value,options,fallback=options[0])=>options.includes(value)?value:fallback;
function settings(c){
  const kind=choice(c.kind,kinds,({eng:'software',sales:'pitchSales',growth:'campaign',design:'uxCase'})[c.type]||'research');
  const sector=choice(c.sector,industries,c.co==='Prosper AI'?'healthTech':c.co==='Shakers'?'hrTech':'techFirm');
  return {kind,sector,type:c.type,format:choice(c.format,formats),policy:choice(c.policy,policies),
    deadline:choice(c.deadline,Object.keys(windows)),answers:c.answers==='videoReply'?'videoReply':'flexReply'};
}
const optionsHTML=(keys,selected,label=t)=>keys.map(k=>`<option value="${esc(k)}" ${selected===k?'selected':''}>${esc(label(k))}</option>`).join('');
function editor(c){
  const config=settings(c);
  const select=(key,label,keys)=>`<label>${t(label)}<select id="e-${key}" data-e="${key}">${optionsHTML(keys,config[key])}</select></label>`;
  const lines=(key,label,value)=>`<label>${t(label)}<textarea id="e-${key}" data-e="${key}" rows="3" maxlength="3000">${esc(value)}</textarea></label>`;
  return `<div class="settings">
    ${select('type','jobType',TYPES)}${select('sector','industry',industries)}
    ${select('kind','kindLabel',kinds)}${select('deadline','windowTitle',Object.keys(windows))}
    ${select('format','formatLabel',formats)}${select('policy','videoPolicy',policies)}
    </div>${lines('deliver','deliver',L(c.deliver))}${lines('resource','draftContent',c.resource||'')}
    ${lines('look','reviewKeys',c.look.map(L).join('\n'))}
    <label>${t('scoreCrit')}<textarea id="e-crit" data-e="crit" rows="5" maxlength="1500">${esc(critOf(c).map(L).join('\n'))}</textarea></label><p class="hint">${t('critHint')}</p>
    <strong>${t('requiredClip')}</strong>${lines('q','questionList',c.qs.map(L).join('\n'))}
    ${select('answers','extraPolicy',['flexReply','videoReply'])}`;
}
// The model answer: Claude drafts it, the company edits and approves it. Candidates never see it.
const modelStatus=c=>{const m=c.model;return C.mw&&C.res==c?t('mDrafting'):!modelOf(c)?t('mNone'):m.ok?t('mApproved'):m.edited?t('mEdited'):t(m.draft==='ai'?'mByClaude':m.draft==='local'?'mByLocal':'mPrepared')};
function modelEditor(c){
  const m=c.model||{},busy=C.mw&&C.res==c;
  return `<div class="modeled ${m.ok?'ok':''}" id="modeled"><h2>${t('modelEd')}</h2><p class="hint">🔒 ${t('modelEdP')}</p>
    <p class="note mstat" id="mstat" role="status">${modelStatus(c)}</p>
    <label>${t('mAnswer')}<textarea id="e-manswer" data-e="manswer" rows="10" maxlength="3000" ${busy?'disabled':''}>${esc(L(m.answer))}</textarea></label>
    <label>${t('mKeys')}<textarea id="e-mkeys" data-e="mkeys" rows="5" maxlength="1800" ${busy?'disabled':''}>${esc((m.keys||[]).map(L).join('\n'))}</textarea></label><p class="hint">${t('mKeysHint')}</p>
    <div class="row">${btn('mok','mok','go','',busy||m.ok||!modelOf(c))}${btn('mdraft',modelOf(c)?'mredraft':'mdraft','line','',busy)}</div></div>`;
}
async function doModel(c){
  C.mw=1;draw();
  const v=cleanModel(await ask('model',{challenge:JSON.stringify(compact(c,lang)),facts:factsText(c,lang).join('\n')||'None.'},c.hours));
  c.model=v||(modelOf(c)?c.model:draftModel(c));if(!v&&C.res==c)C.msg='modelLocal';
  C.mw=0;draw();
}
function newDraft(data={}){
  const field=k=>typeof data[k]==='string'?data[k].slice(0,2000):'';
  const lines=k=>arr(data[k]).filter(x=>typeof x==='string').slice(0,10).map(x=>x.slice(0,400));
  if(data.src&&!safeSite(data.src))throw Error('Invalid source');
  const tags=Object.keys(WORDS).filter(k=>WORDS[k].test([field('role'),field('task'),field('deliver')].join(' ')));
  const c={co:field('co')||C.ws,role:field('role'),title:field('title'),task:field('task'),place:field('place'),
    deliver:field('deliver'),resource:field('resource'),src:field('src'),site:field('site'),about:field('about'),
    type:choice(data.type,TYPES,'eng'),tags,look:lines('look'),qs:lines('qs'),hours:C.hours,days:C.days,mats:[],manual:true};
  clearSource();C.jobs=null;C.url='';C.ex=null;C.jd='';
  goC({v:'new',res:{...c,...settings({...c,...data,type:c.type})},gw:0,ck:0});
}
function acceptDraft(data){
  if(!data||!['co','role','title','task'].every(k=>typeof data[k]==='string'&&data[k].trim()))throw Error('Missing fields');
  newDraft(data);
}
function discover(){
  const open=ranked(),filter=U.filter||{},rec=U.rec;
  const cities=c=>String(placeOf(c)).split(/\s*[/,·]\s*/).map(s=>s.trim()).filter(Boolean);
  const offices=[...new Set(open.flatMap(x=>cities(x.c)))].sort();
  const city=offices.includes(me.city)?me.city:offices[0];
  const matches=open.filter(({c,s})=>rec?s>0:
    ['sector','kind','type'].every(k=>!filter[k]||filter[k]===settings(c)[k])&&
    (!filter.office||cities(c).includes(filter.office))&&(!filter.near||cities(c).includes(city)));
  if(!rec)matches.sort((a,b)=>(b.c.at||0)-(a.c.at||0));
  const select=(key,label,keys,translate=t)=>`<label>${t(label)}<select id="filter-${key}" data-filter="${key}"><option value="">${t('allOptions')}</option>${optionsHTML(keys,filter[key],translate)}</select></label>`;
  const total=Object.values(filter).filter(Boolean).length;
  const controls=`<div class="discover">
    <div class="tabswitch">${['allJobs','suggested'].map((k,i)=>`<button data-a="scope" data-v="${i}" ${press(!!rec===!!i)}>${t(k)}</button>`).join('')}</div>
    ${rec?'':`<details class="filterpanel" ${U.filtersOpen?'open':''}><summary>${t('filters')} ${total?'('+total+')':''}</summary>
    <div class="settings">${select('sector','industry',industries)}${select('office','office',offices,x=>x)}
    ${select('type','jobType',TYPES)}${select('kind','kindLabel',kinds)}
    ${offices.length?`<label>${t('myCity')}<select id="filter-city" data-filter="city">${optionsHTML(offices,city,x=>x)}</select></label>
    <label class="near"><input id="near" type="checkbox" data-filter="near" ${filter.near?'checked':''}>${t('nearby')}</label>`:''}</div>
    ${btn('resetfilters','clearFilters','line')}</details>`}
    <p class="grp">${matches.length} · ${t(rec?'suggested':'allJobs')}</p></div>`;
  const item=matches.find(x=>x.c.id===U.fid)||matches[0],c=item?.c;
  U.fid=c?.id;
  const rows=matches.map(x=>listing(x.c,x.c===c)).join('');
  return top(t('explore'),'',`<button class="line" data-view="prof">${t('cvRank')}</button>`)+
    `<div class="feed ${c&&U.detail?'detail':''}"><div class="list">${controls}${rows||`<p>${t(rec?'nofits':'noResults')}</p>`}</div>
    ${c?previewChallenge(c,item):''}</div>`;
}
function previewChallenge(c,item){
  const done=all('subs')[sidOf(c.id)],cfg=settings(c);
  return `<div id="det">${backToList('feed')}${jobDetails(c,U.rec?item:null)}
    <div class="bib"><div class="byline">${t(cfg.kind)} · ${t(cfg.sector)}</div>
    <h2>${esc(L(c.title))}</h2><p>${esc(L(c.task))}</p>
    <div class="facts"><div><b>${c.hours} h</b>${t('max')}</div><div><b>${t(cfg.deadline)}</b>${t('windowTitle')}</div></div></div>
    <div class="sheet form entry"><strong>${t(cfg.format)} · ${t('requiredClip')}</strong><p>${t(cfg.policy)} · ${t(cfg.answers)}</p>
    ${done?btn('openm','seemine','go',done.id):`<p class="hint">${t('unlock')}</p>${btn('start',apps[c.id]?'cont':'start','go',c.id)}`}
    ${c.src?`<small>${t('demop')}</small>`:''}</div></div>`;
}
