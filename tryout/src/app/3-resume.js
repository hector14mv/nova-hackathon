import { cvDisplayName } from './3-profile.js';

// Conservative, local extraction. Never use the entire document as a fallback bio.
const resumeHeadings={
  bio:/^(?:about(?: me)?|sobre mi|resumen(?: profesional)?|perfil(?: profesional)?|professional profile|profile|(?:professional |career |executive )?summary|presentacion)$/,
  experience:/^(?:(?:professional |work |relevant )?experience|employment(?: history)?|work history|experiencia(?: laboral| profesional)?|trayectoria(?: profesional)?)$/,
  education:/^(?:educacion|education(?: and training)?|formacion(?: academica)?|estudios|academic background)$/,
  skills:/^(?:(?:technical |core |key |hard )?skills|herramientas|habilidades(?: tecnicas)?|competencias(?: tecnicas)?|tecnologias|tech stack|tools)$/,
  languages:/^(?:idiomas|languages)$/,
  skip:/^(?:contacto?|datos personales|projects|proyectos|certificaciones|certifications|references|referencias|hobbies|intereses|interests|awards|premios|volunteering|voluntariado|links|portfolio|publicaciones|publications)$/
};
const resumeContact=/@|https?:|www\.|(?:linkedin|github)\.com|(?:\d[\s()+.-]*){9}/i;
const resumeMonth='(?:jan|ene|feb|mar|apr|abr|may|jun|jul|aug|ago|sep|oct|nov|dec|dic)[a-z]*\\.?\\s+(?:de\\s+)?|(?:0?[1-9]|1[0-2])[/.]';
const resumeYear=`(?:(?:${resumeMonth}))?(?:19|20)\\d{2}`;
const resumeRange=new RegExp(`\\b${resumeYear}\\s*(?:[-–—]|to|hasta|a)\\s*(?:${resumeYear}|present(?:e)?|now|actualidad|actual|hoy|current)\\b`,'i');
const resumeSeparator=/\s*[|·•]\s*|\s+[-–—]\s+/;
function resumeEntries(lines){
  const entries=[];
  let pending=[],current;
  function add(header,period){
    const parts=header.flatMap(s=>s.split(resumeSeparator)).map(x=>x.trim()).filter(Boolean);
    const [title,...rest]=parts.length===1?parts[0].split(/\s+(?:at|en)\s+(?=\p{Lu})/u):parts;
    current={title:title||'',org:rest.join(' · '),period,detail:''};
    entries.push(current);
  }
  for(const raw of lines){
    const line=raw.replace(/^[-•▪–]\s*/,'');
    if(!line)continue;
    const dates=line.match(resumeRange)||line.match(/^(?:19|20)\d\d$/);
    if(dates){
      const label=line.replace(dates[0],'').replace(/^[ |·(),–—-]+|[ |·(),–—-]+$/g,'');
      if(label&&current&&pending.length){
        current.detail=[current.detail,...pending].join(' ').trim().slice(0,420);pending=[];
      }
      add([...pending,label],dates[0]);
      pending=[];
    }else if(!current||(!current.title&&raw===line)){
      if(current){
        const [title,...org]=line.split(resumeSeparator);
        current.title=title;current.org=org.join(' · ');
      }
      else pending.push(line);
    }else if(raw===line&&line.length<100&&!/[.!?]$/.test(line)&&!current.org&&!current.detail){
      current.org=line;
    }else if(raw===line&&line.length<100&&!/[.!?]$/.test(line)){
      pending.push(line);
    }else{
      current.detail=[current.detail,...pending,line].filter(Boolean).join(' ').slice(0,420);
      pending=[];
    }
  }
  if(pending.length){
    if(current)current.detail=[current.detail,...pending].join(' ').trim().slice(0,420);
    else add(pending.slice(0,2),'');
  }
  return entries.filter(item=>item.title).slice(0,15);
}
export function parseResume(text){
  const sections={header:[],bio:[],experience:[],education:[],skills:[],languages:[],skip:[]};
  let active='header';
  for(const raw of String(text||'').normalize('NFC').slice(0,9000).split(/[\r\n]+/)){
    let line=raw.replace(/^#+\s*/,'').replace(/\*\*/g,'').trim();
    const [start,...rest]=line.split(/[:：]/);
    const heading=start.normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase();
    const key=Object.keys(resumeHeadings).find(k=>resumeHeadings[k].test(heading));
    if(key){active=key;line=rest.join(':').trim()}
    if(line&&!resumeContact.test(line))sections[active].push(line);
  }
  const name=cvDisplayName(text);
  const title=sections.header.slice(0,4).map(s=>s.replace(name,'').replace(/^[ |·—–-]+/,''))
    .find(s=>s.length<90&&/\b(?:manager|developer|engineer|analyst|analista|product|producto|ingenier[oa]|diseñador[a]?|designer|founder|desarrollador[a]?|marketing|sales|ventas|consultant|consultor[a]?|estudiante|student)\b/i.test(s))||'';
  const summary=sections.bio.join(' ').split(/(?<=[.!?])\s+/).slice(0,2).join(' ');
  const bio=summary.length>240?summary.slice(0,239).replace(/\s+\S*$/,'')+'…':summary;
  const list=k=>[...new Set(sections[k].flatMap(s=>s.split(/[,;|•·▪]/)).map(s=>s.replace(/^-\s*/,'').trim())
    .filter(s=>s&&s.length<=42))].slice(0,24);
  const skills=list('skills');
  // If the document has no skills block, extract only named tools, never prose.
  if(!skills.length){
    const tools=['SQL','Python','JavaScript','TypeScript','React','Node.js','Figma','Excel','Power BI','Git','Java','Tableau','BigQuery','Salesforce','HubSpot','Notion','Sketch','PostgreSQL','Docker','AWS'];
    const words=[...sections.header,...sections.bio,...sections.experience,...sections.education].join(' ').toLowerCase().split(/[^a-z0-9.]+/).map(x=>x.replace(/\.$/,'')).join(' ');
    for(const tool of tools)if((' '+words+' ').includes(' '+tool.toLowerCase()+' '))skills.push(tool);
  }
  return {title,bio,experience:resumeEntries(sections.experience),education:resumeEntries(sections.education),
    skills,languages:list('languages')};
}
