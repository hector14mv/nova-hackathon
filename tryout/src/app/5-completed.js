// Sample work is a read-only layer over the catalogue. It never occupies an application slot.
const caseMedia=/*CASE_MEDIA*/{};
const caseSampleId=c=>'example-'+c.key+'-'+me.id;
const caseFromId=id=>completedCases.find(c=>caseSampleId(c)===id);
const casesOn=()=>me.showCases??(!window.claude&&(!me.registered||!!apps.fellow?.example));
const caseOptions=()=>`<button id="toggleCases" data-a="toggleCases" class="line caseSwitch" role="switch" aria-checked="${casesOn()}">
  <i aria-hidden="true"></i>${t('examplesToggle')}</button>`;
function sampleEntries(){
  if(!casesOn())return [];
  return completedCases.flatMap(data=>{
    const c=by(data.role),sample=startupWork[data.role];
    if(!c||!sample)return [];
    return [{id:caseSampleId(data),role:data.role,preview:data,head:data.title,built:sample[0],cut:sample[1],at:T0-data.days*DAY}];
  });
}
function candidateHistory(){
  const mine=mySubs().filter(s=>!apps[s.role]?.example||casesOn()).map(({preview,...s})=>s);
  return [...mine.filter(s=>!apps[s.role]?.example),...sampleEntries(),...mine.filter(s=>apps[s.role]?.example)];
}
function sampleListing(s,selected){
  const c=by(s.role),d=s.preview;
  return `<button id="m${esc(s.id)}" data-a="openm" data-v="${esc(s.id)}" ${press(selected)} class="listing sampleListing">
    <span class="byline">${companyMark(c)}${esc(c.co)}<em>${t('sampleLabel')}</em>${icon('next')}</span>
    <b>${esc(L(s.head))}</b>
    <span class="caseMeta"><small>${t('case_'+d.status)}</small><small>${sampleDay(s)}</small></span>
  </button>`;
}
const sampleDay=s=>new Date(s.at).toLocaleDateString(lang==='es'?'es-ES':'en-GB',{day:'numeric',month:'short'});
const caseURLs=new Map();
function caseVideo(d){
  const k=d.key+'-'+lang;
  if(!caseURLs.has(k)){
    const bytes=Uint8Array.from(atob(caseMedia[k]),v=>v.charCodeAt(0));
    caseURLs.set(k,URL.createObjectURL(new Blob([bytes],{type:'video/mp4'})));
  }
  return caseURLs.get(k);
}
function sampleDetail(s){
  const d=s.preview,c=by(s.role),answer=startupWork[s.role][2];
  return `<div id="det" class="sheet sampleSheet">
    ${backToList('mine')}
    <div class="caseTop"><div class="byline">${companyMark(c)}<span>${esc(c.co)}<small>${esc(L(c.role))}</small></span></div>
      <span class="caseStatus ${d.status}">${t('case_'+d.status)}</span></div>
    <h2>${esc(L(s.head))}</h2><p class="hint">${t('sampleApp')} · ${sampleDay(s)} · ${t('demo')}</p>
    <div class="caseActions">${projectEntry(s)}${btn('sampleDownload','caseDownload','line',s.id)}</div>
    <div class="caseVideo"><video controls playsinline preload="metadata" aria-label="${t('walkthroughTitle')}" src="${caseVideo(d)}"></video></div>
    <details class="caseTranscript"><summary>${t('caseTranscript')}</summary>${d.steps.map(([,text])=>`<p>${esc(L(text))}</p>`).join('')}</details>
    <div class="caseFeedback"><div><strong>${t('byDemo')}</strong><b>${tenth(d.points)}<small> / 10</small></b></div><p>${esc(L(d.tip))}</p></div>
    <div class="caseBody"><h3>${t('folioSummary')}</h3><p>${esc(L(s.built))}</p><h3>${t('folioDecision')}</h3><p>${esc(L(s.cut))}</p>
      <h3>${esc(L(c.qs[0]))}</h3><p>${esc(L(answer))}</p>
      <h3>${t('folioLearning')}</h3><p>${esc(L(d.lesson))}</p></div>
    <details class="caseBrief"><summary>${t('seeCh')}</summary><p>${esc(L(c.task))}</p>${jobDetails(c)}</details>
  </div>`;
}
function sampleProjectTile(s){
  const c=by(s.role),kind=settings(c).kind;
  return `<article class="projectTile sampleTile">
    <button class="projectMain" data-a="openm" data-v="${esc(s.id)}">${projectArt(kind,projectColors[projectKinds.indexOf(kind)])}
      <span class="projectCaption"><small>${esc(c.co)} · ${t('sampleLabel')}</small><b>${esc(L(s.head))}</b><span>${esc(L(s.built))}</span></span>
    </button>
    <div class="projectTools">${portfolioIcon('sampleOpen','caseView','play','folioText',s.id)}
    ${portfolioIcon('sampleUse','folioAdd','new','folioText',s.id)}</div>
  </article>`;
}
const caseActions={
  toggleCases(){
    me.showCases=!casesOn();keepMe();
    U.sid=null;U.detail=false;draw();$('#toggleCases',P.me)?.focus({preventScroll:true});
  },
  sampleOpen(id){AU.openm(id)},
  sampleUse(id){newPortfolioProject(id)},
  sampleDownload(id){
    const s=sampleEntries().find(x=>x.id===id);
    if(!s)return;
    const c=by(s.role),d=s.preview;
    const brief=[t('sampleApp'),L(s.head),L(s.built),L(s.cut),L(c.qs[0]),L(startupWork[s.role][2]),L(d.lesson)].join('\n\n');
    save('tryout-'+d.key+'.zip',zip([{path:'README.md',text:brief},{path:d.titleFile,text:L(d.content)}]));
  }
};
