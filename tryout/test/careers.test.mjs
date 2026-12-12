import test from 'node:test';
import assert from 'node:assert/strict';
import {webURL,publicIPv4,parseCareers} from '../src/careers.js';
import {readJob,normalizeJob,boardLink} from '../api/job.js';

const url='https://example.org/careers';
const text='Review scheduling performance. Define success metrics and analyse customer feedback. Work with engineering.';
const id='d1f79995-3883-4e3f-8a85-fde5db2dc09e';
const jobUrl='https://jobs.ashbyhq.com/prosper-ai/'+id;
test('careers only accepts public HTTPS names and normalizes relative links',()=>{
  for(const u of ['http://example.org','https://a@example.org','https://example.org:9000','https://127.0.0.1','https://[::1]','https://a.local','file:///tmp','javascript:alert(1)'])assert.equal(webURL(u),null);
  for(const addr of ['::1','127.0.0.1','0.0.0.0','10.1.1.1','172.16.0.1','169.254.1.1','100.64.5.3','192.168.0.1','224.0.0.1'])assert.equal(publicIPv4(addr),false);
  assert.equal(publicIPv4('8.8.8.8'),true);
  assert.equal(webURL('/jobs/developer?utm_source=external#apply',url),'https://example.org/jobs/developer');
});
test('job links are deduplicated and structured postings retain employer and location',()=>{
  const listing=parseCareers('<a href="/jobs/123">Engineer</a><a href="/jobs/123">Engineer</a><a href="/news">News</a>',url);
  assert.equal(listing.jobs.length,1);
  const post={'@type':'JobPosting',title:'Developer',description:'<p>'+text+'</p>',hiringOrganization:{name:'Example',sameAs:'https://example.org'},jobLocation:{address:{addressLocality:'Madrid'}}};
  const item=parseCareers('<script type="application/ld+json">'+JSON.stringify({'@graph':[post]})+'</script>',url);
  assert.equal(item.jd,text);assert.equal(item.co,'Example');assert.equal(item.place,'Madrid');
});
test('embedded Ashby board lists public jobs and can open a selected post',async()=>{
  const request=async endpoint=>{
    assert.equal(endpoint,'https://api.ashbyhq.com/posting-api/job-board/prosper-ai');
    return Response.json({jobs:[{id,jobUrl,title:'Product Manager',descriptionPlain:text},{id:'private',jobUrl,isListed:false}]});
  };
  const page=async()=>({html:'<script src="https://jobs.ashbyhq.com/prosper-ai/embed?version=2"></script>'});
  const result=await readJob(url,request,page);assert.equal(result.jobs.length,1);
  const j=await readJob(result.jobs[0].src,request,page);assert.equal(j.jd,text);assert.equal(j.co,'Prosper AI');
});
test('invalid redirect targets and loops stop before another request',async()=>{
  let calls=0;
  assert.equal(await readJob(url,null,async()=>{calls++;return {redirect:'http://example.org'}}),null);
  assert.equal(calls,1);
  assert.equal(await readJob(url,null,async()=>{calls++;return {redirect:url}}),null);
  assert.equal(calls,6);
});
test('Greenhouse and Lever descriptions are text, provider job IDs must match',()=>{
  const gh=boardLink('https://job-boards.greenhouse.io/acme/jobs/42');
  assert.equal(normalizeJob(gh,{id:42,title:'Job',content:'&lt;p&gt;'+text+'&lt;/p&gt;'}).jd,text);
  assert.equal(normalizeJob(gh,{id:43,title:'Job',content:text}),null);
  const lever=boardLink('https://jobs.eu.lever.co/acme/'+id+'/apply');
  assert.equal(normalizeJob(lever,{id,text:'Job',descriptionPlain:text}).jd,text);
});
