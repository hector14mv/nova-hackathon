// A portfolio lives in this browser, never in the role, submission or People stores.
const portfolioKey='tryout-portfolio';
const portfolioProjects=()=>readProjects(load(portfolioKey,null),me.id);
const projectRow=sid=>portfolioProjects().find(row=>row.sid===sid);
const projectSources=()=>candidateHistory().filter(s=>by(s.role));
const portfolioIcon=(action,key,glyph,cls='',value='',disabled=false)=>
  `<button type="button" class="${cls}" id="${action}${esc(value)}" data-a="${action}" data-v="${esc(value)}" ${disabled?'disabled':''}>${icon(glyph)}${t(key)}</button>`;

function projectEntry(s){
  const saved=projectRow(s.id);
  return portfolioIcon(saved?'viewProject':'addProject',saved?'folioShow':'folioCreate','portfolio','line projectEntry',s.id);
}

function portfolioPage(screen={}){
  goU({v:'portfolio',app:null,detail:false,folio:screen});
  $('#me .folioTitle')?.focus({preventScroll:true});
}

const sampleProject=sid=>!!caseFromId(sid)||(sid===sidOf('fellow')&&!!apps.fellow?.example);
const projectLabel=p=>t(p.kind)+(p.sample?' · '+t('sampleLabel'):'');
function projectTile({sid,project:p}){
  return `<article class="projectTile">
    <button class="projectMain" data-a="viewProject" data-v="${esc(sid)}">
      ${projectArt(p.kind,p.color)}
      <span class="projectCaption"><small>${t(p.kind)}${sampleProject(sid)?' · '+t('sampleLabel'):''}</small><b>${esc(p.title)}</b><span>${esc(p.summary)}</span></span>
    </button>
    <div class="projectTools">${portfolioIcon('editProject','folioEdit','edit','folioText',sid)}
      ${portfolioIcon('exportProject','folioExportOne','exportFile','folioText',sid)}</div>
  </article>`;
}

function sourceTile(s){
  const c=by(s.role);
  return `<button id="addProject${esc(s.id)}" class="folioSource" ${s.preview?'data-sample':''} data-a="addProject" data-v="${esc(s.id)}" aria-label="${t('folioAdd')} · ${who(c)}">
    ${companyMark(c)}<span><small>${esc(c.co)}${s.preview||apps[s.role]?.example?' · '+t('sampleLabel'):''}</small>
    <b>${esc(L(c.role))}</b></span>${icon('new')}</button>`;
}
const folioMessage=()=>U.folio?.notice?`<p class="folioNotice" role="status">${icon('check')}${t(U.folio.notice)}</p>`:'';
const folioBack=()=>portfolioIcon('portfolioHome','folioBack','back','folioText folioBack');
function portfolioGallery(rows){
  const ids=new Set(rows.map(r=>r.sid));
  const sources=projectSources().filter(s=>!ids.has(s.id));
  const first=sources[0],cases=sources.filter(s=>s.preview);
  const suggestions=!rows.length&&cases.length>0;
  const available=suggestions?sources.filter(s=>!s.preview):sources;
  return `<div class="folioHead">
      <div><div class="folioHeading"><h1 tabindex="-1" class="folioTitle">${t('folioTitle')}</h1><span>${icon('lock')}${t('folioPrivate')}</span></div>
        <p>${t('folioPrivacy')}</p></div>
      <div class="caseActions">${caseOptions()}${rows.length?portfolioIcon('exportProject','folioExport','exportFile','go'):''}</div>
    </div>
    ${folioMessage()}
    <div class="portfolioLayout">
      <div class="projectCollection">
        ${rows.length?`<h2>${t('folioCollection')} <span>${rows.length}</span></h2>
          <div class="projectGrid">${rows.map(projectTile).join('')}</div>`:
          suggestions?`<h2>${t('caseGallery')}</h2><p class="caseIntro">${t('caseIntro')}</p><div class="projectGrid">${cases.map(sampleProjectTile).join('')}</div>`:`<section class="folioEmpty">${projectArt('folder','lilac')}
            <div><h2>${t('folioIntro')}</h2><p>${t(first?'folioStart':'folioEmpty')}</p>
            ${sources.length>1?btn('pickProjectSource','folioPickSource','go'):first?`<button class="go" data-a="addProject" data-v="${esc(first.id)}" id="createFirstProject">${icon('new')}${t('folioAdd')}</button>`:btn('gofeed','seeChallenges','go')}</div></section>`}
      </div>
      <aside class="folioSources">
        <h2>${t('folioReady')} <span>${available.length}</span></h2>
        ${available.length?`<div>${available.map(sourceTile).join('')}</div>`:`<p>${t(rows.length?'folioAllAdded':'folioEmpty')}</p>${rows.length?btn('gofeed','seeChallenges','line'):''}`}
        <div class="folioHint">${icon('lock')}<p>${t('folioExclusion')}</p></div>
      </aside>
    </div>`;
}

