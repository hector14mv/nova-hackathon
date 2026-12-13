import { checkScreenRecording } from './screen.browser.mjs';
import assert from 'node:assert/strict';
import { zip } from '../src/engine.js';
import { readFileSync } from 'node:fs';

const read=path=>readFileSync(new URL('../src/'+path,import.meta.url));
const cv=read('demo/CV-Lucia-Vega.pdf');
const memo=read('demo/Decision-Prosper-es.pdf');
const custom=read('case-media/discovery-es.mp4');

function docxProfile(){
  const body=['Alex Alba','AI Product Manager','SQL, analytics, voice, health, experiments']
    .map(line=>`<w:p><w:r><w:t>${line}</w:t></w:r></w:p>`).join('');
  const buffer=Buffer.from(zip([{
    path:'word/document.xml',
    text:`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`
  }]));
  return {name:'profile.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer};
}

// Exercise the presentation from the public controls, with no camera or hosted services.
export async function checkWalkthrough(open){
  const page=await open('#demo');
  // A recorded stream stands in for the server here. test/live.browser.mjs runs the real agent.
  let live=true;
  const generated={title:'¿Llevamos la voz a otra sede?',task:'Una clínica inventada prueba recordatorios de cita por voz. El lunes decide si amplía.',
    deliver:'Una página con una métrica y un criterio de parada.',look:['Separa tipos de visita','Mide la carga de recepción','Acota la prueba'],
    qs:['¿Ampliarías el piloto el lunes? Usa dos cifras.'],tags:['analytics','ai','voice','health','experiments','sql'],type:'product',mats:[],hours:2,
    competencies:['Criterio con datos'],guide:{rubric:[],answer:'PRIVATE GUIDE',followups:['¿Qué umbral pondrías?']}};
  const stream=[{type:'stage',stage:'analyze'},{type:'stage',stage:'validate'},{type:'tool',tool:'validate_challenge',ok:true,note:'OK'},
    {type:'result',challenge:generated,run:{live:true,model:'test-model',seconds:3,decision:'Fits the role',trace:[{tool:'validate_challenge',ok:true,note:'OK'}]}}];
  await page.route('**/api/generate-tryout',async route=>{
    await new Promise(resolve=>setTimeout(resolve,300));
    await (live?route.fulfill({contentType:'application/x-ndjson',body:stream.map(x=>JSON.stringify(x)+'\n').join('')}):
      route.fulfill({status:503,json:{error:'no_credentials'}})).catch(()=>{});
  });
  const action=k=>'[data-pitch="'+k+'"]:visible';
  const click=k=>page.click(action(k));
  async function visible(selector){
    await page.waitForSelector(selector);
    const box=await page.locator(selector).first().boundingBox();
    assert.ok(box.y>=0&&box.y+box.height<=page.viewportSize().height+1,selector+' must be above the fold');
    assert.equal(await page.locator('.pane:visible').evaluate(e=>e.scrollWidth-e.clientWidth),0);
  }
  async function launch(){
    await visible(action('generate'));
    assert.match(await page.innerText('.pitchBrief'),/Prosper AI[\s\S]*AI Product Manager/);
    await click('generate');
    await page.waitForSelector('.pitchBuild [role=status]');
    assert.equal(await page.locator(action('publish')).count(),0);
    await visible(action('publish'));
    assert.match(await page.innerText('.pitchBuild'),/recordatorio|reminder/);
    assert.equal(await page.locator('.agentNote').count(),live?0:1,'a prepared example must say so');
    assert.equal(await page.locator('.pitchBuild .agentProof').count(),live?2:0);
    assert.equal((await page.innerText('.pitchBuild')).includes(generated.title),live);
    await click('publish');
  }
  const state=()=>page.evaluate(()=>JSON.stringify({...localStorage}));
  const uploaded=async selector=>Buffer.from(await page.locator(selector).evaluate(async el=>
    Array.from(new Uint8Array(await (await fetch(el.src)).arrayBuffer()))));
  const requests=[];
  // Generation is the only call, and it never carries the résumé.
  page.on('request',req=>{
    if(!req.url().includes('/api/')&&!req.url().startsWith('https:'))return;
    if(!req.url().endsWith('/api/generate-tryout'))return requests.push(req.url());
    const body=req.postDataJSON();
    assert.deepEqual(Object.keys(body).sort(),['company','jobDescription','language','role','scenario','timeLimitHours']);
    assert.doesNotMatch(JSON.stringify(body),/Luc[ií]a|Alex Alba|Faro Lectura/);
  });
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
  await launch();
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
  assert.equal(await page.inputValue('#pitch-name'),'Lucía Vega');
  assert.match(await page.innerText('.pitchMatches'),/SQL/);
  assert.match(await page.innerText('.pitchMatchJob'),/Prosper AI/);
  assert.doesNotMatch(await page.innerText('.pitchMatchJob'),/65 %|1\.000|290/);
  await click('start');
  await visible(action('prepare'));
  assert.match(await page.innerText('.pitchExperiment'),/32 \/ 200/);
  assert.equal(await page.innerText('.pitchExperiment h1'),generated.title,'the candidate gets the published draft');
  assert.doesNotMatch(await page.innerText('#me'),/PRIVATE GUIDE/);
  await click('prepare');
  await visible(action('send')+':enabled');
  assert.deepEqual(await uploaded('#me .pitch video'),read('case-media/prosper-es.mp4'));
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
  assert.match(await page.innerText('#co .pitchResponse'),/dieciséis/);
  await page.click('#meet');await visible('#reply');
  await page.fill('#cotxt','Lucía, can we compare the acquisition channels?');
  await page.click('#reply');await visible(action('candidate'));await click('candidate');
  assert.match(await page.innerText('#me .thread'),/acquisition channels/);
  await page.fill('#metxt','I will bring the cohort breakdown.');
  await click('accept');
  assert.match(await page.innerText('#me .thread'),/cohort breakdown/);
  assert.equal(await page.innerText('#me .pitchInbox h1'),'Entrevista aceptada');
  await page.click('.pitchInbox [data-pitch=restart]');
  live=false;
  await launch();
  await visible(action('sample'));
  assert.equal(await state(),before);
  assert.deepEqual(await page.evaluate(()=>indexedDB.databases()),[]);
  assert.deepEqual(requests,[]);
  await page.click('#me [data-lang=en]');
  await page.click('#me .themeSwitch');
  const own=docxProfile();
  await page.setInputFiles('#pitch-cv',own);
  await visible(action('start'));
  assert.equal(await page.inputValue('#pitch-name'),'Alex Alba');
  assert.match(await page.innerText('.pitchMatches'),/100% match/);
  await click('start');
  await checkScreenRecording(page);
  await page.setInputFiles('#pitch-video',{name:'another.mp4',mimeType:'video/mp4',buffer:custom});
  await page.waitForSelector(action('send')+':enabled');
  await click('send');await click('review');
  assert.deepEqual(await uploaded('#co video'),custom);
  await page.click('#section-resume');
  assert.match(await page.innerText('#co .resume'),/Alex Alba/);
  const [cvDownload]=await Promise.all([page.waitForEvent('download'),click('download')]);
  assert.deepEqual(readFileSync(await cvDownload.path()),own.buffer);
  await page.click('#co #meet');await page.click('#co #reply');
  await click('candidate');await click('accept');
  assert.equal(await page.innerText('#me .pitchInbox h1'),'Interview accepted');
  assert.equal(await state(),before);
  assert.deepEqual(requests,[]);
  await click('restart');
  await launch();
  const document=await page.context().browser().newPage();
  await document.setContent('<h1>Alex Alba</h1><p>AI Product Manager</p><p>SQL, voice, health, experiments</p>');
  const buffer=await document.pdf();
  await document.close();
  await page.setInputFiles('#pitch-cv',{...input,buffer});
  await visible(action('start'));
  assert.equal(await page.inputValue('#pitch-name'),'Alex Alba');
  assert.match(await page.innerText('.pitchMatches'),/83%/);
  assert.equal(await state(),before);
  assert.deepEqual(requests,[]);
  await page.close();
  console.log('Passed guided CV → work + custom video → company review → invitation and reply, restart and data isolation');
}
