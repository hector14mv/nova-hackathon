import { b } from '../engine.js';
import { JD } from '../examples.js';
import { SROLES } from './2-data.js';

// Challenge settings and discovery share the same vocabulary.
const industries=['healthTech','hrTech','techFirm','consumer','financeSector','other'];
const kinds=['software','pitchSales','campaign','research','uxCase'];
const formats=['allFormats','webLink','pdfFile','zipFile'];
const policies=['bothVideo','cameraOnly','uploadOnly'];
const windows={weekWindow:168,dayWindow:24,shortWindow:2};
const choice=(value,options,fallback=options[0])=>options.includes(value)?value:fallback;
export function settings(c){
  const kind=choice(c.kind,kinds,({eng:'software',sales:'pitchSales',growth:'campaign',design:'uxCase'})[c.type]||'research');
  const sector=choice(c.sector,industries,c.co==='Prosper AI'?'healthTech':c.co==='Shakers'?'hrTech':'techFirm');
  return {kind,sector,type:c.type,format:choice(c.format,formats),policy:choice(c.policy,policies),
    deadline:choice(c.deadline,Object.keys(windows)),answers:c.answers==='videoReply'?'videoReply':'flexReply'};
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

// MCP and Explore share the public preview. Never serialize the role itself.
export function publicOpening(c,lang='en'){
  const str=(s,max)=>String(typeof s==='string'?s:s?.[lang]||'').slice(0,max);
  const cfg=settings(c);
  return {
    id:str(c.id,60),company:str(c.co,80),role:str(c.role,160),location:str(placeOf(c),160),
    title:str(c.title,200),problem:str(c.task,4000),type:str(cfg.type,16),sector:cfg.sector,
    kind:cfg.kind,format:cfg.format,estimatedHours:c.hours||2,timeLimitHours:windows[cfg.deadline],
    walkthroughRequired:true,videoPolicy:cfg.policy,followUps:cfg.answers,
    unofficialDemo:true
  };
}
export const visibleOpenings=(lang='en')=>SROLES.filter(c=>!c.off).map(c=>publicOpening(c,lang));
