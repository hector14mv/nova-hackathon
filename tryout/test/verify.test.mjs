import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { verifier } from '../api/verify.js';
import network from '../api/network.js';

async function post(handler,body,cookie='',headers={}){
  const res={
    setHeader(name,value){if(name==='Set-Cookie')this.cookie=value},
    writeHead(status){this.status=status},
    end(text){this.data=JSON.parse(text)}
  };
  await handler({body,method:'POST',headers:{host:'example.test','content-type':'application/json',cookie,...headers}},res);
  return res;
}
const env={DIDIT_API_KEY:'unit-test',DIDIT_KYC_WORKFLOW_ID:'user-flow',
  DIDIT_KYB_WORKFLOW_ID:'business-flow',DIDIT_SESSION_SECRET:randomUUID()};
function mock(kind){
  const calls=[];
  const decision={session_id:randomUUID(),session_kind:kind,environment:'sandbox',status:'Approved',
    registry_checks:[{company_name:'Demo Ltd'}],privateDocument:'never return this'};
  const handler=verifier(env,async(url,request)=>{
    calls.push(url);
    if(request.method==='POST')Object.assign(decision,JSON.parse(request.body));
    return {ok:true,json:async()=>({...decision,url:'https://verify.didit.me/session/demo'})};
  });
  return {calls,decision,handler};
}
for(const kind of ['business','user'])test('server binds '+kind+' decisions to workflow, browser and subject',async()=>{
  const {handler,calls,decision}=mock(kind);
  const subject=kind==='user'?'test-user':'Demo Ltd';
  const check={kind,subject,action:'check'};
  const start=await post(handler,{...check,action:'start'});
  assert.equal(start.status,200);
  assert.match(start.cookie,/HttpOnly; SameSite=Strict; Path=\/api\/verify; Max-Age=604800; Secure/);
  const cookie=start.cookie.split(';')[0];
  assert.deepEqual((await post(handler,{...check,status:'Approved',id:decision.session_id})).data.state,'unverified');
  assert.equal((await post(handler,{...check,subject:'different'},cookie)).data.state,'unverified');
  assert.equal((await post(handler,check,cookie+'x')).data.state,'unverified');
  assert.equal((await post(handler,{...check,action:'simulate'},cookie)).data.state,'unverified');
  assert.equal(calls.length,1);
  assert.deepEqual((await post(handler,check,cookie)).data,{mode:'sandbox',state:'approved'});
  assert.equal(calls.at(-1),'https://verification.didit.me/v3/session/'+decision.session_id+'/decision/');
  for(const key of ['workflow_id','vendor_data','session_id','session_kind','environment']){
    const original=decision[key];decision[key]='wrong';
    assert.equal((await post(handler,check,cookie)).status,403);
    decision[key]=original;
  }
  if(kind==='business'){
    decision.registry_checks=[{company_name:'Different'}];
    assert.equal((await post(handler,check,cookie)).data.state,'mismatch');
  }
  decision.status='In Review';
  assert.equal((await post(handler,check,cookie)).data.state,'pending');
  decision.status='Declined';
  assert.equal((await post(handler,check,cookie)).data.state,'declined');
});
test('partial configuration and cross-site actions fail closed',async()=>{
  const body={kind:'user',action:'start',subject:'profile'};
  const handler=verifier({DIDIT_API_KEY:'fixture',TRYOUT_DEMO:'1'});
  assert.equal((await post(handler,body)).status,503);
  assert.equal((await post(handler,body,'',{'sec-fetch-site':'cross-site'})).status,403);
  assert.equal((await post(verifier({}),body)).status,503);
});
test('network shares only approved fields and honors withdrawal',async()=>{
  const token=randomUUID(),reader=randomUUID();
  const profile={name:'Ada',areas:['data'],hobbies:['hArt'],x:'sample',github:'@demo-user',cv:'PRIVATE',applications:['PRIVATE'],marks:['PRIVATE'],verified:true};
  await post(network,{token,action:'publish',profile});
  const list=async token=>(await post(network,{token,action:'list'})).data.cards;
  assert.equal((await list(token)).length,0);
  const [card]=await list(reader);
  assert.equal(card.name,'Ada');
  assert.equal(card.github,'demo-user');
  assert.doesNotMatch(JSON.stringify(card),/PRIVATE|verified/);
  await post(network,{token:reader,action:'remove'});
  assert.equal((await list(reader)).length,1);
  await post(network,{token,action:'remove'});
  assert.equal((await list(reader)).length,0);
});
