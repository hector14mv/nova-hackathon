// Run against the built HTML, with no external requests or access to a physical camera.
import { createNetwork } from '../api/network.js';
import { checkPortfolio } from './portfolio.browser.mjs';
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
  const catalog=await open('#candidate');
  const marks=await catalog.locator('.jobResults .listing').evaluateAll(async cards=>Promise.all(cards.map(async card=>{
    const mark=card.querySelector('.companyMark');
    if(mark instanceof HTMLImageElement){
      await mark.decode();
      if(!mark.src.startsWith('data:image/png;base64,')||!mark.naturalWidth)throw Error('Missing local logo');
    }
    const name=card.querySelector('.byline').textContent;
    return {id:card.id,brand:mark?.dataset.brand,company:name.toLowerCase().replace(/[^a-z0-9]/g,'')};
  })));
  assert.ok(marks.length>=23);
  assert.ok(new Set(marks.map(m=>m.brand)).size>=13);
  for(const {id,brand,company} of marks){
    assert.equal(brand,company,id);
    await catalog.click('#'+id);
    assert.equal(await catalog.getAttribute('#det .companyMark','data-brand'),brand);
    assert.ok(await catalog.isVisible('#det .unofficial'));
  }
  await catalog.click('#scope-1');
  for(const width of [1440,1024,885]){
    await catalog.setViewportSize({width,height:768});
    await catalog.locator('#me').evaluate(pane=>pane.scrollTop=pane.scrollHeight);
    await catalog.waitForFunction(()=>{
      const head=document.querySelector('.exploreHeader').getBoundingClientRect();
      const card=document.querySelector('.jobRow').getBoundingClientRect();
      return Math.abs(head.top)<1&&Math.abs(head.bottom-card.top)<1;
    });
    assert.ok(await catalog.isVisible('#filter-office'));
    assert.equal(await catalog.locator('#me').evaluate(e=>e.scrollWidth-e.clientWidth),0);
    await catalog.click('#filter-toggle');
    assert.equal(await catalog.isVisible('#filter-office'),false);
    await catalog.click('#filter-toggle');
    assert.equal(await catalog.isVisible('#filter-office'),true);
  }
  await catalog.click('#list-save-bcn');
  await catalog.click('#scope-2');
  assert.equal(await catalog.getAttribute('.listing .companyMark','data-brand'),'prosperai');
  await catalog.click('#scope-0');
  assert.ok(await catalog.isVisible('#filter-office'));
  await catalog.close();
  console.log('Passed pinned desktop controls, open filters and local logos for every listing and detail');

  const importing=await open('#company');
  const imported={src:'https://jobs.ashbyhq.com/pillar-srl/9705f7b3-5532-4b63-b095-2786e41deabf',role:'AI Engineer',place:'Barcelona'};
  await importing.route('**/api/job',route=>route.fulfill({json:route.request().postDataJSON().url===imported.src
    ?{...imported,co:'Pillar Srl',jd:'A demo vacancy for an engineer.'}:{jobs:[imported]}}));
  await importing.click('#v-new');
  await importing.fill('#job-url','https://jobs.ashbyhq.com/pillar-srl');
  await importing.click('#fetchJob');
  assert.equal(await importing.getAttribute('#job-0 .companyMark','data-brand'),'pillar');
  await importing.click('#job-0');
  assert.equal(await importing.getAttribute('.snapshot .companyMark','data-brand'),'pillar');
  await importing.close();

  const board=await open('#company');
  assert.equal(await board.locator('.people button').count(),100);
  assert.ok(await board.isVisible('.studio #play'),'a demo interview opens on first entry');
  await board.selectOption('#person-status','hasCV');
  assert.equal(await board.locator('.people button').count(),4);
  await board.click('#v-rank');
  assert.equal(await board.inputValue('#rank-job'),'bcn');
  for(const width of [390,1020,1280,1440]){
    await board.setViewportSize({width,height:900});
    const wrapped=await board.locator('#co .nav span,#co .nav .badge').evaluateAll(nodes=>
      nodes.filter(el=>el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1||
        (el.matches('span')&&el.offsetHeight>parseFloat(getComputedStyle(el).lineHeight)+2)).map(el=>el.innerText));
    assert.deepEqual(wrapped,[],'company navigation at '+width);
    assert.ok(await board.locator('#co').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  }
  assert.equal(await board.locator('.podium > li').count(),3);
  assert.equal(await board.locator('.ranking > li').count(),20);
  await board.click('#rkmore');
  assert.equal(await board.locator('.ranking > li').count(),100);
  assert.doesNotMatch(await board.innerText('.ranking'),/Soler|Vallès|Vallés|Benali|Ferrer/);
  const first=await board.locator('.ranking [data-a=star]').first().getAttribute('data-v');
  await board.click('#star'+first);
  await board.reload();
  await board.click('#v-rank');
  await board.click('#rkstar');
  assert.equal(await board.locator('.ranking > li').count(),1);
  await board.click('#exp'+first);
  assert.equal(await board.locator('.rowwhy .crit li').count(),5);
  await board.click('#open'+first);
  assert.equal(await board.getAttribute('#section-rating','aria-pressed'),'true');
  assert.ok(await board.isVisible('.modelcmp .model'));
  assert.equal(await board.getAttribute('#idstar','aria-pressed'),'true');
  await board.close();
  console.log('Passed 100-entry leaderboard, interview selection, blind shortlist persistence, rubric and model review');

  const p=await open('#both');
  const click=async selector=>p.locator(selector).first().click();
  assert.equal(await p.innerText('#co #v-home .badge'),'100');
  await click('#co #v-new');
  await p.locator('[data-a=exj]').filter({hasText:'Prosper'}).click();
  await click('#ready');
  assert.match(await p.inputValue('#e-manswer'),/insurance|seguro/);
  await click('#pub');
  assert.equal(await p.locator('#co #mok').isEnabled(),true,'publishing waits for the model answer to be approved');
  await click('#mok');
  const prepared=await p.inputValue('#e-manswer');
  const keys=await p.inputValue('#e-mkeys');
  await p.fill('#e-manswer','');await p.fill('#e-mkeys','');
  await click('#pub');
  assert.equal(await p.locator('#co [data-join=sampleBusiness]').count(),0,'clearing a reference cannot skip model approval');
  await p.fill('#e-mkeys',keys);
  await p.fill('#e-manswer',prepared+' PRIVATE REFERENCE');
  await click('#pubBottom');
  assert.ok(await p.isEnabled('#mok'),'editing the model requires fresh approval');
  assert.equal(await p.locator('#co [data-join=sampleBusiness]').count(),0);
  await click('#mok');await publish(p);
  await click('[data-a=pick]:has(em)');
  assert.equal(await p.getAttribute('#me #det .companyMark','data-brand'),'prosperai');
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
  for(const s of ['#next','#sim','#next','#sim','#next'])await click(s);
  await p.waitForSelector('#me .myscore');
  assert.ok(await p.isVisible('#me .projectEntry'));
  await click('[data-a=openm]');
  assert.equal(await p.locator('#me #feedback .crit li').count(),5);
  assert.doesNotMatch(await p.textContent('#me'),/PRIVATE REFERENCE/);
  await click('[data-a=subs]');
  await click('#co #section-rating');
  assert.match(await p.innerText('#co .modelcmp .model'),/PRIVATE REFERENCE/);
  await click('#co #section-interview');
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
  const criteria=await q.inputValue('#e-crit');
  await q.selectOption('#e-type','eng');
  assert.notEqual(await q.inputValue('#e-crit'),criteria);
  assert.equal(await q.inputValue('#e-kind'),'software');
  await q.selectOption('#e-type','growth');
  assert.equal(await q.inputValue('#e-crit'),criteria);
  assert.equal(await q.inputValue('#e-kind'),'campaign');
  await publish(q);
  await q.goto(base+'#candidate');
  assert.equal(await q.locator('.filterpanel').evaluate(e=>e.open),true);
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
  // Social requests, mutual conversations and sample persistence.
  await q.click('#v-net');
  assert.equal(await q.locator('.memberPanel').first().locator('.socialIcon[role=img]').count(),3);
  assert.equal(await q.locator('[data-a=bookmark]').count(),0);
  await q.click('#people-map');
  assert.equal(await q.locator('.mapNode').count(),15);
  await q.click('#node-demo1');
  assert.match(await q.innerText('.mapCardHead'),/Leo Torres/);
  assert.match(await q.innerText('.mapPeers'),/Sara Costa/);
  await q.click('.mapPeers [data-v=demo7]');
  assert.match(await q.innerText('.mapCardHead'),/Sara Costa/);
  await q.click('#openPeerdemo7-profile');
  await q.waitForSelector('#peer-input');
  await q.click('#people-map');
  await q.fill('#map-query','leon');
  assert.match(await q.innerText('.mapCardHead'),/Alba León/);
  await q.click('#mapClear');
  await q.click('[data-a=mapTopics]');
  assert.ok(await q.locator('.mapLayer .affinity').count());
  await q.click('[data-a=mapZoom][data-v="1"]');
  assert.match(await q.getAttribute('.mapLayer','style'),/1.2/);
  await q.click('#people-discover');
  // Explore the directory, including punctuation and diacritics.
  await q.fill('#member-query','leon');
  assert.equal(await q.locator('.directoryRow').count(),1);
  assert.equal(await q.innerText('#member-name'),'Alba León');
  await q.fill('#member-query','musica');
  await q.click('#selectMemberdemo1');
  assert.equal(await q.innerText('#member-name'),'Leo Torres');
  assert.match(await q.innerText('.conversationIdea'),/cliente/);
  assert.ok(await q.locator('.memberPanel .samplePhoto').evaluate(e=>getComputedStyle(e).backgroundImage.startsWith('url("data:image/jpeg')));
  await q.fill('#member-query','<nadie>');
  assert.equal(await q.locator('.memberPanel').count(),0);
  await q.click('#clearMembers');
  for(const width of [320,390,800,820,1024,1440]){
    await q.setViewportSize({width,height:844});
    assert.equal(await q.locator('#me').evaluate(e=>e.scrollWidth-e.clientWidth),0);
    const profile=q.locator('.profilePick').last();
    await profile.scrollIntoViewIfNeeded();
    const before=await q.locator('#me').evaluate(e=>e.scrollTop);
    await profile.click();
    assert.ok(await q.isVisible('.memberPanel'));
    if(width<=800){
      assert.ok(!await q.isVisible('.directory'));
      await q.click('#backMembers');
      assert.ok(Math.abs(await q.locator('#me').evaluate(e=>e.scrollTop)-before)<3);
    }else{
      assert.ok(await q.isVisible('.directory'));
    }
    await q.click('#people-discover');
  }
  await q.click('#selectMemberdemo1');
  await q.click('#requestPeerdemo1-profile');
  assert.equal(await q.innerText('#member-name'),'Leo Torres');
  await q.click('#cancelPeerdemo1');
  await q.click('#people-discover');await q.click('#requestPeerdemo1');
  await q.click('#simulatePeerdemo1');await q.click('#openPeerdemo1');
  assert.equal(await q.isDisabled('#sendPeerdemo1'),true);
  await q.fill('#peer-input','¿Nos vemos en Nova? <strong>hola</strong>');
  await q.press('#peer-input','Enter');
  assert.equal(await q.locator('#peer-log strong').count(),0);
  assert.match(await q.innerText('#peer-log'),/Nova/);
  await q.click('#people-requests');
  await q.click('#declinePeerdemo8');await q.click('#acceptPeerdemo4');
  await q.waitForSelector('#openPeerdemo4');
  await q.reload();await q.click('#v-net');await q.click('#people-connected');
  await q.waitForSelector('#openPeerdemo4');
  await q.click('#openPeerdemo1');
  assert.match(await q.innerText('#peer-log'),/Nova/);
  await q.fill('#peer-query','Leo');
  assert.equal(await q.locator('.peerList button').count(),1);
  await q.setViewportSize({width:390,height:844});
  for(const lang of ['en','es'])for(const theme of ['dark','light']){
    await q.click('#backPeers');
    if(await q.getAttribute('html','lang')!==lang)await q.click('[data-lang='+lang+']:visible');
    if(await q.getAttribute('html','data-theme')!==theme)await q.click('.themeSwitch:visible');
    for(const tab of ['discover','requests','connected','chats']){
      await q.click('#people-'+tab);
      assert.equal(await q.locator('#me').evaluate(e=>e.scrollWidth-e.clientWidth),0);
    }
    await q.click('.peerList [data-v=demo1]');
    assert.equal(await q.locator('#me').evaluate(e=>e.scrollWidth-e.clientWidth),0);
    assert.ok(await q.locator('[data-a=sendPeer]').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
  }
  await q.click('#peerOptions');await q.click('#disconnectPeerdemo1');await q.click('#disconnectPeerdemo1');
  assert.equal(await q.locator('#openPeerdemo1').count(),0);
  console.log('Passed requests, mock chat, persistence and mobile full-screen composer');

  // Three independent browser sessions and an isolated in-memory network.
  const network=createNetwork();
  const joinNetwork=async(name,visible)=>{
    const page=await open();
    await page.route('**/api/network',route=>{
      const body=route.request().postDataJSON();
      assert.doesNotMatch(JSON.stringify(body),/Vela CX|BigQuery/);
      const response={writeHead(status){this.status=status},end(payload){this.body=payload}};
      network({method:'POST',headers:{'content-type':'application/json'},body},response);
      return route.fulfill({status:response.status,body:response.body,contentType:'application/json'});
    });
    await page.click('#inme');await page.click('[data-join=sampleCV]');await page.click('[data-join=continue]');
    await page.fill('#join-name',name);await page.click('[data-key=hMusic]');
    await page.check('[data-join-field=share]');
    assert.equal(await page.isChecked('[data-join-field=mapVisible]'),false);
    if(visible)await page.check('[data-join-field=mapVisible]');
    await page.click('[data-join=save]');await page.click('[data-join=close]');await page.click('#v-net');
    return page;
  };
  const ada=await joinNetwork('Ada Example',false);
  const tom=await joinNetwork('Tom Example',true);
  const kim=await joinNetwork('Kim Example',true);
  async function connectTo(from,to,recipient){
    await from.click('#people-discover');await from.click('#refreshPeople');
    await from.fill('#member-query',recipient);
    await from.click('.quickPeer [data-a=requestPeer]');
    await to.click('#refreshPeople');await to.click('#people-requests');
    await to.fill('#member-query','Tom Example');await to.click('.quickPeer [data-a=acceptPeer]');
    await to.waitForSelector('#people-connected[aria-pressed=true]');
  }
  await connectTo(tom,ada,'Ada Example');await connectTo(tom,kim,'Kim Example');
  await ada.click('#refreshPeople');await ada.click('#people-map');
  await ada.waitForSelector('.mapLayer .indirect');
  assert.equal(await ada.locator('.mapNode').count(),3);
  assert.match(await ada.innerText('.mapCardHead'),/Kim Example/);
  assert.match(await ada.innerText('.mapPeers'),/Tom Example/);
  await kim.click('#editCard');await kim.uncheck('[data-join-field=mapVisible]');await kim.click('[data-join=save]');
  await kim.waitForSelector('#people-map');
  await ada.click('#refreshPeople');await ada.waitForSelector('.mapLayer .indirect',{state:'detached'});
  assert.equal(await ada.locator('.mapLayer .direct').count(),1);
  await Promise.all([ada.close(),tom.close(),kim.close()]);
  console.log('Passed three-user network map, consent withdrawal and public card separation');

  const portfolio=await open('#candidate');
  await apply(portfolio);
  await portfolio.click('#v-prof');
  assert.equal(await portfolio.locator('#career-experience li').count(),2);
  assert.match(await portfolio.innerText('#career-education'),/Universitat/);
  assert.doesNotMatch(await portfolio.innerText('#career-bio'),/SQL|Vela CX/);
  await portfolio.click('#career-bio button');
  await portfolio.fill('#about','My personal bio.');
  await portfolio.click('#saveCareer');
  await portfolio.click('#openCV');
  assert.match(await portfolio.inputValue('#resume-source'),/Vela CX/);
  assert.doesNotMatch(await portfolio.inputValue('#resume-source'),/My personal bio/);
  await portfolio.click('#closeCV');
  await portfolio.check('#remember');
  await portfolio.reload();
  await portfolio.click('#v-prof');
  assert.match(await portfolio.innerText('.careerBio'),/My personal bio/);
  await portfolio.click('#career-experience button');
  await portfolio.fill('#career-org-0','Corrected company');
  await portfolio.click('#saveCareer');
  assert.match(await portfolio.innerText('#career-experience'),/Corrected company/);
  for(const width of [390,960,1280,1440]){
    await portfolio.setViewportSize({width,height:820});
    assert.equal(await portfolio.locator('#me').evaluate(e=>e.scrollWidth-e.clientWidth),0);
  }
  await portfolio.uncheck('#remember');
  assert.doesNotMatch(await portfolio.evaluate(()=>localStorage.getItem('tryout-me')),/Corrected company|Vela CX|My personal bio/);
  await portfolio.click('#v-feed');
  await portfolio.click('[data-a=scope][data-v="0"]');
  await portfolio.fill('#role-query','Prosper');
  assert.ok(await portfolio.isVisible('#filter-type'));
  await portfolio.selectOption('#filter-type','product');
  await portfolio.click('[data-a=scope][data-v="1"]');
  assert.equal(await portfolio.inputValue('#role-query'),'Prosper');
  assert.equal(await portfolio.inputValue('#filter-type'),'product');
  assert.ok(await portfolio.locator('.listing').count());
  await portfolio.fill('#role-query','nothing-matches');
  assert.equal(await portfolio.locator('.listing').count(),0);
  await portfolio.click('#resetfilters');
  assert.ok(await portfolio.isVisible('#filter-type'));
  assert.equal(await portfolio.inputValue('#role-query'),'');
  await portfolio.click('[data-a=scope][data-v="0"]');
  await portfolio.click('#fbcn');
  await portfolio.click('[data-a=start]');
  await portfolio.check('#attach');
  assert.match(await portfolio.inputValue('#cv-body'),/Vela CX/);
  assert.doesNotMatch(await portfolio.inputValue('#cv-body'),/My personal bio|Corrected company/);
  await portfolio.close();
  console.log('Passed map navigation, editable career sections, attachment separation and For You filters');

  for(const [cv,field,expected] of [
    ['Valeria Cruz\nFrontend engineer, React, APIs, Jest and TypeScript','eng',/Ingeniería/],
    ['Alicia Gómez\nVentas B2B, Salesforce, CRM y prospección comercial','sales',/Ventas/]
  ]){
    const user=await open();
    await user.click('#inme');await user.fill('#join-cv',cv);await user.click('[data-join=continue]');
    assert.equal(await user.getAttribute('[data-key='+field+']','aria-pressed'),'true');
    await user.click('[data-key=hMusic]');await user.click('[data-join=save]');await user.click('[data-join=close]');
    assert.match(await user.locator('.listing .matchReasons').first().innerText(),expected);
    assert.ok(await user.locator('.listing[data-v^=startup-]').count()>0);
    await user.click('[data-a=scope][data-v="0"]');
    assert.equal(await user.locator('.listing[data-v^=startup-]').count(),18);
    await user.fill('#role-query','Labhouse');
    assert.equal(await user.locator('.listing').count(),3);
    await user.click('#fstartup-labhouse-product-data');
    assert.match(await user.getAttribute('#me .sources a:first-child','href'),/^https:\/\/jobs.ashbyhq.com\/labhouse\//);
    assert.doesNotMatch(await user.innerText('#me main'),/1\.000 instalaciones/);
    await user.click('#me #exit');await user.click('#rst');
    await Promise.all([user.waitForEvent('load'),user.click('#rst')]);
    await user.goto(base+'#candidate');
    assert.equal(await user.locator('.listing[data-v^=startup-]').count(),18);
    await user.close();
  }
  console.log('Passed CV-driven job ranking, search and built-in catalogue after demo reset');

  const cases=await open('#candidate');
  await cases.click('#v-mine');
  const originals=await cases.evaluate(()=>[localStorage['tryout-v5'],localStorage['tryout-apps']]);
  assert.equal(await cases.locator('.sampleListing').count(),5);
  for(const lang of ['es','en']){
    await cases.click('#me #l-'+lang);
    for(const entry of await cases.locator('.sampleListing').all()){
      await entry.click();
      const video=cases.locator('.caseVideo video');
      assert.ok(await video.evaluate(async el=>{await el.play();el.pause();return el.videoWidth>0&&el.duration>8}));
      assert.equal(await cases.locator('.caseTranscript p').count(),3);
    }
  }
  const [sampleZip]=await Promise.all([cases.waitForEvent('download'),cases.click('[data-a=sampleDownload]')]);
  assert.equal(sampleZip.suggestedFilename(),'tryout-discovery.zip');
  assert.match(readFileSync(await sampleZip.path(),'utf8'),/call-plan.md/);
  await cases.click('#v-portfolio');
  assert.equal(await cases.locator('.sampleTile').count(),5);
  assert.equal(await cases.locator('#exportProject').count(),0);
  await cases.locator('.sampleTile [data-a=sampleUse]').first().click();
  assert.match(await cases.inputValue('#project-summary'),/29%/);
  await cases.click('#saveProject');
  assert.match(await cases.innerText('.folioDetail .projectPage small'),/Demo/);
  await cases.click('.folioManage [data-a=exportProject]');
  const [sampleHtml]=await Promise.all([cases.waitForEvent('download'),cases.click('#savePortfolioHTML')]);
  const paper=readFileSync(await sampleHtml.path(),'utf8');
  assert.match(paper,/ · Demo<\/small>/);
  assert.doesNotMatch(paper,/example-activation|startup-labhouse|activation-es|<video/);
  assert.deepEqual(await cases.evaluate(()=>[localStorage['tryout-v5'],localStorage['tryout-apps']]),originals);
  await cases.click('#v-feed');await cases.click('#fstartup-labhouse-product-data');
  assert.ok(await cases.isVisible('#me [data-a=start]'),'a sample never blocks the real challenge');
  await cases.click('#v-mine');await cases.click('#toggleCases');await cases.reload();await cases.click('#v-mine');
  assert.equal(await cases.locator('.sampleListing').count(),0);
  await cases.click('#v-portfolio');
  assert.equal(await cases.locator('.projectTile').count(),1,'manually saved work remains available');
  await cases.close();
  console.log('Passed five isolated sample submissions, ten narrated clips, ZIP, opt-out and portfolio reuse');

  const startup=await open('#candidate');
  let scored;
  await startup.route('**/api/claude',route=>{
    const {kind,input}=route.request().postDataJSON();
    if(kind!=='score')return route.fallback();
    scored=input;
    const scores=input.criteria.map(()=>({quote:'Mármol Norte',points:7,why:'A concrete customer.'}));
    return route.fulfill({json:{scores,tip:'PRIVATE FEEDBACK'}});
  });
  await startup.click('#fstartup-pillar-graduate-sales-spain');
  await apply(startup);
  assert.match(await startup.innerText('#me main'),/Mármol Norte/);
  await startup.click('#ex');await startup.waitForSelector('#removefile');
  assert.match(await startup.inputValue('#m-gtmAudience'),/Mármol Norte/);
  assert.match(await startup.inputValue('#m-built'),/cuatro obras/);
  await startup.click('#submit');
  await startup.setInputFiles('#up',{name:'pitch.webm',mimeType:'video/webm',buffer:Buffer.from(bytes)});
  await startup.click('#next');await startup.click('#sim');await startup.click('#next');
  await startup.waitForSelector('.myscore .src-ai');
  assert.deepEqual(Object.keys(scored).sort(),['criteria','role','task','work']);
  assert.match(scored.work,/Mármol Norte/);
  assert.doesNotMatch(JSON.stringify(scored),/Noa Prieto|fake_handle|demo-user|\.webm|\.zip/);
  await startup.waitForSelector('.projectEntry');
  await startup.click('[data-a=openm]');
  assert.match(await startup.innerText('#me .workFields'),/Mármol Norte/);
  assert.match(await startup.innerText('#feedback'),/PRIVATE FEEDBACK/);
  assert.equal(await startup.innerText('#feedback .total span'),'7,0');
  await checkPortfolio(startup);
  await startup.close();
  console.log('Passed startup brief, customised sales sample, ZIP and video submission');

  const mobile=await open('#candidate');
  await mobile.setViewportSize({width:390,height:844});
  const saved='[data-a=scope][data-v="2"]';
  await mobile.click(saved);
  await mobile.click('.emptySaved button');
  await mobile.click('#list-save-bcn');
  assert.equal(await mobile.locator('.feed.detail').count(),0);
  assert.equal(await mobile.getAttribute('#list-save-bcn','aria-pressed'),'true');
  await mobile.fill('#role-query','Labhouse');
  await mobile.click('#fstartup-labhouse-product-data');
  await mobile.click('#detail-save-startup-labhouse-product-data');
  assert.equal(await mobile.getAttribute('#detail-save-startup-labhouse-product-data','aria-pressed'),'true');
  await mobile.click('#me .backlist');await mobile.click(saved);
  assert.equal(await mobile.locator('.listing').count(),2);
  assert.equal(await mobile.locator('.listing').first().getAttribute('data-v'),'startup-labhouse-product-data');
  assert.equal(await mobile.evaluate(()=>JSON.parse(localStorage.getItem('tryout-apps'))['startup-labhouse-product-data']),undefined);
  await mobile.reload();await mobile.click(saved);
  assert.equal(await mobile.locator('.listing').count(),2);
  await mobile.click('#me #l-en');
  assert.equal(await mobile.locator('#me').evaluate(e=>e.scrollWidth-e.clientWidth),0);
  await mobile.click('#fbcn');await mobile.click('#detail-save-bcn');
  assert.equal(await mobile.locator('.listing').count(),1);
  await mobile.click('#list-save-startup-labhouse-product-data');
  await mobile.waitForSelector('.emptySaved');
  await mobile.close();
  console.log('Passed mobile save, detail, cross-filter persistence, reload and removal');

  // A publication can reach the server even when the response is lost.
  const interrupted=await open();
  const mutations=[];
  await interrupted.route('**/api/network',route=>{
    const action=route.request().postDataJSON().action;
    mutations.push(action);
    if(action==='publish')return route.abort();
    return route.fulfill({json:{cards:[],relations:{},until:action==='list'?Date.now()+864e5:0}});
  });
  await interrupted.click('#inme');await interrupted.click('[data-join=sampleCV]');
  await interrupted.click('[data-join=continue]');await interrupted.click('[data-key=hFilm]');
  await interrupted.check('[data-join-field=share]');await interrupted.click('[data-join=save]');
  await interrupted.waitForSelector('#me [role=alert]');
  await interrupted.uncheck('[data-join-field=share]');await interrupted.click('[data-join=save]');
  await interrupted.waitForSelector('[data-join=close]');
  assert.deepEqual(mutations,['publish','list','remove']);
  await interrupted.close();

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
