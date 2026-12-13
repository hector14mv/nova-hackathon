// The whole story on the regular platforms, as presented: import a vacancy, generate in the pop-up, approve, apply with a video, invite.
// The job board and the model are scripted. The server, the stream, the recording and the storage are real.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createTryoutServer } from '../dev.mjs';

const posting='https://jobs.ashbyhq.com/prosper-ai/d1f79995-3883-4e3f-8a85-fde5db2dc09e';
const title='Too many transfers at an invented clinic';
let mode='hold',release,aborted=0;
const inputs=[];
const generate=async (input,{emit,signal})=>{
  inputs.push(input);
  emit({type:'stage',stage:'analyze'});emit({type:'stage',stage:'materials'});
  emit({type:'tool',tool:'generate_dataset',ok:true,note:'calls.csv'});
  if(mode==='fail')throw Object.assign(Error('no login'),{code:'no_credentials'});
  await new Promise((resolve,reject)=>{release=resolve;signal.addEventListener('abort',()=>{aborted++;reject(Object.assign(Error('stopped'),{code:'cancelled'}))})});
  return {run:{live:true,model:'test-model',seconds:3,decision:'Fits',trace:[{tool:'generate_dataset',ok:true,note:'calls.csv'}]},
    challenge:{type:'product',co:input.company,role:input.role,title,task:'Reception gets too many transferred calls. Decide what to fix first.',deliver:'A one-page plan.',
      look:['Uses figures','Picks one fix','Names a metric'],qs:['What would you fix first?'],tags:['analytics','ai'],hours:input.timeLimitHours,
      competencies:['Judgement'],mats:[{kind:'doc',name:'notes.md',text:'Invented notes.'}],
      guide:{rubric:[{what:'Metric',weak:'None',strong:'PRIVATE RUBRIC'},{what:'Focus',weak:'None',strong:'Clear'}],answer:'PRIVATE ANSWER',followups:['Why?']}}};
};
const server=createTryoutServer({generate,ai:(_req,res)=>{res.writeHead(501);res.end()}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try{
  const p=await (await browser.newContext({viewport:{width:1366,height:768}})).newPage();
  const errors=[];
  p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/api/job',route=>route.fulfill({json:route.request().postDataJSON().url===posting?
    {co:'Prosper AI',role:'AI Product Manager',place:'Barcelona',src:posting,jd:'AI Product Manager at Prosper AI. Lead deployments of voice agents, analyse calls and agree goals with customers and engineers.'}:
    {jobs:[{role:'AI Engineer',place:'Barcelona',src:'https://jobs.ashbyhq.com/prosper-ai/other'},{role:'AI Product Manager',place:'Barcelona',src:posting}]}}));
  const seen=selector=>p.waitForSelector(selector);
  const fits=async selector=>{const box=await p.locator(selector).boundingBox();assert.ok(box&&box.y>=0&&box.y+box.height<=768,selector+' must be visible without scrolling')};
  await p.goto('http://127.0.0.1:'+server.address().port+'/');
  await p.click('#inco');
  for(const k of ['sampleBusiness','saveBusiness','simulate','close'])await p.click(`[data-join=${k}]`);
  await p.click('#v-new');
  const pick=async()=>{await p.click('#tryCareers');await p.click('.jobscroll button:has-text("AI Product Manager")');await seen('.picked')};
  await pick();await fits('#gen');

  // Cancelling stops the agent and leaves the vacancy as it was.
  await p.click('#gen');await seen('dialog.maker .agentRun .now');
  assert.match(await p.innerText('dialog.maker'),/generate_dataset/);
  assert.equal(await p.locator('#makerPublish').count(),0);
  await p.keyboard.press('Escape');
  await p.waitForSelector('dialog.maker',{state:'detached'});
  assert.ok(await p.isVisible('#gen'));
  await p.waitForTimeout(200);assert.equal(aborted,1,'the server must stop the run');

  // A failure says why and offers the labelled example. It never looks live.
  mode='fail';await p.click('#gen');await p.click('#makerExample');await seen('#makerPublish');
  assert.match(await p.innerText('dialog.maker'),/ejemplo preparado/);
  assert.doesNotMatch(await p.innerText('dialog.maker'),/en directo/);
  await p.click('#makerEdit');assert.match(await p.innerText('#co main'),/ejemplo preparado/);
  await p.click('#redo');

  mode='hold';await p.click('#gen');await seen('dialog.maker .agentRun .now');release();
  await seen('#makerPublish');await fits('#makerPublish');
  assert.equal(await p.innerText('#maker-title'),title);
  assert.match(await p.innerText('dialog.maker'),/Generado en directo/);
  assert.equal(inputs.at(-1).role,'AI Product Manager');
  assert.equal(await p.evaluate(()=>Object.values(JSON.parse(localStorage['tryout-v5']||'{}').roles||{}).length),0,'nothing goes live before approval');
  await p.click('#makerPublish');await p.click('.published [data-go=candidate]');

  await p.setInputFiles('#join-cvfile',fileURLToPath(new URL('../src/demo/CV-Lucia-Vega.pdf',import.meta.url)));
  await p.click('[data-join=continue]:enabled');await p.click('[data-key=hMusic]');
  for(const k of ['save','simulate','close'])await p.click(`[data-join=${k}]`);
  const first=p.locator('.jobResults .listing').first();
  assert.match(await first.innerText(),/Prosper AI\s*Nuevo\s*AI Product Manager/);
  assert.equal(await p.locator('.jobResults .listing:has-text("Prosper AI"):has(b:text-is("AI Product Manager"))').count(),1,'one listing per vacancy');
  await p.click('[data-a=start]');await seen('#me .steps');
  assert.match(await p.innerText('#me main'),new RegExp(title));
  assert.doesNotMatch(await p.locator('#me').innerHTML(),/PRIVATE/);
  await p.click('#visitStep1');await p.click('#ex');assert.ok(await p.isChecked('#attach'));
  // The next step and the job stay in view while the candidate moves through the page.
  await p.click('.guideNav [data-v=sec-mats]');assert.ok(await p.isVisible('#sec-mats .mat'));
  await p.waitForFunction(()=>document.querySelector('#me').scrollTop>0);
  assert.ok(await p.locator('#submit').evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}));
  await p.click('#guide-job summary');assert.match(await p.innerText('#guide-job'),/AI Product Manager/);
  await p.click('#submit:enabled');
  await p.click('[data-a=record]:not([data-v=Screen])');await p.click('#capture-start:enabled');await p.waitForTimeout(1500);await p.click('#capture-stop');
  const hash=async selector=>{await seen(selector);return createHash('sha256').update(Buffer.from(await p.locator(selector).evaluate(async v=>Array.from(new Uint8Array(await (await fetch(v.src)).arrayBuffer()))))).digest('hex')};
  const mine=await hash('#me .stage video');
  await p.click('#next:enabled');assert.match(await p.innerText('#theq'),/What would you fix first/);
  assert.match(await p.innerText('#shares'),/Prosper AI verá tu nombre, tu CV/);await p.fill('#m-say','The transfer rule.');await p.click('#next:enabled');
  await p.click('[data-a=seeAsCompany]');
  assert.equal(await hash('#co .stage video'),mine,'the company must receive the same recording');
  assert.equal(await p.innerText('.identity h1'),'Lucía Vega');
  // The company reads the résumé in the same format as the candidate's own profile.
  await p.click('#section-resume');
  assert.ok(await p.locator('#co .resume .careerTimeline li').count()>1);
  assert.ok(await p.locator('#co .resume .careerChips span').count()>1);
  await p.click('#co #meet');await p.click('#co #reply');
  await p.click('#co #exit');await p.click('#inme');await p.click('#v-mine');await p.click('#tell');
  // A reload keeps the application, the video and the reply.
  await p.click('#me #exit');await p.click('#inco');await p.reload();await p.click('#v-home');
  assert.equal(await hash('#co .stage video'),mine);
  assert.match(await p.innerText('.people'),/Invitación aceptada/);
  assert.deepEqual(errors,[]);
  console.log('Passed import → generation pop-up → approval → new Tryout first → application with video → company → interview');
}finally{await browser.close();server.close();server.closeAllConnections()}
