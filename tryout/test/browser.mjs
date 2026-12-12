// Run against the built HTML, with no external requests or access to a physical camera.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../public/index.html',import.meta.url));
const browser = await chromium.launch({channel:'chrome', args:[
  '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'
]});
const base='http://127.0.0.1:18432/';
const errors=[];
async function open(hash=''){
  const p=await browser.newPage({viewport:{width:1440,height:900}});
  p.setDefaultTimeout(7500);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>route.request().url().startsWith(base)
    ?route.fulfill({contentType:'text/html',body:html}):route.abort());
  await p.route('**/api/verify',route=>route.fulfill({json:{mode:'demo'}}));
  await p.route('**/api/network',route=>route.fulfill({json:{cards:[]}}));
  await p.goto(base+hash);
  return p;
}
async function publish(p){
  await p.click('#pub');
  await p.click('#co [data-join=sampleBusiness]');
  await p.click('#co [data-join=saveBusiness]');
  await p.click('#co [data-join=close]');
  await p.click('#pub');
  await p.click('#co [data-join=simulate]');
  await p.click('#co [data-join=close]');
  await p.click('#pub');
  await p.waitForSelector('#co .rows');
}
async function apply(p){
  await p.click('[data-a=start]');
  await p.click('#me [data-join=continue]');
  await p.waitForSelector('#me [role=alert]');
  await p.click('#me [data-join=sampleCV]');
  await p.click('#me [data-join=continue]');
  await p.click('[data-key=hMusic]');
  await p.fill('#join-x','https://invalid.example/bad');
  await p.click('#me [data-join=save]');
  await p.waitForSelector('#me [role=alert]');
  await p.fill('#join-x','@fake_handle');
  assert.equal(await p.inputValue('#join-name'),'Noa Prieto');
  await p.fill('#join-github','https://github.com/demo-user');
  await p.fill('#join-linkedin','https://www.linkedin.com/in/demo-example/');
  await p.click('#me [data-join=save]');
  await p.click('#me [data-join=close]');
  await p.click('[data-a=start]');
  await p.waitForSelector('#me [data-join=simulate]');
  assert.equal(await p.locator('#me .mat').count(),0);
  assert.equal(await p.evaluate(()=>Object.values(JSON.parse(localStorage['tryout-apps'])).some(a=>a.end)),false);
  await p.click('#me [data-join=simulate]');
  await p.click('#me [data-join=close]');
  await p.click('[data-a=start]');
  await p.waitForSelector('#m-built');
}
try{
  const p=await open('#both');
  const click=async selector=>p.locator(selector).first().click();
  assert.equal(await p.innerText('#co #v-home .badge'),'4');
  await click('#co #v-new');
  await p.locator('[data-a=exj]').filter({hasText:'Prosper'}).click();
  await click('#ready');await publish(p);
  await click('[data-a=pick]:has(em)');
  assert.equal(await p.locator('#me .mat').count(),0);
  await apply(p);
  assert.ok(await p.locator('#me .mat').count());
  await click('#ex');
  await p.waitForSelector('#removefile');
  await click('#submit');
  await p.fill('#m-say','Written notes are not a video.');
  assert.ok(await p.isDisabled('#next'));
  await click('#record');await click('#capture-cancel');
  assert.equal(await p.locator('dialog').count(),0);
  await click('#record');await click('#capture-start');
  await p.waitForTimeout(1200);
  await click('#capture-stop');
  await p.waitForSelector('#next:enabled');
  for(const s of ['#next','#sim','#next','#sim','#next','[data-a=openm]','[data-a=subs]'])await click(s);
  assert.ok(await p.locator('#co video').evaluate(async el=>{await el.play();return el.videoWidth>0}));
  const bytes=await p.locator('#co video').evaluate(async el=>Array.from(new Uint8Array(await (await fetch(el.src)).arrayBuffer())));
  await click('#section-project');
  const [file]=await Promise.all([p.waitForEvent('download'),click('#co [data-download]')]);
  assert.equal(file.suggestedFilename(),'tryout.zip');
  await click('#contact');await p.fill('#cotxt','Can you share your reasoning?');await click('#reply');
  await p.fill('#metxt','I compared both cohorts.');await click('#tell');
  assert.match(await p.innerText('#co .thread'),/both cohorts/);
  assert.doesNotMatch(await p.innerText('#co .thread'),/Noa/);
  await click('#meet');await click('#reply');await click('#tell');
  await p.fill('#cotxt','See you on Monday');await click('#say');
  assert.match(await p.innerText('#me .thread'),/Monday/);
  await p.reload();await p.selectOption('#job','prosper');
  assert.ok(await p.locator('#co video').evaluate(async el=>{await el.play();return el.videoWidth>0}));
  await p.selectOption('#job','bcn');
  await p.fill('#person-query','Soler');
  assert.equal(await p.locator('.people button').count(),1);
  await click('#section-rating');await click('#mk01');await p.selectOption('#person-status','unrated');
  assert.equal(await p.locator('.people button').count(),0);
  console.log('Passed recording, playback, ZIP, messaging, résumé privacy and review filters');

  const draft={co:'Example',role:'Growth lead',title:'Launch',task:'Create a plan',place:'Bilbao',
    type:'growth',kind:'campaign',sector:'consumer',format:'pdfFile',policy:'uploadOnly',
    answers:'videoReply',deadline:'shortWindow',qs:['Why?'],look:['Metrics'],resource:'Hidden brief'};
  const q=await open('#company?draft='+encodeURIComponent(JSON.stringify(draft)));
  assert.equal(await q.inputValue('#e-role'),draft.role);
  assert.equal(q.url(),base+'#company');
  await publish(q);
  await q.goto(base+'#candidate');
  await q.click('.filterpanel summary');
  for(const [key,value] of Object.entries({sector:'consumer',office:'Bilbao',kind:'campaign',type:'growth',city:'Bilbao'})){
    await q.selectOption('#filter-'+key,value);
  }
  await q.check('#near');
  assert.equal(await q.locator('.listing').count(),1);
  assert.doesNotMatch(await q.innerText('#det'),/Hidden brief/);
  await apply(q);
  assert.match(await q.innerText('#me main'),/Hidden brief/);
  await q.fill('#m-gtmAudience','Hiring teams');await q.fill('#m-gtmChannel','Email');await q.fill('#m-gtmMetric','3 trials');await q.fill('#m-built','Plan');await q.click('#submit');
  assert.equal(await q.locator('#m-link').count(),0);
  await q.setInputFiles('#artifact',{name:'bad.pdf',mimeType:'application/pdf',buffer:Buffer.from('bad')});
  await q.waitForSelector('#me [role=alert]');
  await q.setInputFiles('#artifact',{name:'plan.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.6\n%%EOF')});
  await q.waitForSelector('#removefile');await q.click('#submit');
  const upload=async()=>{
    await q.setInputFiles('#up',{name:'demo.webm',mimeType:'video/webm',buffer:Buffer.from(bytes)});
    await q.waitForSelector('#next:enabled');
  };
  for(let i=0;i<2;i++){
    assert.ok(await q.isDisabled('#next'));
    assert.equal(await q.locator('#record').count(),0);
    await upload();await q.click('#next');
  }
  await q.click('[data-a=openm]');
  assert.match(await q.innerText('#det .workFields'),/3 trials/);
  const [pdf]=await Promise.all([q.waitForEvent('download'),q.click('#me [data-download]:not([data-preview])')]);
  assert.equal(pdf.suggestedFilename(),'plan.pdf');
  console.log('Passed draft import, discovery, PDF and required per-question videos');

  await q.click('#v-net');
  assert.equal(await q.locator('.work, .thread, [data-download]').count(),0);
  assert.match(await q.innerText('.memberGrid'),/Música/);
  await q.click('#v-prof');
  assert.equal(await q.getAttribute('.socialIcon:first-child','href'),'https://x.com/fake_handle');
  assert.equal(await q.getAttribute('.socialIcon:nth-child(2)','href'),'https://www.linkedin.com/in/demo-example');
  assert.equal(await q.getAttribute('.socialIcon:last-child','href'),'https://github.com/demo-user');
  await q.click('#editCard');
  assert.equal(await q.inputValue('#join-github'),'demo-user');
  await q.click('[data-join=close]');
  const linkRole={...draft,type:'eng',kind:'software',format:'webLink',policy:'bothVideo',qs:[]};
  const r=await open('#company?draft='+encodeURIComponent(JSON.stringify(linkRole)));
  await publish(r);
  await r.goto(base+'#candidate');
  await apply(r);
  await r.fill('#m-demo','https://demo.example.org/');
  await r.fill('#m-codeSteps','Run the tests');
  await r.fill('#m-codeChoice','Use a queue');
  await r.fill('#m-built','A demo');
  await r.fill('#m-link','javascript:void(0)');
  await r.click('#submit');
  await r.waitForSelector('#me [role=alert]');
  await r.fill('#m-link','https://example.org/demo');
  await r.click('#submit');
  await r.setInputFiles('#up',{name:'broken.mp4',mimeType:'video/mp4',buffer:Buffer.from('bad')});
  await r.waitForSelector('#me [role=alert]');
  assert.ok(await r.isDisabled('#next'));
  await r.setInputFiles('#up',{name:'demo.webm',mimeType:'video/webm',buffer:Buffer.from(bytes)});
  await r.click('#next');
  await r.click('[data-a=openm]');
  assert.equal(await r.getAttribute('.openwork','href'),'https://example.org/demo');
  await r.goto(base+'#company');
  await r.click('[data-a=subs]');
  await r.click('#section-project');
  assert.match(await r.innerText('#co .workFields'),/Use a queue/);
  assert.equal(await r.getAttribute('#co .openwork:last-of-type >> nth=1','href'),'https://demo.example.org/');
  console.log('Passed invalid video and external demo link checks');

  // Mock only provider decisions. Never open Didit or use real identity data.
  const sandbox=await browser.newPage({viewport:{width:390,height:844}});
  sandbox.setDefaultTimeout(5000);
  sandbox.on('pageerror',e=>errors.push(e.message));
  let decision='unverified';
  await sandbox.route('**/*',route=>{
    const req=route.request();
    if(req.url()===base+'api/verify'){
      const json={mode:'sandbox'};
      if(req.method()==='POST'){
        const data=req.postDataJSON();
        assert.equal(data.kind,'user');
        assert.equal(Object.keys(data).sort().join(','),'action,kind,subject');
        json.state=data.action==='start'?'pending':decision;
        if(data.action==='start')json.url='https://verify.didit.me/session/mock';
      }
      return route.fulfill({json});
    }
    return req.url().startsWith(base)?route.fulfill({contentType:'text/html',body:html}):route.abort();
  });
  await sandbox.goto(base);
  await sandbox.click('#inme');
  assert.equal(await sandbox.locator('#me').evaluate(e=>e.scrollWidth-e.clientWidth),0);
  await sandbox.setInputFiles('#join-cvfile',{name:'cv.txt',mimeType:'text/plain',buffer:Buffer.from('Ángela Ruiz Martín\nSQL product manager RESUME_PRIVATE')});
  await sandbox.click('[data-join=continue]');
  assert.equal(await sandbox.inputValue('#join-name'),'Ángela Ruiz Martín');
  await sandbox.fill('#join-name','Example Person');
  await sandbox.click('[data-join=back]');
  await sandbox.click('[data-join=continue]');
  assert.equal(await sandbox.inputValue('#join-name'),'Example Person');
  await sandbox.click('[data-key=hTravel]');
  await sandbox.click('[data-join=save]');
  await sandbox.waitForSelector('[data-join=start]');
  assert.equal(await sandbox.locator('[data-join=simulate]').count(),0);
  assert.equal(await sandbox.evaluate(()=>JSON.stringify(localStorage).includes('RESUME_PRIVATE')),false);
  await sandbox.click('[data-join=start]');
  await sandbox.waitForSelector('a.provider');
  decision='declined';
  await sandbox.click('[data-join=check]');
  await sandbox.waitForSelector('[data-join=start]');
  await sandbox.click('[data-join=close]');
  await sandbox.click('#fbcn');await sandbox.click('[data-a=start]');
  await sandbox.waitForSelector('[data-join=check]');
  assert.equal(await sandbox.locator('#m-built').count(),0);
  decision='approved';
  await sandbox.click('[data-join=check]');
  await sandbox.waitForSelector('[data-join=check]',{state:'detached'});
  await sandbox.click('[data-join=close]');
  await sandbox.click('[data-a=start]');
  await sandbox.click('#ex');
  await sandbox.waitForSelector('#removefile');
  decision='declined';
  await sandbox.click('#submit');
  await sandbox.waitForSelector('[data-join=check]');
  assert.equal(await sandbox.locator('#record').count(),0);
  console.log('Passed sandbox approval, denial, private CV and decision recheck');

  for(const route of ['company','candidate','home']){
    const m=await open('#'+route);
    await m.setViewportSize({width:390,height:844});
    for(const lang of ['es','en'])for(const theme of ['dark','light']){
      if(await m.getAttribute('html','lang')!==lang)await m.click('[data-lang='+lang+']:visible');
      if(await m.getAttribute('html','data-theme')!==theme)await m.click('.themeSwitch:visible');
      await m.reload();
      assert.equal(await m.getAttribute('html','data-theme'),theme);
      assert.equal(await m.getAttribute('html','lang'),lang);
      assert.equal(await m.locator('.pane:visible').evaluate(e=>e.scrollWidth-e.clientWidth),0);
    }
  }
  assert.deepEqual(errors,[]);
  console.log('Passed mobile ES/EN, dark/light and browser error checks');
}finally{await browser.close()}
