// Deliberately separate the export format from application and profile records.
export const projectLimits={title:140,summary:4000,decision:1800,learning:1200,link:600};
export const projectKinds=['research','software','pitchSales','campaign','uxCase'];
export const projectColors=['mint','gold','lilac','sky','coral'];

export function projectLink(value){
  if(typeof value!=='string'||value.length>projectLimits.link)return '';
  try{
    const url=new URL(value.trim());
    return url.protocol==='https:'&&!url.username&&!url.password&&url.href.length<=projectLimits.link?url.href:'';
  }catch{return ''}
}

export function projectContent(input){
  const kind=projectKinds.includes(input?.kind)?input.kind:'research';
  const color=projectColors.includes(input?.color)?input.color:projectColors[projectKinds.indexOf(kind)];
  const item={kind,color};
  for(const [key,limit] of Object.entries(projectLimits)){
    const value=input?.[key];
    item[key]=typeof value==='string'?value.trim().slice(0,limit):'';
  }
  item.link=projectLink(input?.link);
  return item;
}

// A fresh draft copies editable text only. Source links, files and videos stay with the application.
export function draftProject({kind,title,summary,decision}){
  return projectContent({kind,title,summary,decision});
}

export function readProjects(record,owner){
  if(!owner||record?.owner!==owner||!Array.isArray(record.projects))return [];
  const seen=new Set(),projects=[];
  for(const row of record.projects){
    if(typeof row?.sid!=='string'||!row.sid.endsWith('-'+owner)||seen.has(row.sid))continue;
    const project=projectContent(row.project);
    if(!project.title||!project.summary)continue;
    seen.add(row.sid);
    projects.push({sid:row.sid,project});
  }
  return projects;
}

export function selectedProjects(projects,selected,isSample=()=>false){
  return projects.filter(row=>selected.includes(row.sid)).map(row=>{
    const project=projectContent(row.project);
    if(isSample(row.sid))project.sample=true;
    return project;
  });
}
