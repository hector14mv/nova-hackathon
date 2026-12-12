// Server-only reader. Resolve once per hop, pin the public address and keep TLS hostname checks.
import { lookup } from 'node:dns/promises';
import { get } from 'node:https';
import { isIP } from 'node:net';
import ipaddr from 'ipaddr.js';
import { load } from 'cheerio';

export function webURL(raw, base) {
  if(typeof raw!=='string'||raw.length>1500||!raw.trim())return null;
  const u=URL.parse(raw,base);
  if(!u||u.protocol!=='https:'||u.port||u.username||u.password||isIP(u.hostname)||
     !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)||/\.(local|internal|localhost|test|invalid)$/i.test(u.hostname))return null;
  u.hash='';
  for(const key of [...u.searchParams.keys()])if(/^(utm_|ref$|source$|tracking)/i.test(key))u.searchParams.delete(key);
  return u.href;
}
export function publicIPv4(ip){
  return isIP(ip)===4 && ipaddr.parse(ip).range()==='unicast';
}
function publicLookup(host,options,cb){
  lookup(host,{family:4,all:true}).then(records=>{
    if(!records.length||!records.every(r=>publicIPv4(r.address)))return cb(Error('not public'));
    if(options.all)cb(null,records);
    else cb(null,records[0].address,4);
  },cb);
}
export function download(url,signal){
  if(!webURL(url))throw Error('url');
  return new Promise((resolve,reject)=>{
    const req=get(url,{agent:false,family:4,lookup:publicLookup,signal,
      headers:{accept:'text/html, application/xhtml+xml','accept-encoding':'identity','user-agent':'Tryout/1.0 (public job listing preview)'}},res=>{
      res.on('error',reject);
      if([301,302,303,307,308].includes(res.statusCode)){
        const redirect=webURL(res.headers.location,url);
        res.destroy();
        return redirect?resolve({redirect}):reject(Error('redirect'));
      }
      if(res.statusCode!==200||!/^text\/html|^application\/xhtml\+xml/i.test(res.headers['content-type']||'')){
        res.destroy();return reject(Error('html'));
      }
      const chunks=[];let total=0;
      res.on('data',part=>{
        total+=part.length;
        if(total>2200000){res.destroy();reject(Error('large'));return}
        chunks.push(part);
      });
      res.on('end',()=>resolve({html:Buffer.concat(chunks).toString()}));
    });
    req.on('error',reject);
  });
}
const clean=(v,n=180)=>String(v||'').replace(/\s+/g,' ').trim().slice(0,n);
const boardHost=/^(jobs\.(eu\.)?lever\.co|jobs\.ashbyhq\.com|(job-)?boards\.greenhouse\.io)$/;
export function parseCareers(html,src){
  const $=load(html),base=new URL(src),jobs=new Map();
  const text=v=>{
    const fragment=load(String(v||'').slice(0,60000));
    fragment('style,script').remove();
    fragment('p,h1,h2,h3,h4,li,br,div').before(' ');
    return clean(fragment('body').text(),9000);
  };
  const name=clean($('meta[property="og:site_name"]').attr('content')||base.hostname.replace(/^(www|jobs|careers)\./,'').split('.')[0],80);
  let embedded=null,detail=null,postings=0;
  function collect(raw,label,place=''){
    const href=webURL(raw,src),role=clean(label);
    if(!href||href===src||role.length<3||jobs.size>=100)return;
    const link=new URL(href);
    if(boardHost.test(link.hostname)&&/^\/[\w-]+(?:\/embed)?\/?$/.test(link.pathname)){
      embedded ||= href;return;
    }
    const jobPath=/(?:^|\/)(?:jobs?|careers?|positions?|openings?|vacantes|ofertas|empleos?|vacancies|stellenangebote)\/(?:[^/?]+)|[?&](?:gh_jid|jobid|jid)=/i;
    const singleSlug=/^(?:jobs|careers)\./i.test(link.hostname)&&/^\/[\w-]{5,}\/?$/.test(link.pathname)&&/engineer|manager|designer|sales|analyst|operaciones|developer|product|account executive/i.test(role);
    if(!jobPath.test(href)&&!singleSlug&&!boardHost.test(link.hostname)&&!link.hostname.endsWith('.myworkdayjobs.com'))return;
    if(/^(?:apply( now)?|view job|ver oferta|postularme|learn more|read more|sign in)$/i.test(role))return;
    if(!jobs.has(href))jobs.set(href,{src:href,role,place:clean(place)});
  }
  function visit(o,depth=0){
    if(!o||typeof o!=='object'||depth>6)return;
    if(Array.isArray(o))return o.slice(0,120).forEach(item=>visit(item,depth+1));
    if([o['@type']].flat().includes('JobPosting')){
      postings++;
      const org=o.hiringOrganization||{},address=[o.jobLocation].flat()[0]?.address;
      const place=clean([...new Set([address?.addressLocality,address?.addressRegion].filter(Boolean))].join(', '));
      const role=clean(o.title),jd=text(o.description);
      if(role&&jd.length>=80)detail={src,co:clean(org.name||name,80),site:webURL(org.sameAs)||'',role,place,jd};
      if(o.url)collect(o.url,role,place);
    }
    if(o.url&&o.name)collect(o.url,o.name);
    for(const k of ['@graph','mainEntity','itemListElement','item'])visit(o[k],depth+1);
  }
  $('script[type="application/ld+json"]').slice(0,80).each((_,e)=>{try{visit(JSON.parse($(e).text()))}catch{}});
  $('iframe[src],script[src]').each((_,el)=>{
    const url=URL.parse($(el).attr('src'),src);
    if(!url)return;
    if(url.hostname==='jobs.ashbyhq.com')collect(url.href,'Ashby');
    if(/^(boards|job-boards)\.greenhouse\.io$/.test(url.hostname)&&url.searchParams.has('for')){
      const token=url.searchParams.get('for');
      if(/^[\w-]+$/.test(token))embedded='https://job-boards.greenhouse.io/'+token;
    }
  });
  $('script,style,svg,noscript,nav,footer,form').remove();
  $('a[href]').slice(0,1500).each((_,e)=>{
    const el=$(e);collect(el.attr('href'),el.find('h2,h3,h4').first().text()||el.attr('aria-label')||el.text());
  });
  if(detail&&postings===1)return detail;
  if(embedded)return {embedded,co:name};
  $('p,h1,h2,h3,h4,li,br,div').before(' ');
  const main=$('main,article,[data-job-description],.job-description').first();
  const role=clean($('h1').first().text()),jd=clean((main.length?main:$('body')).text(),9000);
  if(role&&jd.length>=180&&/(responsibilit|what you.ll|qualifications|requirements|requisitos|funciones|qué harás|about the role|what we.re looking for)/i.test(jd)
    && !/^(?:careers|jobs|open positions|vacantes|trabaja con)/i.test(role))return {src,co:name,role,place:'',jd};
  return jobs.size?{jobs:[...jobs.values()],co:name}:null;
}
