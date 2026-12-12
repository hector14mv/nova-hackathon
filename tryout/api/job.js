import { load } from 'cheerio';
import { webURL, download, parseCareers } from '../src/careers.js';
// Use fixed provider APIs for known boards, including embedded Careers widgets.
export function boardLink(value) {
  if (typeof value !== 'string' || value.length > 1500) return null;
  const u = URL.parse(value);
  if (!u || u.protocol !== 'https:' || u.port || u.username || u.password) return null;
  const path = u.pathname.replace(/\/$/, '');
  const match = /^\/([a-zA-Z0-9_-]{1,90})\/(?:jobs\/)?([a-zA-Z0-9-]{1,90})(?:\/application|\/apply)?$/.exec(path);
  if (!match) return null;
  const [, board, id] = match;
  const link = {board,id,src:'https://'+u.hostname+'/'+board+'/'+id};
  if (['job-boards.greenhouse.io','boards.greenhouse.io'].includes(u.hostname) && /^\d+$/.test(id)) {
    return {...link,src:u.origin+'/'+board+'/jobs/'+id,provider:'greenhouse',endpoint:'https://boards-api.greenhouse.io/v1/boards/'+board+'/jobs/'+id};
  }
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)) return null;
  if (u.hostname==='jobs.ashbyhq.com') return {...link,provider:'ashby',endpoint:'https://api.ashbyhq.com/posting-api/job-board/'+board};
  if (['jobs.lever.co','jobs.eu.lever.co'].includes(u.hostname)) {
    const host=u.hostname==='jobs.lever.co'?'api.lever.co':'api.eu.lever.co';
    return {...link,provider:'lever',endpoint:'https://'+host+'/v0/postings/'+board+'/'+id+'?mode=json'};
  }
  return null;
}

function plain(value) {
  const input=String(value??'').slice(0,100000).replace(/&lt;/g,'<').replace(/&gt;/g,'>');
  const $=load(input);
  $('style,script').remove();
  $('p,br,li,h1,h2,h3,div').before('\n');
  return $('body').text().replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim();
}
export function normalizeJob(link,data) {
  const {provider,board,id,src}=link;
  let title,location,description,company;
  if(provider==='ashby'){
    const job=data.jobs?.find(j=>j.id===id && j.isListed!==false);
    if(!job)return null;
    title=job.title;location=job.location;description=job.descriptionPlain;company=job.companyName;
  }else if(provider==='greenhouse'){
    if(String(data.id)!==id)return null;
    title=data.title;location=data.location?.name;description=data.content;company=data.company_name;
  }else{
    if(data.id!==id)return null;
    title=data.text;location=data.categories?.location;
    description=[data.descriptionPlain,...(data.lists||[]).flatMap(x=>[x.text,x.content]),data.additionalPlain].join('\n');
  }
  const co=company||(board==='prosper-ai'?'Prosper AI':board.replace(/[-_]/g,' ').replace(/\b\w/g,c=>c.toUpperCase()));
  const jd=plain(description).slice(0,9000);
  if(!plain(title)||jd.length<80)return null;
  return {src,co:plain(co).slice(0,80),role:plain(title).slice(0,160),place:plain(location).slice(0,160),jd};
}

async function json(endpoint,signal,request){
  const res=await request(endpoint,{redirect:'error',signal,headers:{accept:'application/json'}});
  if(!res.ok)return null;
  if(!res.headers.get('content-type')?.includes('application/json')||Number(res.headers.get('content-length'))>6000000)throw Error('response');
  const chunks=[];
  let bytes=0;
  for await(const part of res.body){
    bytes+=part.byteLength;
    if(bytes>6000000)throw Error('size');
    chunks.push(part);
  }
  return JSON.parse(Buffer.concat(chunks).toString());
}
export async function readJob(raw,request=fetch,page=download){
  const signal=AbortSignal.timeout(11000);
  let url=webURL(raw);
  for(let hop=0;url&&hop<5;hop++){
    const link=boardLink(url);
    if(link){
      const data=await json(link.endpoint,signal,request);
      return data&&normalizeJob(link,data);
    }
    const u=new URL(url),board=/^\/([\w-]+)(?:\/embed)?\/?$/.exec(u.pathname)?.[1];
    let endpoint;
    if(board&&u.hostname==='jobs.ashbyhq.com')endpoint='https://api.ashbyhq.com/posting-api/job-board/'+board;
    if(board&&['boards.greenhouse.io','job-boards.greenhouse.io'].includes(u.hostname))endpoint='https://boards-api.greenhouse.io/v1/boards/'+board+'/jobs';
    if(board&&['jobs.lever.co','jobs.eu.lever.co'].includes(u.hostname))endpoint='https://'+(u.hostname==='jobs.lever.co'?'api':'api.eu')+'.lever.co/v0/postings/'+board+'?mode=json';
    if(endpoint){
      const data=await json(endpoint,signal,request);
      const records=data?.jobs||data;
      if(!Array.isArray(records))return null;
      const jobs=[];
      for(const j of records){
        if(!j||j.isListed===false)continue;
        const row={
        role:String(j.title||j.text||'').trim().slice(0,160),place:String(j.location?.name||j.location||j.categories?.location||'').slice(0,120),
        src:webURL(j.jobUrl||j.hostedUrl||(j.absolute_url&&'https://job-boards.greenhouse.io/'+board+'/jobs/'+j.id))
      };
        if(row.role&&row.src)jobs.push(row);
        if(jobs.length>=500)break;
      }
      return jobs.length?{jobs}:null;
    }
    const {html,redirect}=await page(url,signal);
    if(redirect){url=webURL(redirect);continue}
    const result=parseCareers(html,url);
    if(!result?.embedded)return result;
    url=webURL(result.embedded);
  }
  return null;
}
const visitors=new Map();
function withinBudget(ip){
  const now=Date.now();
  let total=0;
  for(const [key,v] of visitors)if(now-v.start>=60000)visitors.delete(key);else total+=v.n;
  const item=visitors.get(ip)||{start:now,n:0};
  if(item.n>=24||total>=120)return false;
  item.n++;visitors.set(ip,item);return true;
}
export default async function handler(req,res) {
  function send(status,data){
    res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});
    res.end(JSON.stringify(data));
  }
  if(req.method!=='POST')return send(405,{});
  if(req.headers.origin&&URL.parse(req.headers.origin)?.host!==req.headers.host)return send(403,{});
  let link;
  try{link=webURL((typeof req.body==='string'?JSON.parse(req.body):req.body)?.url)}catch{}
  if(!link)return send(400,{});
  if(!withinBudget(req.headers['x-real-ip']||req.socket?.remoteAddress))return send(429,{});
  try{const job=await readJob(link);send(job?200:404,job||{})}catch{send(502,{})}
}
