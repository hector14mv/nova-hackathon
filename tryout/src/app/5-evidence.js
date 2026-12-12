function evidenceType(c){
  if(!c)return '';
  const k=settings(c).kind;
  return k==='software'?'codeCheck':['campaign','pitchSales'].includes(k)?'goMarket':'';
}
function evidenceKeys(c){
  const type=evidenceType(c);
  if(type==='codeCheck')return ['codeSteps','codeChoice'];
  if(type==='goMarket')return ['gtmAudience',settings(c).kind==='campaign'?'gtmChannel':'gtmMessage','gtmMetric'];
  return [];
}
function evidenceForm(c,m){
  const type=evidenceType(c);
  if(!type)return '';
  return `<section class="workFields form"><h2>${t(type)}</h2>
    ${type==='codeCheck'?`<label>${t('demoURL')}<input type="text" id="m-demo" inputmode="url" data-m="demo" maxlength="400" value="${esc(m.demo)}" placeholder="https://"></label>`:''}
    ${evidenceKeys(c).map(k=>`<label>${t(k)}<textarea id="m-${k}" data-m="${k}" maxlength="1200" rows="3">${esc(m[k])}</textarea></label>`).join('')}</section>`;
}
const evidenceReady=(c,m)=>evidenceKeys(c).every(k=>m[k]?.trim())&&(!m.demo||safeSite(m.demo));
function evidenceData(c,m){
  return Object.fromEntries(evidenceKeys(c).map(k=>[k,m[k]?.trim().slice(0,1200)||'']));
}
function evidenceView(s){
  const c=by(s.role),keys=evidenceKeys(c).filter(k=>typeof s.fields?.[k]==='string'&&s.fields[k]);
  if(!keys.length)return '';
  return `<section class="workFields"><h2>${t(evidenceType(c))}</h2>
    ${keys.map(k=>`<h3>${t(k)}</h3>${k==='gtmMessage'?`<blockquote>${esc(s.fields[k])}</blockquote>`:`<p>${esc(s.fields[k])}</p>`}`).join('')}</section>`;
}
function exampleEvidence(c,m){
  const source={codeSteps:'testExample',codeChoice:'designExample',gtmAudience:'buyerExample',gtmMessage:'messageExample',gtmMetric:'metricExample',gtmChannel:'channelExample'};
  const values=startupFields[c.id];
  for(const key of evidenceKeys(c)){
    const demo=key==='codeChoice'?startupWork[c.id]?.[0]:values?.[key];
    m[key]||=demo?L(demo):t(source[key]);
  }
}

function checklist(c){
  if(!evidenceType(c))return '';
  return `<div class="workFields"><h3>${t(evidenceType(c))}</h3>
    <p>${evidenceKeys(c).map(t).join(' · ')}</p></div>`;
}
