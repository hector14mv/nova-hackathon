// Real agent, real server, real browser: the guided demo from generation to the accepted interview.
// Costs one live run, so it is separate from the normal suite. Run npm run test:live. Optional: SHOTS=<folder> saves screenshots.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createTryoutServer } from '../dev.mjs';

const server=createTryoutServer({env:{}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({channel:'chrome'});
const page=await browser.newPage({viewport:{width:1366,height:768}});
const errors=[],sent=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('request',r=>{if(r.url().includes('/api/'))sent.push([new URL(r.url()).pathname,r.postData()||''])});
const shot=name=>process.env.SHOTS&&page.screenshot({path:process.env.SHOTS+'/'+name+'.png'});
const action=k=>'[data-pitch="'+k+'"]:visible';
try{
  await page.goto(base+'#demo');
  await shot('1-brief');
  await page.click(action('generate'));
  await page.waitForSelector('.agentRun .now');
  const seen=new Set();
  while(!await page.locator(action('publish')).count()){
    for(const label of await page.locator('.agentRun .now').allInnerTexts().catch(()=>[]))if(!seen.has(label)){seen.add(label);await shot('2-progress-'+seen.size)}
    await page.waitForTimeout(250);
  }
  await shot('3-draft');
  assert.equal(await page.locator('.agentNote').count(),0,'the draft must come from the live agent: '+await page.locator('.agentNote').allInnerTexts());
  assert.ok(seen.size>=4,[...seen].join());
  const title=await page.innerText('.pitchBuild h2');
  console.log('Live draft:',title,'·',await page.innerText('.agentProof summary >> nth=0'));
  const publish=await page.locator(action('publish')).boundingBox();
  assert.ok(publish.y+publish.height<=768,'publish must stay above the fold, found '+publish.y);
  await page.click(action('publish'));
  await page.setInputFiles('#pitch-cv',fileURLToPath(new URL('../src/demo/CV-Lucia-Vega.pdf',import.meta.url)));
  await page.waitForSelector(action('start'));
  console.log('Match:',(await page.innerText('.pitchMatches')).replace(/\s+/g,' '));
  await shot('4-match');
  await page.click(action('start'));await page.waitForSelector(action('prepare'));
  assert.equal(await page.innerText('.pitchExperiment h1'),title,'the candidate receives the generated challenge');
  assert.match(await page.innerText('.pitchExperiment'),/32 \/ 200/);
  await shot('5-work');
  await page.click(action('prepare'));await page.click(action('send')+':enabled');
  await page.click(action('review'));await page.waitForSelector('#co #meet');
  await shot('6-review');
  await page.click('#co #meet');await page.click('#co #reply');
  await page.click(action('candidate'));await page.click(action('accept'));
  assert.equal(await page.innerText('#me .pitchInbox h1'),'Entrevista aceptada');
  await shot('7-accepted');
  assert.deepEqual(sent.map(x=>x[0]),['/api/generate-tryout']);
  assert.doesNotMatch(sent[0][1],/Luc[ií]a|Faro Lectura/);
  assert.deepEqual(errors,[]);
  console.log('Passed live generation → publish → CV → submission → invitation → acceptance');
}finally{await browser.close();server.close();server.closeAllConnections()}