// This is the complete, allowlisted public document. Both preview and export use it.
function projectPage(p){
  const copy=(label,text)=>text?`<section><h3>${t(label)}</h3><p>${esc(text)}</p></section>`:'';
  const url=projectLink(p.link);
  return `<article class="projectPage">
    ${projectArt(p.kind,p.color)}
    <div class="projectBody"><small>${projectLabel(p)}</small><h2>${esc(p.title)}</h2>
      ${copy('folioSummary',p.summary)}${copy('folioDecision',p.decision)}${copy('folioLearning',p.learning)}
      ${url?`<section><h3>${t('folioLink')}</h3><a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(url)} ↗</a></section>`:''}
    </div></article>`;
}
const projectPaper=(projects,author)=>`<div class="folioPaper">
  ${author.trim()?`<h1>${esc(author.trim())}</h1>`:''}
  ${projects.map(projectPage).join('')}</div>`;

function projectEditor(state){
  const d=state.draft;
  const field=(key,label,rows=0,placeholder='')=>{
    const attrs=`id="project-${key}" data-project-field="${key}" ${state.invalid===key&&U.msg?'aria-invalid="true"':''} maxlength="${projectLimits[key]}" placeholder="${placeholder}"${['title','summary'].includes(key)?' required':''}`;
    const invalid=state.invalid===key&&U.msg;
    return `<label>${t(label)}${['title','summary'].includes(key)?'':` <small>${t('folioOptional')}</small>`}
      ${invalid?`<span class="folioInvalid" role="alert">${t(U.msg)}</span>`:''}
      ${rows?`<textarea ${attrs} rows="${rows}">${esc(d[key])}</textarea>`:`<input type="text" ${attrs} ${key==='link'?'inputmode="url"':''} value="${esc(d[key])}">`}</label>`;
  };
  return `${folioBack()}<div class="folioHead"><div>
    <h1 class="folioTitle" tabindex="-1">${t(state.original?'folioEdit':'folioNew')}</h1><p>${t('folioEditNote')}</p></div>
    ${portfolioIcon('saveProject','folioSave','check','go')}</div>
    <div class="folioEditor">
      <div class="folioFields">
        ${field('title','folioName')}
        <div class="coverPicker" role="group" aria-label="${t('folioColor')}"><b>${t('folioColor')}</b>
          <div>${projectColors.map(color=>`<button data-a="projectColor" data-v="${color}" id="projectColor${color}" aria-label="${t('folio_'+color)}" title="${t('folio_'+color)}" ${press(color===d.color)}>
            <span style="background:${coverColor[color]}">${color===d.color?icon('check'):''}</span></button>`).join('')}</div>
        </div>
        ${field('summary','folioSummary',4)}
        ${field('decision','folioDecision',3,t('folioDecisionHint'))}
        ${field('learning','folioLearning',3,t('folioLearningHint'))}
        <div>${field('link','folioURL',0,'https://')}<p class="hint">${t('folioLinkHelp')}</p></div>
        <div class="row">${btn('saveProject','folioSave','go','-bottom')}${btn('cancelProject','careerCancel','line')}</div>
        ${state.invalid?'':msg(U)}
      </div>
      <aside class="folioLive"><h2>${t('folioPreview')}</h2>
        <div id="project-preview">${projectPaper([projectContent(d)],'')}</div></aside>
    </div>`;
}

function portfolioDetail(state,row){
  const original=projectSources().find(s=>s.id===row.sid);
  return `${folioBack()}${folioMessage()}
    <div class="folioDetail">
      ${projectPaper(selectedProjects([row],[row.sid],sampleProject),'')}
      <aside class="folioManage">
        <h1 class="folioTitle" tabindex="-1">${t('folioPreview')}</h1>
        <p class="folioHint">${icon('lock')}${t('folioPrivacy')}</p>
        ${portfolioIcon('exportProject','folioExportOne','exportFile','go',row.sid)}
        ${portfolioIcon('editProject','folioEdit','edit','line',row.sid)}
        ${original?btn('openm','folioSource','folioText',row.sid):''}
        <div class="folioRemove">
          ${state.removing?`<p>${t('folioConfirm')}</p><div class="row">${btn('removeProject','folioRemoveYes','line folioDanger',row.sid)}${btn('cancelRemoval','careerCancel','line')}</div>`:portfolioIcon('confirmRemoval','folioRemove','trash','folioText folioDanger')}
          ${msg(U)}
        </div>
      </aside>
    </div>`;
}

