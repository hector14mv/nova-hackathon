// The vacancy and the Tryout exercise are separate records in the interface.
const employers={
  'Prosper AI':{site:'https://www.getprosper.ai/',about:b('Desarrolla agentes de voz para tareas administrativas de centros sanitarios, como gestionar citas o consultar coberturas.','Builds voice agents for healthcare administration, from appointment scheduling to insurance checks.')},
  Karumi:{site:'https://www.karumi.ai/',about:b('Crea asistentes que hacen demostraciones personalizadas de software en videollamadas.','Builds agents that give personalised software demonstrations on video calls.')},
  Shakers:{site:'https://www.shakersworks.com/',about:b('Conecta empresas con profesionales independientes para proyectos tecnológicos.','Connects companies with independent professionals for technology projects.')}
};
// The build supplies a closed set of images. Never load a third-party image from a shared posting.
const companyLogos=/*EMPLOYER_LOGOS*/{};
function companyMark(c){
  let name=c.co?.trim()||'';
  if(!name&&c.src){
    const url=URL.parse(c.src);
    if(url?.hostname==='jobs.ashbyhq.com')name=url.pathname.split('/')[1];
    if(url?.hostname==='careers.shakersworks.com')name='Shakers';
    if(url?.hostname==='www.ycombinator.com'&&url.pathname.startsWith('/companies/karumi/'))name='Karumi';
  }
  const key=name.toLowerCase().replace(/[^a-z0-9]/g,'').replace(/(?:srl|inc|ltd)$/,'');
  if(key==='tryout')return `<svg class="companyMark" data-brand="tryout" aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <path fill="#304bc9" d="M0 0h16v16H0z"/><path fill="#fff" d="M4 3h8v2H9v8H6V5H4Z"/></svg>`;
  if(Object.hasOwn(companyLogos,key))return `<img class="companyMark" data-brand="${key}" src="${companyLogos[key]}" width="40" height="40" alt="">`;
  return c.co?`<span class="initial" aria-hidden="true">${esc(name.slice(0,1).toUpperCase())}</span>`:'';
}
const jobsInfo={
  bcn:['Barcelona',b('Dirigir despliegues de agentes de IA, analizar conversaciones y acordar objetivos con clientes e ingeniería. Puesto presencial a jornada completa.','Own AI deployments, analyse conversations and agree targets with customers and engineering. Full-time, on-site.')],
  fellow:['Barcelona / Madrid',b('Programa presencial de seis meses para estudiantes de último curso. Analizar llamadas y probar mejoras con un mentor.','Six-month on-site programme for final-year students. Analyse calls and test improvements with a mentor.')],
  prosper:['Madrid',b('Gestionar el rendimiento de agentes conversacionales y priorizar mejoras para clientes sanitarios. Confirma la ubicación con la empresa.','Own voice agent performance and prioritise improvements for healthcare customers. Confirm location with the employer.')],
  karumi:['Madrid / New York',b('Construir y evaluar agentes de voz capaces de responder en tiempo real durante una demostración.','Build and evaluate voice agents that respond in real time during demos.')],
  shakers:['Madrid',b('Gestionar ventas B2B desde la primera conversación hasta el cierre y mantener previsiones comerciales.','Manage B2B deals from the first conversation through closing and maintain sales forecasts.')]
};
const sourceKey=c=>SROLES.find(r=>r.src&&r.src===c.src)?.id||JD.find(j=>j.c.src&&j.c.src===c.src)?.k;
const placeOf=c=>c.place||jobsInfo[sourceKey(c)]?.[0]||'';
function safeSite(value){
  try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}
}
function jobDetails(c,match,canSaveRole=false){

  const key=sourceKey(c),about=L(c.about)||L(employers[c.co]?.about),summary=L(c.summary)||L(jobsInfo[key]?.[1]),site=safeSite(c.site||employers[c.co]?.site);
  const link=(url,label)=>safeSite(url)?`<a href="${esc(safeSite(url))}" target="_blank" rel="noopener noreferrer">${t(label)} ↗</a>`:'';
  return `<section class="vacancy">
    <div class="byline">${companyMark(c)}<span>${esc(c.co)}<small class="unofficial">${t('demo')}</small></span>${canSaveRole?jobMarker(c,true):''}</div>
    <h2>${esc(L(c.role))}</h2><p class="hint">${esc(placeOf(c))}</p>
    ${match?.s?`<div class="why"><b>${t('reasons')}</b><div class="skills">${[...(match.ar&&!match.tags.includes(c.type)?[t(c.type)]:[]),...match.tags.map(tagL)].map(label=>`<span>✓ ${esc(label)}</span>`).join('')}</div></div>`:''}
    ${about?`<p>${esc(about)}</p>`:''}${summary?`<p>${esc(summary)}</p>`:''}
    <div class="sources">${link(c.src,'seejob')}${link(site,key?.startsWith('startup-')?'startupCareers':'companySite')}${key==='bcn'?link('https://www.getprosper.ai/use-cases','sourceCase'):''}</div>
    ${key?.startsWith('startup-')?`<p class="hint">${t('jobSnapshot')}</p>`:''}
  </section>`;
}
const careersURL='https://www.getprosper.ai/careers';
function importer(){
  return `<section class="importer">
    <label for="job-url">${t('jobUrl')}</label>
    <div class="urlrow"><input type="text" inputmode="url" id="job-url" placeholder="${careersURL}" value="${esc(C.url)}">${btn('fetchJob',C.loading?'importing':'importJob','go','',C.loading)}</div>
    <p class="hint">${t('careersTip')}</p>
    ${!C.jobs&&!C.source?btn('tryCareers','tryCareers','joblink','',C.loading):''}
    ${C.importError?`<p class="note" role="alert">${t('importFail')}</p>`:''}
    ${C.jobs&&!C.source?`<div class="results"><label for="job-filter">${t('vacancies')} (${C.jobs.length})</label>
      <input type="text" id="job-filter" placeholder="${t('jobSearch')}" value="${esc(C.filter)}">
      <div class="jobscroll">${C.jobs.map((j,i)=>`<button id="job-${i}" data-a="chooseJob" data-v="${i}" ${C.loading?'disabled':''}>${companyMark(j)}<span>${esc(j.role)}<small>${esc(j.place)}</small></span>${icon('next')}</button>`).join('')}<p hidden>${t('emptyJobs')}</p></div></div>`:''}
    ${C.source?`<p role="status">${t(C.cached?'copySource':'liveSource')}</p><strong>${who(C.source)} · ${esc(placeOf(C.source))}</strong>${C.jobs?btn('jobBack','jobBack','joblink'):''}`:''}
  </section>`;
}
function filterJobs(){
  const rows=$$('.jobscroll button',P.co);
  if(!rows.length)return;
  for(const row of rows)row.hidden=!row.textContent.toLowerCase().includes(C.filter.toLowerCase().trim());
  $('.jobscroll p',P.co).hidden=rows.some(r=>!r.hidden);
}
function clearSource(){
  C.loadId=(C.loadId||0)+1;
  Object.assign(C,{loading:false,importError:false,source:null,cached:false,ex:null,msg:''});
}
function knownJob(url){
  const u=new URL(url);u.search='';u.hash='';
  const path=u.href.replace(/\/(?:application\/?)?$/,'');
  return JD.find(j=>j.c.src===path||j.k==='karumi'&&path.startsWith('https://www.ycombinator.com/companies/karumi/jobs/Ht5Bs00-'));
}
async function importJob(url,fromList=false){
  clearSource();
  const id=C.loadId;
  if(!fromList)Object.assign(C,{jobs:null,filter:'',listURL:url,boardSite:''});
  const src=safeSite(url);
  if(!src){C.importError=true;draw();return}
  Object.assign(C,{url:src,loading:true,jd:''});draw();
  const known=knownJob(src);
  try{
    let data;
    if(!window.claude){
      const response=await fetch('/api/job',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({url:src}),signal:AbortSignal.timeout(14000)});
      if(response.ok)data=await response.json();
    }
    if(id!==C.loadId)return;
    if(data?.jobs){C.jobs=data.jobs;C.filter='';
      const board=new URL(src);
      C.boardSite=/\.(ashbyhq\.com|greenhouse\.io|lever\.co)$/.test(board.hostname)?'':board.origin;return}
    if(!data?.jd)throw Error('empty');
    const {jd,...source}=data;
    const key=sourceKey(source);
    const co=known?.c.co||source.co;
    const excerpt=pattern=>{
      const part=jd.match(pattern)?.[1]?.trim().replace(/^[:•–—-]+\s*/,'');
      return part&&!/^[.,;!?]/.test(part)?summaryOf(part):'';
    };
    C.jd=jd;C.source={...source,co,
      site:employers[co]?.site||source.site||C.boardSite||'',
      about:employers[co]?.about||excerpt(/(?:about us|about the company|quiénes somos|sobre nosotros)\s*([\s\S]{60,500})/i),
      summary:jobsInfo[key]?.[1]||excerpt(/(?:^|\s)(As an? [^.!?]{2,75}\byou(?:.ll| will| are| own)[\s\S]{60,480})/i)||excerpt(/(?:key responsibilities|about the role|what you.ll do|what you.ll achieve|what you will do|your mission|your role|the opportunity|your responsibilities|responsabilidades|funciones|qué harás)\s*([\s\S]{60,500})/i)};
    if(known)C.ex=JD.indexOf(known);
  }catch{
    if(id!==C.loadId)return;
    if(known){C.source=known.c;C.ex=JD.indexOf(known);C.jd=known.jd;C.cached=true}
    else C.importError=true;
  }finally{if(id===C.loadId){C.loading=false;draw();filterJobs()}}
}
function sourceFields(c){
  return `<div class="form">${[['role','roleName'],['place','jobLocation'],['site','companyURL'],['about','companyAbout'],['summary','jobSummary']].map(([k,label])=>{
    const v=esc(L(c[k])||(k==='site'?employers[c.co]?.site:k==='about'?L(employers[c.co]?.about):k==='place'?placeOf(c):k==='summary'?L(jobsInfo[sourceKey(c)]?.[1]):'')||'');
    return `<div><label for="e-${k}">${t(label)}</label>${['about','summary'].includes(k)?`<textarea id="e-${k}" data-e="${k}" maxlength="650">${v}</textarea>`:`<input type="text" id="e-${k}" data-e="${k}" value="${v}">`}</div>`;
  }).join('')}</div>`;
}
function summaryOf(description){
  const copy=L(description).trim().replace(/\s+/g,' ');
  if(copy.length<=320)return copy;
  const intro=copy.slice(0,320),stop=intro.lastIndexOf('. ');
  return stop>80?intro.slice(0,stop+1):intro.replace(/\s+\S*$/,'')+'…';
}
function manualJob(){
  const j=C.source;
  if(!j)return;
  const tags=Object.keys(WORDS).filter(k=>WORDS[k].test(L(C.jd)));
  const type=/product manager|product owner|producto/i.test(j.role)?'product':/engineer|developer|ingenier/i.test(j.role)?'eng':/sales|account executive|comercial/i.test(j.role)?'sales':Object.keys(AREA).find(k=>AREA[k].some(x=>tags.includes(x)))||'other';
  goC({res:{...j,type,tags,summary:j.summary||summaryOf(C.jd),hours:C.hours,days:C.days,title:t('draftTitle'),task:t('draftTask'),deliver:'',look:[t('draftLook')],qs:[t('draftQ')],mats:[],manual:true}});
}
