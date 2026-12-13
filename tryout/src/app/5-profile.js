// The private résumé, matching preferences and public People card have separate lifecycles.
const careerLabels={bio:'careerIntro',experience:'careerWork',education:'careerStudy',skills:'careerSkills',languages:'careerLang'};
const careerList=key=>key==='skills'||key==='languages';
const careerChips=items=>`<div class="careerChips">${items.map(item=>`<span>${esc(item)}</span>`).join('')}</div>`;
// One way to show a career, in the owner's profile and in the company's résumé tab.
function careerContent(key,value){
  if(key==='bio')return `<p class="careerBio">${esc(value)}</p>`;
  if(careerList(key))return careerChips(value);
  return `<ol class="careerTimeline">${value.map(item=>`<li>
      <div>${item.period?`<small>${esc(item.period)}</small>`:''}<h3>${esc(item.title)}</h3></div>
      ${item.org?`<strong>${esc(item.org)}</strong>`:''}
      ${item.detail?`<p>${esc(item.detail)}</p>`:''}
    </li>`).join('')}</ol>`;
}
function careerEditor(d){
  const field=(key,label,value,i,limit=110,rows=0)=>{
    const attrs=`id="${key==='bio'?'about':`career-${key}-${i??''}`}" data-career="${key}" ${i==null?'':`data-index="${i}"`} maxlength="${limit}"`;
    return `<label>${t(label)}${rows?`<textarea ${attrs} rows="${rows}">${esc(value)}</textarea>`:`<input type="text" ${attrs} value="${esc(value)}">`}</label>`;
  };
  const study=d.key==='education';
  return `<div class="careerEditor form">
    ${d.key==='bio'?field('title','careerTitle',d.title)+field('bio','careerIntro',d.bio,null,280,3):
    careerList(d.key)?field('words',careerLabels[d.key],d.words,null,1100,3)+`<p class="hint">${t('careerComma')}</p>`:
    d.items.map((item,i)=>`<div class="careerEntry">
      ${field('title',study?'careerDegree':'careerRole',item.title,i)}
      ${field('org',study?'careerSchool':'careerOrg',item.org,i)}
      ${field('period','careerPeriod',item.period,i,56)}
      ${field('detail','careerDetail',item.detail,i,420,3)}
      ${btn('dropCareer','del','careerText',i)}</div>`).join('')+btn('addCareer','careerAdd','line')}
    ${me.remember?'':`<p class="hint">${t('careerSession')}</p>`}
    <div class="acts">${btn('saveCareer','careerSave','go')}${btn('cancelCareer','careerCancel','line')}</div>
  </div>`;
}
function careerBlock(key){
  const value=me.career[key],editing=U.editCareer?.key===key,label=t(careerLabels[key]);
  const content=()=> {
    if(!value.length)return `<p class="hint">${t(key==='bio'?'aboutph':'careerEmpty')}</p>`;
    return careerContent(key,value);
  };
  return `<section class="careerBlock" id="career-${key}">
    <div class="careerHeading"><h2>${label}</h2>
      ${U.editCareer?'':`<button data-a="editCareer" data-v="${key}" aria-label="${t('careerEdit')} · ${label}">${icon(value.length?'edit':'new')}</button>`}
    </div>${editing?careerEditor(U.editCareer):content()}</section>`;
}
function careerDocument(){
  const open=U.cvDraft!=null;
  return `<section class="careerDoc">
    <div class="docName">${icon('mine')}<div><h2>${t('careerDoc')}</h2>
    <p>${t(!me.cvText?'careerMissing':me.remember?'careerKept':'careerOnce')}</p></div></div>
    ${open?`<div class="form"><label class="file">${t('careerUpload')}<input type="file" id="cvfile" accept=".pdf,.docx,.txt,.md"></label>
    <label>${t('cvBody')}<textarea id="resume-source" rows="8" maxlength="9000">${esc(U.cvDraft)}</textarea></label>
    <p class="hint">${t('careerNotice')}</p><div class="acts">${btn('local','careerApply','go','',U.busy||U.editCareer)}${btn('closeCV','careerCancel','line')}</div></div>`:
      btn('openCV',me.cvText?'careerSource':'careerUpload','line')}
    <label class="consent"><input id="remember" type="checkbox" ${me.remember?'checked':''}>${t('rememberResume')}</label>
    ${msg(U)}
  </section>`;
}
function careerPreferences(){
  return `<section class="careerPrefs form"><h2>${t('careerPreferences')}</h2>
    <div><span class="lab">${t('areas')}</span><div class="chips">${TYPES.map(k=>`<button id="ar${k}" data-a="area" data-v="${k}" ${press(me.areas.includes(k))}>${t(k)}</button>`).join('')}</div></div>
    <label>${t('myh')}<select id="profile-hours">${durationOptions(challengeHours(me))}</select></label>
    <div><span class="lab">${t('careerTags')}</span><div class="chips">${me.tags.map((k,i)=>`<span class="tag">${esc(tagL(k))}<button data-a="deltag" data-v="${i}" aria-label="${t('del')} ${esc(tagL(k))}">×</button></span>`).join('')}</div>
    <div class="q"><input type="text" id="newtag" aria-label="${t('newt')}" placeholder="${t('newt')}">${btn('addtag','addt','line')}</div></div>
    ${me.cvText?`<div>${btn('readme',U.busy==='me'?'readingme':'careerAnalyze','line','',U.busy)}<p class="hint">${t('cvHint')}</p></div>`:''}
  </section>`;
}
function profileInvite(people){
  return `<section class="profileInvite">
    <div><h1>${t(people?'peopleForYou':'startCV')}</h1>
      <p>${t(people?'profileEmpty':'profileLead')}</p>
      ${btn('register','joinTryout','go')}
    </div>
    ${people?`<div class="peersArt" aria-hidden="true">${community.slice(0,6).map(peerPortrait).join('')}</div>`:'<div class="deskArt" aria-hidden="true"></div>'}
  </section>`;
}
function professionalProfile(){
  if(!me.registered)return profileInvite(false);
  const links=socialIcons(me.card);
  return `<div class="career">
    <header class="careerHero">
      <div class="careerSky" aria-hidden="true"></div>
      <div class="careerIdentity">
        ${peerPortrait(me.card)}
        <div class="careerName"><h1>${esc(me.name)}</h1><p>${esc(me.career.title||me.card.headline||me.areas.map(t).join(' · '))}</p></div>
        ${links?`<div class="profileLinks">${links}</div>`:''}
        <div class="identityControls">${statusControl('me',me.id)}<button class="line" data-a="editCard">${icon('edit')}${t('changeCard')}</button></div>
      </div>
    </header>
    <div class="careerMain">
      <article>${['bio','experience','education'].map(careerBlock).join('')}</article>
      <div class="careerMeta">${icon('prof')}<p>${t('careerPrivate')}</p></div>
      ${careerPreferences()}${profileResult()}
    </div>
    <aside class="careerSide">
      ${careerDocument()}
      <article>${careerBlock('skills')}${careerBlock('languages')}</article>
      <section class="careerPeople"><h2>${t('careerNetwork')}</h2>
        ${me.card.headline?`<p>${esc(me.card.headline)}</p>`:''}
        ${careerChips([...me.card.areas,...me.card.hobbies].map(t))}
        <p>${t(me.networkPending?'peerReconcile':me.sharedUntil>Date.now()?'profileShared':'profilePrivate')} ${t('neverShow')}</p>
        ${btn('editCard','changeCard','line')}
      </section>
      ${assistantLink('me')}
    </aside>
  </div>`;
}
const careerActions={
  openCV(){U.cvDraft=me.cvText;U.msg='';draw()},
  closeCV(){U.cvDraft=null;U.msg='';draw()},
  local(){
    if(U.cvDraft.trim().length<20){U.msg='cvMin';draw();return}
    localProfile(U.cvDraft);
    U.cvDraft=null;U.msg='careerReview';draw();up('me');
  },
  editCareer(key){
    const c=me.career;
    U.editCareer={key,...(key==='bio'?{title:c.title,bio:c.bio}:careerList(key)?{words:c[key].join(', ')}:{items:c[key].map(item=>({...item}))})};
    if(U.editCareer.items?.length===0)AU.addCareer();
    draw();$('.careerEditor input,.careerEditor textarea',P.me)?.focus({preventScroll:true});
  },
  addCareer(){U.editCareer.items.push({title:'',org:'',period:'',detail:''});draw()},
  dropCareer(i){U.editCareer.items.splice(+i,1);draw()},
  cancelCareer(){U.editCareer=null;draw()},
  saveCareer(){
    const d=U.editCareer;
    if(d.key==='bio')Object.assign(me.career,{title:d.title.trim(),bio:d.bio.trim()});
    else if(careerList(d.key))me.career[d.key]=[...new Set(d.words.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean))];
    else me.career[d.key]=d.items.filter(item=>Object.values(item).some(s=>s.trim()));
    U.editCareer=null;keepMe();draw();
    $(`#career-${d.key} button`,P.me)?.focus();
  }
};
