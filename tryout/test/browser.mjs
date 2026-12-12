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
  await p.goto(base+hash);
  return p;
}
try{
  const p=await open('#both');
  const click=async selector=>p.locator(selector).first().click();
  assert.equal(await p.innerText('#co #v-home .badge'),'100');
  await click('#co #v-new');
  await p.locator('[data-a=exj]').filter({hasText:'Prosper'}).click();
  await click('#ready');
  assert.match(await p.inputValue('#e-manswer'),/insurance|seguro/);
  await click('#pub');
  assert.equal(await p.locator('#co #mok').isEnabled(),true,'publishing waits for the model answer to be approved');
  await click('#mok');await click('#pub');
  await click('[data-a=pick]:has(em)');
  assert.equal(await p.locator('#me .mat').count(),0);
  await click('[data-a=start]');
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
  await q.click('#pub');
  await q.goto(base+'#candidate');
  await q.click('.filterpanel summary');
  for(const [key,value] of Object.entries({sector:'consumer',office:'Bilbao',kind:'campaign',type:'growth',city:'Bilbao'})){
    await q.selectOption('#filter-'+key,value);
  }
  await q.check('#near');
  assert.equal(await q.locator('.listing').count(),1);
  assert.doesNotMatch(await q.innerText('#det'),/Hidden brief/);
  await q.click('[data-a=start]');
  assert.match(await q.innerText('#me main'),/Hidden brief/);
  await q.fill('#m-built','Plan');await q.click('#submit');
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
  const [pdf]=await Promise.all([q.waitForEvent('download'),q.click('#me [data-download]')]);
  assert.equal(pdf.suggestedFilename(),'plan.pdf');
  console.log('Passed draft import, discovery, PDF and required per-question videos');

  const linkRole={...draft,format:'webLink',policy:'bothVideo',qs:[]};
  const r=await open('#company?draft='+encodeURIComponent(JSON.stringify(linkRole)));
  await r.click('#pub');
  await r.goto(base+'#candidate');
  await r.click('[data-a=start]');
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
  console.log('Passed invalid video and external demo link checks');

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
