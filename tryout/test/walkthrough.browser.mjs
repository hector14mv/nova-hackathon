import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read=path=>readFileSync(new URL('../src/'+path,import.meta.url));
const cv=read('demo/CV-Lucia-Vega.pdf');
const memo=read('demo/Decision-Lucia-Vega.pdf');
const custom=read('case-media/discovery-es.mp4');

// Exercise the presentation from the public controls, with no camera or hosted services.
export async function checkWalkthrough(open){
  const page=await open('#demo');
  const action=k=>'[data-pitch="'+k+'"]:visible';
  const click=k=>page.click(action(k));
  async function visible(selector){
    await page.waitForSelector(selector);
    const box=await page.locator(selector).first().boundingBox();
    assert.ok(box.y>=0&&box.y+box.height<=page.viewportSize().height+1,selector+' must be above the fold');
    assert.equal(await page.locator('.pane:visible').evaluate(e=>e.scrollWidth-e.clientWidth),0);
  }
  const state=()=>page.evaluate(()=>JSON.stringify({...localStorage}));
  const uploaded=async selector=>Buffer.from(await page.locator(selector).evaluate(async el=>
    Array.from(new Uint8Array(await (await fetch(el.src)).arrayBuffer()))));
  const requests=[];
  page.on('request',req=>{if(req.url().includes('/api/'))requests.push(req.url())});
  await page.setViewportSize({width:1366,height:768});
  await page.evaluate(()=>{
    localStorage.setItem('tryout-me',JSON.stringify({name:'Existing profile',id:'existing',registered:true}));
    localStorage.setItem('tryout-simulations',JSON.stringify(['existing']));
    localStorage.setItem('tryout-portfolio',JSON.stringify({private:'before'}));
    localStorage.setItem('tryout-apps',JSON.stringify({other:{done:true}}));
    localStorage.setItem('tryout-v5',JSON.stringify({roles:{},subs:{}}));
    localStorage.setItem('tryout-mcp-listings',JSON.stringify({owner:'local-test'}));
  });
  const before=await state();
  await page.reload();
  await visible(action('sample'));
  assert.doesNotMatch(await page.innerText('body'),/Existing profile/);
  const [pdf]=await Promise.all([page.waitForEvent('download'),click('download')]);
  assert.deepEqual(readFileSync(await pdf.path()),cv);
  const input={name:'CV-Lucia-Vega.pdf',mimeType:'application/pdf'};
  await page.setInputFiles('#pitch-cv',{...input,buffer:Buffer.from('%PDF-other')});
  await page.waitForSelector('#me [role=alert]');
  assert.equal(await page.locator(action('start')).count(),0);
  await page.setInputFiles('#pitch-cv',{...input,buffer:cv});
  await visible(action('start'));
  assert.match(await page.innerText('.pitchPerson'),/Lucía Vega/);
  assert.match(await page.innerText('.pitchMatches'),/SQL/);
  assert.match(await page.innerText('.pitchMatchJob'),/Labhouse/);
  assert.doesNotMatch(await page.innerText('.pitchMatchJob'),/65 %|1\.000|290/);
  await click('start');
  await visible(action('prepare'));
  assert.match(await page.innerText('.pitchExperiment'),/290/);
  await click('prepare');
  await visible(action('send')+':enabled');
  assert.deepEqual(await uploaded('#me .pitch video'),read('case-media/activation-es.mp4'));
  await page.setInputFiles('#pitch-video',{name:'broken.mp4',mimeType:'video/mp4',buffer:Buffer.from('bad')});
  await page.waitForSelector('#me [role=alert]');
  assert.ok(await page.isDisabled(action('send')),'a rejected replacement must not silently submit the sample');
  await page.setInputFiles('#pitch-video',{name:'team.mp4',mimeType:'video/mp4',buffer:custom});
  await page.waitForSelector(action('send')+':enabled');
  assert.match(await page.innerText('.pitchVideoTools'),/team\.mp4/);
  await click('send');await visible(action('review'));await click('review');
  await visible('#co #meet');
  assert.match(await page.innerText('#co .identity'),/Lucía Vega/);
  assert.deepEqual(await uploaded('#co video'),custom,'the company receives the selected video');
  assert.ok(await page.locator('#co video').evaluate(async el=>{await el.play();el.pause();return el.videoWidth>0}));
  const [result]=await Promise.all([page.waitForEvent('download'),page.click('#co [data-download]:not([data-preview])')]);
  assert.deepEqual(readFileSync(await result.path()),memo);
  await page.click('#section-resume');
  assert.match(await page.innerText('#co .resume'),/Faro Lectura/);
  assert.match(await page.innerText('#co .pitchResponse'),/65 %/);
  await page.click('#meet');await visible('#reply');
  await page.fill('#cotxt','Lucía, can we compare the acquisition channels?');
  await page.click('#reply');await visible(action('candidate'));await click('candidate');
  assert.match(await page.innerText('#me .thread'),/acquisition channels/);
  await page.fill('#metxt','I will bring the cohort breakdown.');
  await click('accept');
  assert.match(await page.innerText('#me .thread'),/cohort breakdown/);
  assert.equal(await page.innerText('#me .pitchInbox h1'),'Entrevista aceptada');
  await page.click('.pitchInbox [data-pitch=restart]');
  await visible(action('sample'));
  assert.equal(await state(),before);
  assert.deepEqual(await page.evaluate(()=>indexedDB.databases()),[]);
  assert.deepEqual(requests,[]);
  await page.click('#me [data-lang=en]');
  await page.click('#me .themeSwitch');
  await click('sample');await click('start');
  await page.setInputFiles('#pitch-video',{name:'another.mp4',mimeType:'video/mp4',buffer:custom});
  await page.waitForSelector(action('send')+':enabled');
  await click('send');await click('review');
  assert.deepEqual(await uploaded('#co video'),custom);
  await page.click('#co #meet');await page.click('#co #reply');
  await click('candidate');await click('accept');
  assert.equal(await page.innerText('#me .pitchInbox h1'),'Interview accepted');
  assert.equal(await state(),before);
  assert.deepEqual(requests,[]);
  await page.close();
  console.log('Passed guided CV → work + custom video → company review → invitation and reply, restart and data isolation');
}
