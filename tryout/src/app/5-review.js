// Fictional résumés and interview notes never come from shared documents.
const samples={
  'c1-07':{
    title:b('Product designer','Product designer'),
    cv:b('2023 – 2026   Product designer · Ronda\nDiseñé la reserva recurrente de trayectos en bici. Trabajé con ingeniería para probar recordatorios semanales.\n\n2021 – 2023   UX researcher · Ladera\nEntrevisté a usuarios que dejaban de usar la app después del primer mes.','2023 – 2026   Product designer · Ronda\nDesigned repeat bike bookings and tested weekly reminders with engineering.\n\n2021 – 2023   UX researcher · Ladera\nInterviewed users who stopped using the app after the first month.'),
    tags:['research','mobility','experiments'],
    note:b('Su experiencia en reservas recurrentes aparece en la propuesta de repetir la ruta del martes. Propone validar la idea manualmente con 20 personas.','Her recurring booking experience shows in the Tuesday route proposal. She suggests a manual test with 20 riders.'),
    question:b('¿Cómo distinguirías una nueva reserva de un segundo viaje completado?','How would you distinguish a booking from a completed second ride?')},
  'c1-12':{
    title:b('UX researcher','UX researcher'),
    cv:b('2022 – 2026   UX researcher · Andén\nInvestigué barreras de movilidad con viajeros frecuentes. Diseñé mapas accesibles para estaciones de tren.\n\n2020 – 2022   Analista · Río\nAnalicé incidencias y tiempos de espera con SQL.','2022 – 2026   UX researcher · Andén\nStudied mobility barriers with frequent travellers. Designed accessible station maps.\n\n2020 – 2022   Analyst · Río\nUsed SQL to analyse incidents and waiting times.'),
    tags:['research','mobility','sql'],
    note:b('Las tres entrevistas apuntan a un problema de aparcamiento. Su experiencia con mapas encaja con la prueba de un solo barrio.','Three interviews point to a parking problem. His mapping experience is relevant to the single-neighbourhood pilot.'),
    question:b('¿Cómo validarías el mapa antes de tener datos en tiempo real?','How would you validate the map without live data?')},
  'c1-19':{
    title:b('Growth manager','Growth manager'),
    cv:b('2024 – 2026   Growth manager · Brisa\nLancé experimentos de precios y medí la retención por cohortes.\n\n2021 – 2024   Analista de producto · Ola\nCreé paneles de conversión para el equipo comercial.','2024 – 2026   Growth manager · Brisa\nLaunched pricing experiments and measured cohort retention.\n\n2021 – 2024   Product analyst · Ola\nBuilt conversion dashboards for sales.'),
    tags:['experiments','analytics','sales'],
    note:b('El bono aprovecha su experiencia en precios. Medir el cuarto viaje permite comprobar si el hábito continúa al terminar el descuento.','The pass draws on pricing experience. Measuring the fourth trip tests whether the habit survives the discount.'),
    question:b('¿Qué grupo de comparación usarías para medir el efecto del bono?','Which comparison group would you use to measure the effect of the pass?')}
};
const sampleOf=s=>Object.hasOwn(samples,s.id)&&s.role==='c1'?samples[s.id]:null;
function resumeOf(s){
  if(sampleOf(s))return sampleOf(s);
  if(s.id!==sidOf(s.role))return null;
  const m=apps[s.role]?.done?apps[s.role]:load('tryout-apps',{})[s.role];
  return m?.done?m.resume:null;
}
const displayName=s=>sampleOf(s)?SEED.subs[s.id].name:resumeOf(s)?.name||s.acc&&s.name||t('bibn')+' '+s.n;
function portrait(s){
  const n=sampleOf(s)&&SEED.subs[s.id].n;
  const initials=resumeOf(s)||s.acc?displayName(s).split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase():s.n;
  return `<span class="portrait" aria-hidden="true">${n?person(n):esc(initials)}</span>`;
}
function resumeView(s){
  const r=resumeOf(s);
  if(!r)return `<p class="note">${t('missingCV')}</p>`;
  return `<article class="resume"><h2>${esc(displayName(s))}</h2><p class="hint">${t(sampleOf(s)||apps[s.role]?.example?'sampleCV':'attached')}</p>
    <div class="skills">${r.tags.map(k=>`<span>${esc(tagL(k))}</span>`).join('')}</div>
    ${sampleOf(s)||apps[s.role]?.example?`<h3>${t('experience')}</h3>${L(r.cv).split('\n\n').map(entry=>{
      const [job,...detail]=entry.split('\n');
      return `<div class="history"><b>${esc(job)}</b><p>${esc(detail.join('\n'))}</p></div>`;
    }).join('')}`:`<p class="history">${esc(L(r.cv))}</p>`}</article>`;
}
const reports=new Map();
function fitInput(s,c){
  const r=resumeOf(s);
  // Only include known skill labels, never free-form résumé text or identity.
  const skills=(r?.tags||[]).filter(k=>Object.hasOwn(TAG,k)).map(tagL);
  return {role:L(c.role),task:L(c.task),criteria:c.look.map(L),skills,work:[L(s.head),L(s.built),L(s.cut),...s.qa.map(q=>L(q[1]))].join('\n')};
}
function fitView(s,c){
  const input=fitInput(s,c), sample=sampleOf(s),report=reports.get(JSON.stringify([lang,s.id,input]));
  const matches=c.tags.filter(k=>input.skills.includes(tagL(k)));
  const note=report?.evidence||L(sample?.note),question=report?.question||L(sample?.question);
  return `<aside class="fit"><h3>${icon('spark')}${t('match')}</h3>
    <p class="hint">${t(report?.evidence?'aiSource':sample?'prepared':'localMatch')}</p>
    ${matches.length?`<div class="skills">${matches.map(k=>`<span>✓ ${esc(tagL(k))}</span>`).join('')}</div>`:''}
    <p>${esc(note||(!input.skills.length?t('noSkills'):matches.length?t('matched'):t('noMatch')))}</p>
    <strong>${t(question?'probe':'look')}</strong><p>${esc(question||L(c.look[0])||L(c.task))}</p>
    ${report?.error?`<p role="status">${t('fitError')}</p>`:''}
    ${report?.evidence?'':btn('analyze',report?.busy?'thinking':'analyze','line','',report?.busy)+`<small>${t('aiNotice')}</small>`}
  </aside>`;
}
async function analyzeFit(){
  const s=curS(),input=fitInput(s,by(s.role)),key=JSON.stringify([lang,s.id,input]);
  reports.set(key,{busy:true});draw();
  const result=await ask('fit',input);
  const evidence=str(result?.evidence,650),question=str(result?.question,260);
  reports.set(key,evidence&&question?{evidence,question}:{error:true});draw();
}
function desk(){
  const rolesHere=mineOf(C.ws);
  if(!rolesHere.length)return top(t('hnone'),t('hnonep'),btn('gonew','newS','go'));
  const c=rolesHere.find(x=>x.id===C.rid)||rolesHere.find(x=>subsOf(x.id).length)||rolesHere[0];
  const list=subsOf(c.id),s=list.find(x=>x.id===C.sid)||list[0];
  C.rid=c.id;
  if(s){
    if(C.sid!==s.id){C.sid=s.id;C.cur=0;C.tab='interview';C.mode='';C.cotxt=''}
    see('co',s);
  }
  return `<div class="desk">
    <aside class="roster">
      <label for="job">${t('roles')}</label>
      <select id="job">${rolesHere.map(r=>`<option value="${esc(r.id)}" ${r.id===c.id?'selected':''}>${esc(L(r.role))} (${subsOf(r.id).length})</option>`).join('')}</select>
      <button class="joblink" data-a="see" data-v="${esc(c.id)}">${t('seeCh')}${icon('next')}</button>
      <h3>${t('candidates')} <span>${list.length}</span></h3>
      <div class="people">${list.map(x=>`<button id="s${x.id}" data-a="sel" data-v="${x.id}" ${press(x===s)}>
        ${portrait(x)}<span><b>${esc(displayName(x))}</b><small>${esc(L(sampleOf(x)?.title||x.head))}</small>
        <em>${news('co',x)?t('wrote'):x.st?t('st'+x.st):dueT(dueIn(x,c))}</em></span>
      </button>`).join('')}</div>
    </aside>
    ${s?review(s,c):top(esc(L(c.role)),t('none'))}
  </div>`;
}
function review(s,c){
  const cr=c.guide?.rubric?.length?c.guide.rubric.map(r=>r.what):c.look;
  const choosing=!s.st&&!C.mode;
  const tabs=['interview','project','resume','rating'];
  const tab=C.tab||tabs[0];
  const interview=tab!=='interview'?'':`<div class="interview">${stage(s)}
    <div class="chap">${s.qa.map((q,i)=>`<button id="c${i}" data-a="cur" data-v="${i}" aria-current="${i===C.cur}"><span>${i===C.cur?icon('play'):i+1}</span>${esc(L(q[0]))}</button>`).join('')}</div></div>`;
  return `<section class="review">
    <div class="identity">${portrait(s)}<div><h1>${esc(displayName(s))}</h1><p>${esc(L(sampleOf(s)?.title||c.role))}${resumeOf(s)||s.acc?' · '+t('bibn')+' '+esc(s.n):''}</p></div>
      ${choosing?`<div class="actions">${decide(s,c)}</div>`:''}</div>
    <div class="reviewtabs">${tabs.map(k=>`<button data-a="section" id="section-${k}" data-v="${k}" ${press(k===tab)}>${t(k)}</button>`).join('')}</div>
    <div class="reviewbody">
      <div class="evidence">${tab==='interview'?interview:tab==='project'?work(s):tab==='resume'?resumeView(s):assessment(cr,s,c)}</div>
      <div class="verdict">${choosing?'':`<div id="dec">${decide(s,c)}</div>`}${fitView(s,c)}</div>
    </div>
  </section>`;
}
const assessment=(cr,s,c)=>`${cr.length?`<div class="decide"><div><h2>${t('marks')}</h2><p class="hint">${t('marksp')}</p></div>${cr.map((x,i)=>`<div class="mark"><span>${esc(L(x))}</span><div class="opts">${[0,1].map(v=>`<button id="mk${i}${v}" data-a="mark" data-v="${i}${v}" ${press(s.marks['m'+i]===v)}>${t('mk'+v)}</button>`).join('')}</div></div>`).join('')}${c.guide?`<details><summary>${t('gmark')}</summary>${c.guide.rubric.map(r=>`<div class="mat"><h3>${esc(L(r.what))}</h3><p><b>${t('weak')}:</b> ${esc(L(r.weak))}</p><p><b>${t('strong')}:</b> ${esc(L(r.strong))}</p></div>`).join('')}</details>`:''}</div>`:''}
`;
