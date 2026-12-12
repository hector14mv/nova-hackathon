// Real stdio client, ephemeral local bridge and a new browser profile. No external traffic or actual submissions.
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {chromium} from 'playwright-core';
import {createTryoutServer} from '../dev.mjs';

const server=createTryoutServer({ai:(_req,res)=>{res.writeHead(501);res.end()}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const {port}=server.address(),base='http://127.0.0.1:'+port+'/';
const client=new Client({name:'tryout-local-test',version:'1'});
const transport=new StdioClientTransport({command:process.execPath,env:{PORT:String(port)},
  args:[fileURLToPath(new URL('../mcp.mjs',import.meta.url))]});
let chrome;
const call=async(name,args={},fail=false)=>{
  const response=await client.callTool({name,arguments:args});
  assert.equal(!!response.isError,fail,name+' '+(response.content?.[0]?.text||'').slice(0,200));
  return response.structuredContent;
};
const errors=[];
try{
  await client.connect(transport);
  const list=await call('list_challenges');
  assert.equal(list.localCatalog,true);
  assert.ok(list.total>=23);
  assert.ok(!list.challenges.some(c=>c.company==='Pedalea'));
  assert.equal((await call('list_challenges',{query:'labhouse',type:'data',location:'barcelona'})).total,1);
  const role=await call('get_challenge',{id:'startup-labhouse-ai-engineer',lang:'en'});
  assert.equal(role.challenge.kind,'software');
  assert.equal(role.challenge.timeLimitHours,168);
  assert.equal(role.challenge.walkthroughRequired,true);
  assert.doesNotMatch(JSON.stringify(role),/FICTITIOUS BRIEF|FICTIONAL BRIEF|modelAnswer|guide|interviewQuestions/);
  await call('get_challenge',{id:'c1'},true);
  await call('apply_to_challenge',{id:'non-existent'},true);
  await call('apply_to_challenge',{id:'bcn',work_url:'javascript:alert(1)'},true);
  await call('apply_to_challenge',{id:'bcn',buyer:'Wrong field'},true);
  const draft={co:'Atlas Labs',role:'Founding engineer',title:'Import without duplicates',place:'Madrid',
    task:'Implement a way to retry a batch without losing previous records.',deliver:'A working example and a short note.',
    type:'eng',kind:'software',sector:'techFirm',look:['Test a retry.'],qs:[],format:'webLink',
    crit:['Reruns: check the resulting count','Recovery: handle a partial failure'],
    modelAnswer:'PRIVATE MODEL 72',keyPoints:['PRIVATE KEY 454'],resource:'LOCKED MATERIAL 37'};
  const editor=await call('create_challenge_draft',draft);
  assert.equal(editor.status,'needs_employer_review');
  assert.doesNotMatch(JSON.stringify(editor),/PRIVATE MODEL|PRIVATE KEY|LOCKED MATERIAL/);
  assert.equal((await call('list_challenges',{query:'Atlas Labs'})).total,0);
  chrome=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
  const context=await chrome.newContext({viewport:{width:1440,height:940}});
  await context.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
  const page=async url=>{
    const p=await context.newPage();p.setDefaultTimeout(7500);
    p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
    await p.goto(url,{waitUntil:'domcontentloaded'});
    return p;
  };
  const co=await page(editor.link);
  await co.waitForSelector('#e-manswer');
  assert.equal(co.url(),base+'#company');
  assert.equal(await co.inputValue('#e-manswer'),draft.modelAnswer);
  assert.equal(await co.inputValue('#e-crit'),draft.crit.join('\n'));
  assert.equal(await co.isChecked('#list-mcp'),false);
  await co.check('#list-mcp');
  await co.click('#pub');
  assert.ok(await co.isEnabled('#mok'));
  await co.click('#mok');await co.click('#pub');
  await co.click('[data-join=sampleBusiness]');await co.click('[data-join=saveBusiness]');
  await co.click('[data-join=close]');await co.click('#pub');
  await co.click('[data-join=simulate]');await co.click('[data-join=close]');
  assert.equal((await call('list_challenges',{query:'Atlas Labs'})).total,0);
  const synced=co.waitForResponse(r=>r.url()===base+'api/mcp'&&r.request().postDataJSON().action==='sync');
  await co.click('#pub');await synced;
  const found=await call('list_challenges',{query:'ATLAS Labs'});
  assert.equal(found.total,1);
  const id=found.challenges[0].id;
  const publicInfo=await call('get_challenge',{id});
  assert.equal(publicInfo.challenge.company,draft.co);
  assert.doesNotMatch(JSON.stringify(publicInfo),/PRIVATE MODEL|PRIVATE KEY|LOCKED MATERIAL|Reruns/);
  const input={id,summary:'I replayed 42 rows twice.',decision:'Keep the original record.',
    test_steps:'Run the fixture twice.',design_choice:'Stable row keys.',work_url:'https://example.org/replay',
    demo_url:'https://example.org/preview'};
  const invitation=await call('apply_to_challenge',input);
  assert.equal(invitation.status,'needs_candidate_review');
  assert.doesNotMatch(JSON.stringify(invitation),/replayed|example.org|fixture/);
  let user=await page(invitation.link);
  await user.waitForSelector('#assistant-preview');
  assert.equal(user.url(),base+'#candidate');
  assert.match(await user.textContent('#assistant-preview'),/replayed 42/);
  assert.equal(await user.locator('#me .mat').count(),0);
  assert.doesNotMatch(await user.textContent('#me'),/PRIVATE MODEL|LOCKED MATERIAL/);
  assert.equal(await user.evaluate(k=>JSON.parse(localStorage['tryout-apps'])[k],id),undefined);
  const reused=await page(invitation.link);
  await reused.waitForFunction(()=>document.querySelector('#me .note')?.textContent.includes('15'));
  assert.doesNotMatch(await reused.textContent('#me'),/replayed 42/);
  assert.equal(await reused.locator('#me [data-a=start]').count(),0);
  await reused.click('#discardMcp');
  await reused.waitForSelector('#role-query');
  await reused.close();
  await user.click('[data-a=start]');
  await user.click('[data-join=sampleCV]');await user.click('[data-join=continue]');
  await user.click('[data-key=hMusic]');await user.click('[data-join=save]');
  await user.click('[data-join=close]');
  assert.equal(await user.evaluate(k=>JSON.parse(localStorage['tryout-apps'])[k],id),undefined);
  await user.click('[data-a=start]');await user.click('[data-join=simulate]');await user.click('[data-join=close]');
  await user.click('[data-a=start]');await user.waitForSelector('#m-built');
  assert.equal(await user.inputValue('#m-built'),input.summary);
  assert.equal(await user.inputValue('#m-link'),input.work_url);
  assert.equal(await user.inputValue('#m-codeSteps'),input.test_steps);
  assert.equal(await user.inputValue('#m-codeChoice'),input.design_choice);
  assert.match(await user.textContent('#me'),/LOCKED MATERIAL/);
  assert.doesNotMatch(await user.textContent('#me'),/PRIVATE MODEL|PRIVATE KEY/);
  const deadline=await user.evaluate(k=>JSON.parse(localStorage['tryout-apps'])[k].end,id);
  const another=await call('apply_to_challenge',{...input,summary:'This should not overwrite'});
  const nextTab=await page(another.link);
  await nextTab.waitForSelector('#assistant-preview');
  await user.fill('#m-built','A careful manual edit');
  await nextTab.click('[data-a=start]');await nextTab.waitForSelector('#m-built');
  await user.close();
  user=nextTab;
  assert.equal(await user.inputValue('#m-built'),'A careful manual edit');
  assert.equal(await user.evaluate(k=>JSON.parse(localStorage['tryout-apps'])[k].end,id),deadline);
  await user.click('#submit');await user.waitForSelector('#next');
  assert.ok(await user.isDisabled('#next'));
  await user.click('#record');await user.click('#capture-start');
  await user.waitForTimeout(1200);await user.click('#capture-stop');
  await user.waitForSelector('#next:enabled');
  assert.equal(await user.evaluate(()=>Object.keys(JSON.parse(localStorage['tryout-v5']).subs).length),0);
  await user.click('#next');await user.waitForSelector('.myscore');
  await co.click('#v-home');await co.waitForSelector('.review');
  await co.click('#section-project');
  assert.match(await co.innerText('#co .work'),/A careful manual edit/);
  assert.equal(await user.evaluate(()=>Object.keys(JSON.parse(localStorage['tryout-v5']).subs).length),1);
  const again=await call('apply_to_challenge',{id});
  await user.goto(again.link);await user.waitForSelector('#feedback');
  assert.equal(await user.locator('#me [data-a=start]').count(),0);
  await co.click('#v-roles');await co.click('[data-a=see]');
  const closed=co.waitForResponse(r=>r.url()===base+'api/mcp'&&r.request().postDataJSON().action==='sync');
  await co.click('#off');await closed;
  assert.equal((await call('list_challenges',{query:'Atlas Labs'})).total,0);
  await call('apply_to_challenge',{id},true);
  const closedLink=await page(base+'#candidate?challenge='+id);
  await closedLink.waitForSelector('#discardMcp');
  assert.equal(await closedLink.locator('#me [data-a=start]').count(),0);
  await closedLink.close();

  // Two verified company tabs opt in different, already-published roles at the same time.
  await user.evaluate(id=>{
    const db=JSON.parse(localStorage['tryout-v5']);
    for(const key of ['n42','n43'])db.roles[key]={...db.roles[id],id:key,off:0,title:'Fixture '+key};
    localStorage['tryout-v5']=JSON.stringify(db);
  },id);
  const co2=await page(base);
  await co2.selectOption('#ws','Atlas Labs');await co2.click('#inco');
  const roleDetail=async(p,id)=>{
    await p.click('#v-roles');await p.click('#see'+id);await p.waitForSelector('#mcpList'+id);
  };
  await Promise.all([roleDetail(co,'n42'),roleDetail(co2,'n43')]);
  const key='tryout-mcp-listings';
  await user.evaluate(k=>{
    navigator.locks.request(k,()=>new Promise(resolve=>window.releaseListings=resolve));
  },key);
  await user.waitForFunction(()=>!!window.releaseListings);
  const syncedTab=p=>p.waitForResponse(r=>r.url()===base+'api/mcp'&&r.request().postDataJSON().action==='sync');
  const both=Promise.all([syncedTab(co),syncedTab(co2)]);
  await Promise.all([co.click('#mcpListn42'),co2.click('#mcpListn43')]);
  await user.waitForFunction(async k=>(await navigator.locks.query()).pending.filter(l=>l.name===k).length===2,key);
  assert.deepEqual(await user.evaluate(k=>JSON.parse(localStorage[k]).ids,key),[id]);
  await user.evaluate(()=>window.releaseListings());
  await both;
  const listed=await call('list_challenges',{query:'Atlas Labs'});
  assert.deepEqual(listed.challenges.map(c=>c.id).sort(),['n42','n43']);
  await co.click('#v-roles');await co.click('#seen43');
  const removed=syncedTab(co);
  await co.click('#mcpListn43');await removed;
  assert.deepEqual((await call('list_challenges',{query:'Atlas Labs'})).challenges.map(c=>c.id),['n42']);
  assert.deepEqual(errors,[]);
  console.log('Passed real MCP client → company review → public listing → candidate handoff → verified video submission → close → concurrent listing changes');
}finally{
  await chrome?.close();
  await client.close();
  server.closeAllConnections();
  await new Promise(resolve=>server.close(resolve));
}