// Share a snapshot, never a live reference to local storage.
function exportSelection(state){
  return selectedProjects(state.rows,state.selected,sampleProject);
}
function portfolioExport(state){
  const selection=exportSelection(state);
  return `${folioBack()}<div class="folioHead"><div>
    <h1 class="folioTitle" tabindex="-1">${t('folioExport')}</h1><p>${t('folioChoose')}</p></div></div>
    <div class="folioExport">
      <aside class="folioManage">
        <h2>${t('folioPicked')} · ${selection.length}</h2>
        <div class="folioChoices">${state.rows.map(({sid,project})=>`<label>
          <input type="checkbox" id="include-${esc(sid)}" data-include-project="${esc(sid)}" ${state.selected.includes(sid)?'checked':''}>
          <span>${esc(project.title)}${sampleProject(sid)?' · '+t('sampleLabel'):''}</span></label>`).join('')}</div>
        <label>${t('folioAuthor')} <small>${t('folioOptional')}</small>
          <input type="text" maxlength="80" autocomplete="off" id="folio-author" placeholder="${t('folioAuthorHint')}" value="${esc(state.author)}"></label>
        <p class="folioHint">${icon('lock')}${t('folioSafety')}</p>
        ${canSave()?portfolioIcon('savePortfolioHTML','folioWeb','exportFile','go','',!selection.length):''}
        ${window.claude?'':portfolioIcon('printPortfolio','folioPrint','paper','line','',!selection.length)}
        ${portfolioIcon('copyPortfolio',state.copied?'folioCopied':'folioCopy',state.copied?'check':'duplicate','folioText','',!selection.length)}
        ${state.copyText?`<label>${t('folioCopyHelp')}<textarea id="folio-copy" readonly rows="6">${esc(state.copyText)}</textarea></label>`:''}
        ${msg(U)}
      </aside>
      <section><h2 class="screenLabel">${t('folioPreview')}</h2>
        <div id="folio-preview">${selection.length?projectPaper(selection,state.author):`<p class="noProjects">${icon('portfolio')}${t('folioChoose')}</p>`}</div>
      </section>
    </div>`;
}
function renderPortfolio(){
  const state=U.folio||{},rows=portfolioProjects();
  let body;
  if(state.mode==='editing')body=projectEditor(state);
  else if(state.mode==='export')body=portfolioExport(state);
  else if(state.mode==='detail'){
    const row=rows.find(r=>r.sid===state.sid);
    body=row?portfolioDetail(state,row):portfolioGallery(rows);
  }
  else body=portfolioGallery(rows);
  return `<section class="portfolio">${body}</section>`;
}

function exportDocument(state){
  const styles=document.getElementById('portfolio-paper').textContent;
  return `<!doctype html><html lang="${lang==='es'?'es':'en'}"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
    <meta name="referrer" content="no-referrer"><title>${t('folioPaper')}</title>
    <style>*{box-sizing:border-box}body{margin:0;padding:32px 16px;background:#f4f6fb;color:#142044;font:16px/1.5 system-ui,sans-serif}
      .folioPaper{max-width:760px;margin:auto}${styles}
      @media print{body{padding:0;background:#fff}.folioPaper .projectPage{border:0}.folioPaper .projectPage+.projectPage{break-before:page}}
    </style></head><body>${projectPaper(exportSelection(state),state.author)}</body></html>`;
}

