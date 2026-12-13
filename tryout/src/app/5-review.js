const samples={
  'bcn-24':{
    title:b('Product Ops · Atención al cliente','Product Ops · Customer support'),city:'Badalona',
    bio:b('Analista de operaciones con cuatro años en centros de atención. Especializado en previsión de demanda y turnos.','Operations analyst with four years in contact centres. Specialises in demand forecasts and staffing.'),
    cv:b('2024 – 2026   Product Operations · Ronda CX\nCoordiné el paso a devolución de llamadas en tres equipos de soporte. Con un panel por franja de 30 minutos, redujimos de 86 a 51 las llamadas pendientes al cierre.\n\n2022 – 2024   Analista de planificación · Meridiana\nPreparé turnos para 32 agentes y medí el error de previsión semanal con SQL.','2024 – 2026   Product Operations · Ronda CX\nRolled out callbacks across three support teams. Tracking half-hour slots helped reduce the closing backlog from 86 to 51 calls.\n\n2022 – 2024   Planning Analyst · Meridiana\nScheduled 32 agents and measured weekly forecast error in SQL.'),
    study:b('Estadística · UPC, 2022','Statistics · UPC, 2022'),tools:'SQL, Metabase, Zendesk',languages:'ES · CA · EN B2',
    tags:['analytics','sql'],note:b('Define una regla de parada. Falta calcular el coste por cita recuperada.','Specifies a stopping rule. Cost per recovered appointment is missing.'),
    question:b('¿Cómo estimarías los minutos de recepción por cita recuperada?','How would you estimate reception time per recovered appointment?')},

  'bcn-07':{
    title:b('Product Manager · Salud digital','Product Manager · Digital health'),city:'Barcelona',
    bio:b('Cinco años diseñando flujos de reserva en clínicas ambulatorias. Combina análisis de cohortes con observación en recepción.','Five years designing outpatient booking flows. Combines cohort analysis with on-site observation.'),
    cv:b(`2023 – 2026   Product Manager · Clara Norte
Responsable de recordatorios en 14 clínicas. Diseñé con dos ingenieros una prueba de SMS frente a voz en 4.800 citas. Las ausencias en seguimiento pasaron del 13,2 % al 10,8 %. Separé las primeras visitas al detectar que necesitaban instrucciones de llegada distintas.

2021 – 2023   Analista de producto · Sala 8
Construí en SQL el embudo de reserva y concilié citas canceladas con facturación. Revisé 60 llamadas con recepción para distinguir cambios de hora de cancelaciones.

2019 – 2021   Consultora de operaciones · Nexo Sur
Coordiné el paso de agendas en papel a reserva web en cuatro centros.`,`2023 – 2026   Product Manager · Clara Norte
Owned reminders across 14 clinics. Worked with two engineers on an SMS versus voice trial across 4,800 appointments. Follow-up no-shows moved from 13.2% to 10.8%. Split out first visits because they needed different arrival instructions.

2021 – 2023   Product Analyst · Sala 8
Built a SQL booking funnel and reconciled cancellations with billing. Reviewed 60 calls with the front desk to separate rescheduling from cancellations.

2019 – 2021   Operations Consultant · Nexo Sur
Led four centres from paper calendars to online bookings.`),
    study:b('Grado en Economía · UPF, 2019','BSc Economics · UPF, 2019'),tools:'SQL, dbt, Metabase, Amplitude',languages:'ES · CA · EN C1',
    tags:['health','experiments','sql','analytics'],
    note:b('Ha probado recordatorios en 14 centros. Su propuesta distingue una mejora de 7 puntos en seguimiento de un deterioro de 1 punto en primeras visitas. Falta concretar el límite de derivaciones.','She has tested reminders across 14 sites. Her proposal separates a 7-point improvement in follow-ups from a 1-point deterioration in first visits. The handoff limit is still undefined.'),
    question:b('¿Cómo fijarías el límite diario con los turnos de recepción?','How would you set the daily cap given front desk shifts?')},
  'bcn-12':{
    title:b('Responsable de operaciones de voz','Voice operations lead'),city:'Madrid',
    bio:b('Especialista en calidad de agentes de voz. Ha dirigido despliegues con equipos de soporte en España y Portugal.','Voice agent quality specialist. Led deployments with support teams in Spain and Portugal.'),
    cv:b(`2024 – 2026   Voice Operations Lead · Trama CX
Gestioné tres despliegues de agentes de IA en seguros. Clasifiqué 1.200 llamadas y cambié el criterio de traspaso a operadores. Las transferencias repetidas bajaron del 18 % al 11 % en ocho semanas.

2021 – 2024   Analista de calidad · Puerto Asiste
Creé una auditoría semanal de conversaciones para un equipo de 32 agentes. Medí espera y resolución por franja horaria en BigQuery.

2018 – 2021   Agente de soporte · Albor
Atendí reclamaciones de facturación y formé a seis nuevas incorporaciones.`,`2024 – 2026   Voice Operations Lead · Trama CX
Managed three AI agent deployments in insurance. Classified 1,200 calls and redesigned handoff rules. Repeat transfers fell from 18% to 11% in eight weeks.

2021 – 2024   Quality Analyst · Puerto Asiste
Built a weekly conversation audit for a team of 32 agents. Measured wait time and resolution by time slot in BigQuery.

2018 – 2021   Support Agent · Albor
Handled billing disputes and trained six new hires.`),
    study:b('Ingeniería de Telecomunicación · UPM, 2018','Telecommunications Engineering · UPM, 2018'),tools:'BigQuery, Looker, Zendesk, Python',languages:'ES · EN C1 · PT B2',
    tags:['voice','ai','analytics','python'],
    note:b('Convierte 42 derivaciones en 252 minutos de trabajo. Su experiencia auditando conversaciones respalda el plan de escucha. Falta definir una prueba con grupo de control.','He translates 42 handoffs into 252 minutes of work. His conversation audits support the call review plan. A controlled test is missing.'),
    question:b('¿Qué compararías tras cambiar la regla de transferencia?','What would you compare after changing the transfer rule?')},
  'bcn-19':{
    title:b('Product Lead · SaaS B2B','Product Lead · B2B SaaS'),city:'València',
    bio:b('Gestiona producto y renovaciones de cuentas empresariales. Especializada en convertir pilotos pequeños en decisiones de inversión.','Owns product and enterprise renewals. Specialises in translating small pilots into investment decisions.'),
    cv:b(`2022 – 2026   Product Lead · Quilla Cloud
Responsable de una cartera de nueve cuentas de logística. Diseñé un piloto de avisos de entrega en tres ciudades. Siete cuentas lo contrataron tras comparar el coste por entrega con el del grupo de control.

2019 – 2022   Customer Success Manager · Cauce
Llevé 16 implantaciones de software de planificación. Creé el informe trimestral de uso y formé a clientes en la interpretación de métricas de adopción.

2017 – 2019   Analista de negocio · Bosc
Automaticé la conciliación semanal de ingresos de suscripción con SQL.`,`2022 – 2026   Product Lead · Quilla Cloud
Owned nine logistics accounts. Designed a delivery notification pilot across three cities. Seven accounts purchased after comparing delivery costs with a control group.

2019 – 2022   Customer Success Manager · Cauce
Managed 16 planning software rollouts. Built quarterly usage reports and trained customers to interpret adoption metrics.

2017 – 2019   Business Analyst · Bosc
Automated weekly subscription revenue reconciliation in SQL.`),
    study:b('ADE · Universitat de València, 2017','Business Administration · Universitat de València, 2017'),tools:'SQL, Mixpanel, Salesforce, Tableau',languages:'ES · CA · EN C1',
    tags:['experiments','analytics','sales','sql'],
    note:b('Propone un piloto acotado y reconoce que no puede proyectar ingresos. La media del 11 % oculta un empeoramiento entre las primeras visitas.','She proposes a limited pilot and avoids projecting revenue. The 11% average hides a deterioration for first visits.'),
    question:b('¿Qué resultado por segmento te haría cambiar la recomendación?','Which segment result would change your recommendation?')}
};
const sampleOf=s=>Object.hasOwn(samples,s.id)&&s.role==='bcn'?samples[s.id]:null;
function resumeOf(s){
  if(sampleOf(s))return sampleOf(s);
  if(s.id!==sidOf(s.role))return null;
  const m=apps[s.role]?.done?apps[s.role]:load('tryout-apps',{})[s.role];
  return m?.done?m.resume:null;
}
// Submitting shares the candidate's name. Older submissions from this browser take it from the profile.
const knownName=s=>resumeOf(s)?.name||s.name||(s.id===sidOf(s.role)?me.name.trim():'');
const displayName=s=>sampleOf(s)?SEED.subs[s.id].name:knownName(s)||t('bibn')+' '+s.n;
function portrait(s){
  const n=sampleOf(s)&&SEED.subs[s.id].n;
  const initials=knownName(s)?displayName(s).split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase():s.n;
  return `<span class="portrait" aria-hidden="true">${n?person(n):esc(initials)}</span>`;
}
// Prepared people keep their résumé as "period   role · company" blocks; everyone else's comes from their own file.
function careerOf(s){
  const r=resumeOf(s),text=L(r.cv);
  if(!sampleOf(s)&&!apps[s.role]?.example)return {...parseResume(text),text};
  const split=x=>{const [title,...org]=x.split(' · ');return {title,org:org.join(' · ')}};
  const [study,year]=r.study?L(r.study).split(/,\s*(?=\d{4}$)/):[];
  return {title:r.city||'',bio:L(r.bio)||'',
    experience:text.split('\n\n').map(entry=>{
      const [job,...detail]=entry.split('\n'),[period,role]=job.split(/ {2,}/);
      return {...split(role||period),period:role?period:'',detail:detail.join('\n')};
    }),
    education:study?[{...split(study),period:year||'',detail:''}]:[],
    skills:r.tools?r.tools.split(', '):r.tags.map(tagL),languages:r.languages?r.languages.split(' · '):[]};
}
function resumeView(s){
  if(!resumeOf(s))return `<p class="note">${t('missingCV')}</p>`;
  const cv=careerOf(s),sample=!cv.text;
  const plain=cv.text&&`<div class="resumeText">${resumeBlocks(cv.text).map(x=>x.heading?`<h3>${esc(x.heading)}</h3>`:`<p>${esc(x.text)}</p>`).join('')}</div>`;
  const read=sample||cv.experience.length||cv.education.length;
  return `<article class="resume">
    <header class="resumeHeading"><div><h2>${esc(displayName(s))}</h2>${cv.title?`<p>${esc(cv.title)}</p>`:''}</div>${rehearsing?pitchButton('download','pitchDownload','line','download'):''}</header>
    ${['bio','skills','experience','education','languages'].filter(k=>cv[k].length).map(k=>`<section class="careerBlock career-${k}"><h3>${t(k==='bio'?'careerProfile':careerLabels[k])}</h3>${careerContent(k,cv[k])}</section>`).join('')}
    ${sample?`<p class="careerBlock hint">${t('sampleCV')}</p>`:read?`<details class="careerBlock"><summary>${t('pitchSourceText')}</summary>${plain}</details>`:`<section class="careerBlock">${plain}</section>`}
  </article>`;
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
  const openings=mineOf(C.ws);
  if(!openings.length)return top(t('hnone'),t('hnonep'),btn('gonew','newS','go'));
  const c=openings.find(x=>x.id===C.rid)||openings.find(x=>subsOf(x.id).length)||openings[0];
  const query=(C.query||'').trim().normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  const applications=subsOf(c.id);
  const list=applications.filter(x=>{
    if(query&&![displayName(x),L(x.head),L(x.built),x.n].join(' ').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().includes(query))return false;
    switch(C.reviewFilter){
      case 'unanswered':return !x.st;
      case 'inTouch':return x.st===1;
      case 'closedReview':return x.st===2;
      case 'hasCV':return !!resumeOf(x);
      default:return true;
    }
  }).sort((a,z)=>z.at-a.at);
  const s=list.find(x=>x.id===C.sid)||list[0];
  C.rid=c.id;
  if(s){
    if(C.sid!==s.id){C.sid=s.id;C.cur=0;C.tab='interview';C.mode='';C.cotxt=''}
    see('co',s);
  }
  return `<div class="desk">
    <aside class="roster">
      <div class="roleHeading"><label for="job">${t('roles')}</label>
        <button class="joblink" data-a="see" data-v="${esc(c.id)}">${t('viewBrief')}${icon('next')}</button></div>
      <div class="jobpicker">
        ${companyMark(c)}<div aria-hidden="true"><strong>${esc(L(c.role))}</strong><small>${esc(placeOf(c))}</small></div>
        <select id="job" aria-label="${t('roles')}">${openings.map(r=>`<option value="${esc(r.id)}" ${r.id===c.id?'selected':''}>${esc(L(r.role))}${placeOf(r)?' · '+esc(placeOf(r)):''}</option>`).join('')}</select>
      </div>
      <h3>${t('candidates')} <span>${list.length}</span></h3>
      <div class="reviewfilter">
        <label class="personSearch">${icon('find')}<input type="text" id="person-query" placeholder="${t('findPeople')}" aria-label="${t('findPeople')}" value="${esc(C.query||'')}"></label>
        <select id="person-status" aria-label="${t('filters')}">${optionsHTML(['allPeople','unanswered','inTouch','closedReview','hasCV'],C.reviewFilter)}</select>
      </div>
      <div class="people">${list.map(x=>`<button id="s${esc(x.id)}" data-a="sel" data-v="${esc(x.id)}" ${press(x===s)}>
        ${portrait(x)}<span><b>${esc(displayName(x))}</b><small>${esc(L(sampleOf(x)?.title||x.head))}</small>
        <em class="state${x.st}">${news('co',x)?t('wrote'):x.direct?t('directChat'):x.acc?t('inviteAccepted'):t('st'+x.st)}</em></span>
      </button>`).join('')}</div>
    </aside>
    ${s?review(s,c):`<section class="reviewEmpty">${icon(applications.length?'find':'ppl')}<h2>${esc(L(c.role))}</h2><p>${t(applications.length?'noResults':'none')}</p>
      ${applications.length?btn('clearReview','clearReview','line'):btn('see','viewBrief','line',c.id)}</section>`}
  </div>`;
}
function review(s,c){
  const choosing=!s.st&&!C.mode;
  const cv=C.tab==='resume';
  const tabs=[['interview','workAndVideo'],['resume','resume']];
  const chapters=!rehearsing&&s.qa.length>1?`<div class="chap">${s.qa.map((q,i)=>`<button id="c${i}" data-a="cur" data-v="${i}" aria-current="${i===C.cur}"><span>${i===C.cur?icon('play'):i+1}</span>${esc(L(q[0]))}</button>`).join('')}</div>`:'';
  return `<section class="review">
    <div class="identity">${portrait(s)}<div><h1>${esc(displayName(s))}</h1>
      <p>${esc(L(sampleOf(s)?.title||c.role))}${sampleOf(s)?.city?' · '+esc(sampleOf(s).city):''}</p></div>
      ${choosing?`<div class="actions">${decide(s,c)}</div>`:''}</div>
    <div class="reviewtabs">${tabs.map(([k,label])=>`<button data-a="section" id="section-${k}" data-v="${k}" ${press(k===C.tab)}>${t(label)}</button>`).join('')}
      ${choosing&&!rehearsing?btn('no','no','declineReview'):''}</div>
    <div class="reviewbody">
      <div class="evidence">${cv?resumeView(s):`<div class="interview">${stage(s)}${chapters}</div>`}</div>
      <div class="verdict">
        ${choosing?'':`<div id="dec">${decide(s,c)}</div>`}
        ${cv?(rehearsing?pitchResponse(s):fitView(s,c)):`<section class="workSummary"><span class="workLabel">${icon('mine')}${t('project')}</span>${work(s)}</section>`}
      </div>
    </div>
  </section>`;
}
