import { cvDisplayName } from './3-profile.js';

// Conservative, local extraction. Never use the entire document as a fallback bio.
const resumeHeadings={
  bio:/^(?:about(?: me)?|sobre mi|resumen(?: profesional)?|perfil(?: profesional)?|professional profile|profile|(?:professional |career |executive )?summary|presentacion)$/,
  experience:/^(?:(?:professional |work |relevant |previous )?experience|employment(?: history)?|work history|experiencia(?: laboral| profesional| previa| anterior)?|trayectoria(?: profesional)?)$/,
  education:/^(?:educacion|education(?: and training)?|formacion(?: academica)?|estudios|academic background)$/,
  skills:/^(?:(?:technical |core |key |hard )?skills|herramientas|habilidades(?: tecnicas)?|competencias(?: tecnicas)?|tecnologias|tech stack|tools)$/,
  languages:/^(?:idiomas|languages)$/,
  skip:/^(?:ademas|also|otros(?: datos)?|additional information|informacion adicional|cursos|courses|contacto?|datos personales|projects|proyectos|certificaciones|certifications|references|referencias|hobbies|intereses|interests|awards|premios|volunteering|voluntariado|links|portfolio|publicaciones|publications)$/
};
const resumeContact=/@|https?:|www\.|(?:linkedin|github)\.com|(?:\d[\s()+.-]*){9}/i;
const resumeMonth='(?:jan|ene|feb|mar|apr|abr|may|jun|jul|aug|ago|sep|oct|nov|dec|dic)[a-z]*\\.?\\s+(?:de\\s+)?|(?:0?[1-9]|1[0-2])[/.]';
const resumeYear=`(?:(?:${resumeMonth}))?(?:19|20)\\d{2}`;
const resumeRange=new RegExp(`\\b${resumeYear}\\s*(?:[-–—]|to|hasta|a)\\s*(?:${resumeYear}|present(?:e)?|now|actualidad|actual|hoy|current)\\b`,'i');
const resumeSeparator=/\s*[|·•\t]\s*|\s+[-–—]\s+/;
// Designed résumés often letter-space their headings ("E X P E R I E N C I A"), so compare without spaces.
const resumeCompact=x=>x.normalize('NFD').replace(/[\p{M}\s]/gu,'').toLowerCase();
const resumeKey=x=>Object.keys(resumeHeadings).find(k=>new RegExp(resumeHeadings[k].source.replace(/ /g,'')).test(x));
function resumeHeading(text){
  const label=resumeCompact(text);
  if(!label||label.length>45)return null;
  const key=resumeKey(label);
  if(key)return {key};
  // "Formación e idiomas", "Education & languages"
  for(const m of label.matchAll(/&|and|[ye]/g)){
    const a=resumeKey(label.slice(0,m.index)),b=resumeKey(label.slice(m.index+m[0].length));
    if(a&&b)return {key:a,also:b};
  }
  const letters=text.trim().split(/\s+/);
  return letters.length>3&&letters.filter(x=>x.length===1).length/letters.length>.7?{key:'other'}:null;
}
// A period heads an entry only at the edge of its line; inside a sentence it is prose.
function resumeDates(line){
  const only=line.match(/^(?:19|20)\d\d$/);
  if(only)return only;
  const m=line.match(resumeRange);
  if(!m)return null;
  const before=line.slice(0,m.index).trim(),after=line.slice(m.index+m[0].length).trim();
  if(!before||!/[\p{L}\d]/u.test(after))return m;
  return after.length<=30&&!before.endsWith('(')?m:null;
}
// Keep whole sentences: a cut in the middle of a word reads as a broken import.
function resumeDetail(lines,limit=420){
  let text='';
  for(const {line,bullet} of lines)text+=(text?(bullet||/[.:!?]$/.test(text)?'\n':' '):'')+line.replace(/\s+/g,' ');
  if(text.length<=limit)return text;
  const cut=text.slice(0,limit),end=Math.max(cut.lastIndexOf('\n'),...[...cut.matchAll(/[.!?](?=\s)/g)].map(m=>m.index+1));
  return end>limit/4?cut.slice(0,end).trim():cut.slice(0,limit-1).replace(/\s+\S*$/,'')+'…';
}
function resumeEntries(lines,study=false){
  const entries=[],details=new Map();
  let pending=[],current;
  const keep=list=>details.get(current).push(...list);
  function add(header,period){
    let text=header.filter(Boolean).join(' | '),tag='';
    // "Respondo OWN PRODUCT": a trailing label in capitals describes the entry.
    const caps=text.match(/^(.*\p{Ll}\S*)\s+((?:\p{Lu}[\p{Lu}-]+|·)(?:\s+(?:\p{Lu}[\p{Lu}-]+|·))+)$/u);
    if(caps&&caps[2].length>9){text=caps[1];tag=caps[2][0]+caps[2].slice(1).toLowerCase()}
    const parts=text.split(resumeSeparator).map(x=>x.trim()).filter(Boolean);
    const [title,...rest]=parts.length===1?parts[0].split(/\s+(?:at|en)\s+(?=\p{Lu})/u):parts;
    current={title:title||'',org:[...rest,tag].filter(Boolean).join(' · '),period,detail:''};
    entries.push(current);details.set(current,[]);
  }
  function flush(){
    if(study&&pending.length&&pending.every(x=>resumeSeparator.test(x.line)))for(const x of pending)add([x.line],'');
    else keep(pending);
    pending=[];
  }
  for(const raw of lines){
    const line=raw.replace(/^[-•▪●◦–]\s*/,''),bullet=raw!==line;
    if(!line)continue;
    const dates=resumeDates(line);
    if(dates){
      const label=line.replace(dates[0],'').replace(/\(\s*\)/,'').replace(/^[ \t|·),–—-]+|[ \t|·(,–—-]+$/g,'');
      if(label&&current&&pending.length)flush();
      add([...pending.map(x=>x.line),label],dates[0]);
      pending=[];
    }else if(!current||(!current.title&&!bullet)){
      if(current){
        const [title,...org]=line.split(resumeSeparator);
        current.title=title;current.org=org.join(' · ');
      }
      else pending.push({line,bullet});
    }else if(!bullet&&line.length<100&&!/[.!?]$/.test(line)&&!current.org&&!details.get(current).length){
      current.org=line;
    }else if(!bullet&&line.length<100&&!/[.!?]$/.test(line)){
      pending.push({line,bullet});
    }else{
      keep([...pending,{line,bullet}]);
      pending=[];
    }
  }
  if(pending.length){
    if(current)flush();
    else add(pending.slice(0,2).map(x=>x.line),'');
  }
  for(const item of entries)item.detail=resumeDetail(details.get(item));
  return entries.filter(item=>item.title).slice(0,15);
}
// "Data <tab> SQL, dbt": with a label column, keep the values and rejoin the wrapped lines.
function resumeWords(lines){
  const table=lines.some(s=>/\S\t/.test(s));
  const rows=table?[lines.map(s=>(/^\t/.test(s)?' ':', ')+(s.includes('\t')?s.slice(s.indexOf('\t')+1):s.includes(',')?s:'')).join('')]:lines;
  return [...new Set(rows.flatMap(s=>s.split(/[,;|•·▪\t](?![^()]*\))/)).map(s=>s.replace(/^[-\s]+/,'').replace(/\s+/g,' ').trim())
    .filter(s=>s&&s.length<=42))].slice(0,24);
}
// For a résumé with no recognisable roles: the same text in headings and paragraphs, without the wraps of the file.
export function resumeBlocks(text){
  const blocks=[];
  let open=false;
  for(const raw of String(text||'').normalize('NFC').split(/\r?\n/)){
    const bullet=/^\s*[-•▪●◦]\s+/.test(raw),line=raw.replace(/^\s*[-•▪●◦#]+\s+/,'').replace(/\s+/g,' ').trim();
    if(!line){open=false;continue}
    const heading=line.length<46&&resumeHeading(line.replace(/[:：]$/,''));
    if(heading){
      const spaced=/^\S( \S+)+$/.test(line)&&line.split(' ').filter(x=>x.length===1).length>3;
      blocks.push({heading:spaced?line.replace(/ /g,''):line});open=false;
    }else if(open&&!bullet&&!/[.:!?]$/.test(open)&&open.length>60)open=blocks.at(-1).text+=' '+line;
    else{blocks.push({text:line});open=line}
  }
  return blocks;
}
// Rebuild the lines of a PDF page. A tab marks a wide gap, such as a date on the right or a label column.
export function pdfText(items){
  let out='',end=null,y=0,size=0,start=null;
  const columns=[];
  for(const item of items){
    const x=item.transform?.[4]??0,top=item.transform?.[5]??0;
    if(item.str.trim()){
      const height=item.height||size||10;
      if(end!=null&&!out.endsWith('\n')&&(Math.abs(top-y)>height*.6||x<end-height))out=out.trimEnd()+'\n';
      if(!out||out.endsWith('\n')){
        if(columns.some(c=>Math.abs(c-x)<3))out+='\t';
        // Drawn bullets leave no text behind, only an indent.
        else if(start!=null&&x-start>height*1.1&&x-start<height*3&&!/^[-•▪●◦–]/.test(item.str))out+='• ';
        start=x;
      }
      else if(x-end>height*2.2){out=out.trimEnd()+'\t';columns.push(x)}
      out+=item.str;end=x+item.width;y=top;size=height;
    }else if(item.str&&out&&!/\s$/.test(out))out+=' ';
    if(item.hasEOL&&out&&!out.endsWith('\n'))out=out.trimEnd()+'\n';
  }
  return out;
}
export function parseResume(text){
  const sections={header:[],bio:[],experience:[],education:[],skills:[],languages:[],skip:[],other:[]};
  let active='header',also='';
  const settle=()=>{
    // An unknown heading over dated roles ("What I built in 2026") is still experience.
    if(sections.other.some(resumeDates))sections.experience.push(...sections.other);
    sections.other=[];
  };
  for(const raw of String(text||'').normalize('NFC').slice(0,9000).split(/[\r\n]+/)){
    let line=raw.replace(/^#+\s*/,'').replace(/\*\*/g,'').replace(/^ +| +$/g,'');
    const label=line.match(/^([^:：\t]+)(?:[:：\t]|$)/);
    const heading=label&&resumeHeading(label[1]);
    if(heading&&(heading.key!=='other'||label[0]===line)){
      settle();
      if(heading.key!==also)also=heading.also||(heading.key===active?also:'');
      active=heading.key;line=line.slice(label[0].length).trim();
    }else if(also){
      // Without columns, "Languages Spanish · English" keeps its label on the same line.
      const [first]=line.trim().split(' ',1),key=resumeKey(resumeCompact(first));
      if(key===active||key===also){active=key;line=line.trim().slice(first.length).trim()}
    }
    if(line.trim()&&!resumeContact.test(line))sections[active].push(active==='skills'?line:line.trim());
  }
  settle();
  const name=cvDisplayName(text);
  const title=sections.header.slice(0,4).map(s=>s.replace(name,'').replace(/^[ |·—–-]+/,''))
    .find(s=>s.length<90&&/\b(?:manager|developer|engineer|analyst|analista|product|producto|ingenier[oa]|diseñador[a]?|designer|founder|desarrollador[a]?|marketing|sales|ventas|consultant|consultor[a]?|estudiante|student)\b/i.test(s))||'';
  const sentences=sections.bio.join(' ').split(/(?<=[.!?])\s+/).slice(0,2);
  const summary=sentences.join(' ').length>240?sentences[0]:sentences.join(' ');
  const bio=summary.length>240?summary.slice(0,239).replace(/\s+\S*$/,'')+'…':summary;
  const list=k=>resumeWords(sections[k]);
  const skills=list('skills');
  // If the document has no skills block, extract only named tools, never prose.
  if(!skills.length){
    const tools=['SQL','Python','JavaScript','TypeScript','React','Node.js','Figma','Excel','Power BI','Git','Java','Tableau','BigQuery','Salesforce','HubSpot','Notion','Sketch','PostgreSQL','Docker','AWS'];
    const words=[...sections.header,...sections.bio,...sections.experience,...sections.education].join(' ').toLowerCase().split(/[^a-z0-9.]+/).map(x=>x.replace(/\.$/,'')).join(' ');
    for(const tool of tools)if((' '+words+' ').includes(' '+tool.toLowerCase()+' '))skills.push(tool);
  }
  return {title,bio,experience:resumeEntries(sections.experience),education:resumeEntries(sections.education,true),
    skills,languages:list('languages')};
}