function writeProjects(projects){
  try{
    const data=JSON.stringify({owner:me.id,projects});
    localStorage.setItem(portfolioKey,data);
    if(localStorage.getItem(portfolioKey)===data)return true;
  }catch{}
  portfolioError('folioStorageError');
  return false;
}
function portfolioError(key,field){
  U.folio.invalid=field;U.msg=key;draw();
  const el=field?$('#project-'+field,P.me):$('.portfolio [role=alert]',P.me);
  if(field)el?.focus({preventScroll:true});
  el?.scrollIntoView({block:'center'});
}
function newPortfolioProject(sid){
  const s=projectSources().find(item=>item.id===sid);
  if(!s)return;
  if(projectRow(sid))return portfolioActions.viewProject(sid);
  const c=by(s.role),app=apps[s.role];
  const draft=draftProject({
    kind:settings(c).kind,
    title:s.preview||app?.example?L(s.head):L(c.title),
    summary:s.preview?L(s.built):L(app?.built)||L(s.built),
    decision:L(s.cut)||s.fields?.codeChoice||s.fields?.gtmMetric
  });
  if(s.preview)draft.learning=L(s.preview.lesson);
  portfolioPage({mode:'editing',sid,draft,original:null,returnTo:U.app||U.v==='mine'?'submission':'gallery'});
}
function validProjectDraft(state){
  if(!state.draft.title.trim()||!state.draft.summary.trim()){
    portfolioError('folioComplete',state.draft.title.trim()?'summary':'title');return false;
  }
  if(state.draft.link.trim()&&!projectLink(state.draft.link)){
    portfolioError('folioLinkError','link');return false;
  }
  if(JSON.stringify(projectRow(state.sid)?.project||null)!==JSON.stringify(state.original)){
    portfolioError('folioConflict');return false;
  }
  if(!state.original&&!projectSources().some(s=>s.id===state.sid)){
    portfolioError('folioUnavailable');return false;
  }
  return true;
}
const portfolioActions={
  portfolioHome(){portfolioPage()},
  pickProjectSource(){const source=$('.folioSource',P.me);source?.focus({preventScroll:true});source?.scrollIntoView({block:'center'})},
  addProject:newPortfolioProject,
  viewProject(sid){portfolioPage({mode:'detail',sid})},
  editProject(sid){
    const row=projectRow(sid);
    if(row)portfolioPage({mode:'editing',sid,draft:{...row.project},original:row.project});
  },
  projectColor(color){
    if(!projectColors.includes(color))return;
    U.folio.draft.color=color;draw();
  },
  cancelProject(){
    const {sid,returnTo,original}=U.folio;
    if(returnTo==='submission')AU.openm(sid);
    else portfolioPage(original?{mode:'detail',sid}:{});
  },
  saveProject(){
    const state=U.folio;
    if(!validProjectDraft(state))return;
    const {sid}=state;
    const rows=portfolioProjects().filter(row=>row.sid!==sid);
    if(writeProjects([{sid,project:projectContent(state.draft)},...rows]))
      portfolioPage({mode:'detail',sid,notice:'folioSaved'});
  },
  confirmRemoval(){U.folio.removing=projectRow(U.folio.sid)?.project;U.folio.notice='';draw();$('.folioRemove .row button',P.me)?.focus()},
  cancelRemoval(){U.folio.removing=null;draw();$('#confirmRemoval',P.me)?.focus()},
  removeProject(sid){
    if(!U.folio.removing||sid!==U.folio.sid||JSON.stringify(U.folio.removing)!==JSON.stringify(projectRow(sid)?.project))return portfolioError('folioConflict');
    if(writeProjects(portfolioProjects().filter(row=>row.sid!==sid)))portfolioPage({notice:'folioRemoved'});
  },
  exportProject(sid){
    const rows=portfolioProjects();
    if(rows.length)portfolioPage({mode:'export',rows,author:'',selected:sid?[sid]:rows.length===1?[rows[0].sid]:[]});
  },
  savePortfolioHTML(){
    if(!exportSelection(U.folio).length)return;
    save('tryout-portfolio.html',new TextEncoder().encode(exportDocument(U.folio)));
  },
  printPortfolio(){
    if(!exportSelection(U.folio).length)return;
    window.print();
  },
  async copyPortfolio(){
    const state=U.folio,selection=exportSelection(state);
    if(!selection.length)return;
    const text=[state.author.trim(),...selection.map(p=>[p.title,projectLabel(p),p.summary,p.decision,p.learning,p.link].filter(Boolean).join('\n\n'))].filter(Boolean).join('\n\n');
    try{await navigator.clipboard.writeText(text);state.copied=true}
    catch{state.copyText=text}
    if(U.folio===state){draw();$('#folio-copy',P.me)?.select()}
  }
};

document.addEventListener('input',event=>{
  const field=event.target,state=U.folio;
  if(U.v!=='portfolio'||!field.closest('.portfolio'))return;
  const key=field.dataset.projectField;
  if(state?.mode==='editing'&&Object.hasOwn(projectLimits,key)){
    state.draft[key]=field.value;
    if(state.invalid===key){
      state.invalid=null;U.msg='';field.removeAttribute('aria-invalid');field.parentElement.querySelector('.folioInvalid')?.remove();
    }
    $('#project-preview',P.me).innerHTML=projectPaper([projectContent(state.draft)],'');
  }else if(state?.mode==='export'&&field.id==='folio-author'){
    state.author=field.value;state.copied=false;state.copyText='';draw();
  }
});
document.addEventListener('change',event=>{
  const input=event.target,sid=input.dataset.includeProject,state=U.folio;
  if(U.v!=='portfolio'||state?.mode!=='export'||!sid)return;
  state.selected=input.checked?[...state.selected,sid]:state.selected.filter(id=>id!==sid);
  state.copied=false;state.copyText='';draw();
});
addEventListener('storage',event=>{
  if(event.key!==portfolioKey)return;
  if(U.folio?.mode!=='editing')U.folio=null;
  draw();
});
