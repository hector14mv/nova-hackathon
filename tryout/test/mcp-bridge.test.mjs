import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { visibleOpenings, publicOpening } from '../src/app/3-openings.js';
import { SROLES } from '../src/app/2-data.js';
import { localBridge } from '../mcp-bridge.mjs';
import { completedCases } from '../src/app/3-completed.js';
import { startupWork } from '../src/app/1-startup-work.js';

const host='127.0.0.1:18432',browser={origin:'http://'+host};
const owner='91bfedf0-8afb-4988-9766-af0fe2f54cae';
function invoke(handle,body,headers={}){
  const res={writeHead(status){this.status=status},end(payload){this.json=JSON.parse(payload)}};
  handle({method:'POST',headers:{host,'content-type':'application/json','x-tryout-local':'1',...headers},body:JSON.stringify(body)},res);
  return res;
}
test('only visible job previews are projected, with matching IDs in Spanish and English',()=>{
  const es=visibleOpenings('es'),en=visibleOpenings('en');
  assert.ok(es.length>=23);
  assert.deepEqual(es.map(c=>c.id),en.map(c=>c.id));
  assert.deepEqual(es.map(c=>c.id),SROLES.filter(c=>!c.off).map(c=>c.id));
  assert.equal(es.find(c=>c.id==='bcn').location,'Barcelona');
  assert.ok(es.every(c=>c.walkthroughRequired&&c.timeLimitHours===SROLES.find(r=>r.id===c.id).hours&&c.location&&!Object.hasOwn(c,"estimatedHours")&&!Object.hasOwn(c,"problem")&&!Object.hasOwn(c,"title")));
  const sensitive=publicOpening({...SROLES[0],title:'SECRET',task:'SECRET',model:{answer:'SECRET'},guide:'SECRET',resource:'SECRET',mats:['SECRET'],resume:'SECRET'});
  assert.doesNotMatch(JSON.stringify(sensitive),/SECRET/);
  assert.ok(['guide','resource','resume','model','answer','mats'].every(k=>!Object.hasOwn(sensitive,k)));
});
test('local handoffs are role bound, private, expiring and consumed exactly once',()=>{
  let now=0;
  const handler=localBridge({now:()=>now});
  const body={action:'stage',kind:'candidate',draft:{id:'bcn',built:'PRIVATE RESPONSE'}};
  const item=invoke(handler,body);
  assert.equal(item.status,200);
  assert.equal(item.json.expires,900000);
  assert.doesNotMatch(JSON.stringify(item.json),/PRIVATE RESPONSE/);
  const take={action:'take',kind:'candidate',token:item.json.token};
  assert.equal(invoke(handler,take).status,403);
  assert.equal(invoke(handler,take,{origin:'https://another.example'}).status,403);
  assert.equal(invoke(handler,take,{...browser,'x-tryout-local':''}).status,403);
  assert.equal(invoke(handler,take,{...browser,host:'remote.example:18432'}).status,403);
  assert.equal(invoke(handler,{...take,kind:'company'},browser).status,404);
  assert.deepEqual(invoke(handler,take,browser).json.draft,body.draft);
  assert.equal(invoke(handler,take,browser).status,404);
  const second=invoke(handler,body);
  now=900000;
  assert.equal(invoke(handler,{...take,token:second.json.token},browser).status,404);
  assert.equal(invoke(handler,body,browser).status,403);
});
test('published MCP entries are a separate allowlist and removal does not alter built-in roles',()=>{
  const handler=localBridge(),entry={...visibleOpenings()[0],id:'n42',title:'HIDDEN',problem:'HIDDEN',modelAnswer:'HIDDEN',resource:'HIDDEN',cv:'PRIVATE',msgs:['HIDDEN']};
  const sync={action:'sync',owner,openings:[entry]};
  assert.equal(invoke(handler,sync).status,403);
  assert.equal(invoke(handler,{...sync,openings:[visibleOpenings()[0]]},browser).status,400);
  assert.equal(invoke(handler,sync,browser).status,200);
  const catalog=invoke(handler,{action:'catalog'}).json.openings;
  assert.equal(catalog.length,1);assert.equal(catalog[0].id,'n42');
  assert.doesNotMatch(JSON.stringify(catalog),/PRIVATE|HIDDEN/);
  assert.equal(invoke(handler,{...sync,openings:[]},browser).status,200);
  assert.equal(invoke(handler,{action:'catalog'}).json.openings.length,0);
});
test('five completed sample cases have working offline bilingual clips, content and distinct disciplines',()=>{
  const jobs=completedCases.map(s=>SROLES.find(c=>c.id===s.role&&!c.off));
  assert.equal(new Set(jobs.map(c=>c.kind)).size,5);
  for(const sample of completedCases)for(const lang of ['en','es']){
    assert.ok(startupWork[sample.role][0][lang]);
    assert.ok(sample.content[lang]&&sample.lesson[lang]&&sample.tip[lang]&&sample.steps.every(([,line])=>line[lang]));
    const clip=readFileSync(new URL('../src/case-media/'+sample.key+'-'+lang+'.mp4',import.meta.url));
    assert.equal(clip.subarray(4,8).toString(),'ftyp');
    assert.ok(clip.includes('avc1')&&clip.includes('mp4a'));
  }
});

test('material approvals are separate, role-bound, single use and time limited',()=>{
  let now=0;
  const h=localBridge({now:()=>now});
  const stage={action:'stage',kind:'candidate',draft:{id:'bcn'},materials:true};
  const {token,collect}=invoke(h,stage).json;
  const response=invoke(h,{action:'take',kind:'candidate',token},browser).json;
  assert.ok(response.share&&collect&&response.share!==collect);
  assert.equal(response.collect,undefined);
  const read={action:'collect',id:'bcn',collect};
  const send={action:'share',id:'bcn',share:response.share,zip:'UEsDBA=='};
  assert.equal(invoke(h,read,browser).status,403);
  assert.equal(invoke(h,send).status,403);
  assert.equal(invoke(h,{...send,id:'other'},browser).status,404);
  assert.equal(invoke(h,read).json.pending,true);
  assert.equal(invoke(h,send,browser).status,200);
  assert.equal(invoke(h,send,browser).status,404);
  assert.equal(invoke(h,{...read,collect:response.share}).status,404);
  assert.equal(invoke(h,{...read,id:'other'}).status,404);
  assert.equal(invoke(h,read).json.zip,send.zip);
  assert.equal(invoke(h,read).status,404);
  const next=invoke(h,stage).json;
  const grant=invoke(h,{action:'take',kind:'candidate',token:next.token},browser).json;
  now=900000;
  assert.equal(invoke(h,{...send,share:grant.share},browser).status,404);
  assert.equal(invoke(h,{...read,collect:next.collect}).status,404);
});
