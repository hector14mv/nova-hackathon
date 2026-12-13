// Real stdio client, ephemeral local bridge and a new browser profile. No external traffic or actual submissions.
import {readFile,unlink,rmdir} from 'node:fs/promises';
import {dirname} from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {chromium} from 'playwright-core';
import {createTryoutServer} from '../dev.mjs';

// The endpoint, sessions and browser are real here. The model is scripted, see live.browser.mjs for a live run.
const generated=[];
const generate=async (input,{emit})=>{
  generated.push(input);emit({type:'stage',stage:'design'});emit({type:'tool',tool:'validate_challenge',ok:true,note:'OK'});
  return {run:{live:true,model:'test-model',seconds:1,decision:'Fits',revision:1,trace:[{tool:'validate_challenge',ok:true,note:'OK'}]},
    challenge:{type:'growth',co:input.company,role:input.role,title:'Ten trial clinics',task:'An invented clinic network tests two messages. Choose one.',deliver:'A one-page plan.',
      look:['Compares both','Sets a limit','Names a metric'],qs:['Which message would you send first?'],tags:['ads','copy','analytics'],hours:input.timeLimitHours,
      competencies:['Judgement'],mats:[{kind:'doc',name:'notes.md',text:'Two messages, 100 sends each.'}],
      guide:{rubric:[{what:'Metric',weak:'None',strong:'PRIVATE RUBRIC'},{what:'Limit',weak:'None',strong:'Clear'}],answer:'PRIVATE ANSWER',followups:['Why?']}}};
};
const server=createTryoutServer({generate,ai:(_req,res)=>{res.writeHead(501);res.end()}});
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
  assert.equal((await call('list_challenges',{query:'photo-edit',lang:'en'})).total,0);
  assert.equal(role.challenge.estimatedHours,undefined);
  assert.equal(role.challenge.kind,'software');
  assert.equal(role.challenge.timeLimitHours,48);
  assert.equal(role.challenge.walkthroughRequired,true);
  assert.doesNotMatch(JSON.stringify(role),/photo-edit|duplicate charges|FICTITIOUS BRIEF|FICTIONAL BRIEF|modelAnswer|guide|interviewQuestions/);
  await call('get_challenge',{id:'c1'},true);
  await call('apply_to_challenge',{id:'non-existent'},true);
  await call('apply_to_challenge',{id:'bcn',work_url:'javascript:alert(1)'},true);
  await call('apply_to_challenge',{id:'bcn',buyer:'Wrong field'},true);
  const pdf=await readFile(new URL('../src/demo/Decision-Lucia-Vega.pdf',import.meta.url));
  const draft={co:'Atlas Labs',timeLimitHours:2,role:'Founding engineer',title:'Import without duplicates',place:'Madrid',
    task:'Implement a way to retry a batch without losing previous records.',deliver:'A working example and a short note.',
    type:'eng',kind:'software',sector:'techFirm',look:['Test a retry.'],qs:[],format:'webLink',
    materials:[{name:'inputs.csv',text:'amount,code\n42,SAFETY_MARKER'},{name:'case.pdf',base64:pdf.toString('base64')}],modelAnswer:'PRIVATE MODEL 72',keyPoints:['PRIVATE KEY 454'],resource:'LOCKED MATERIAL 37'};
  await call('create_challenge_draft',{...draft,materials:[{name:'../oops.csv',text:'x'}]},true);
  const editor=await call('create_challenge_draft',draft);
  assert.equal(editor.status,'needs_employer_review');
  assert.doesNotMatch(JSON.stringify(editor),/SAFETY_MARKER|PRIVATE MODEL|PRIVATE KEY|LOCKED MATERIAL/);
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
  assert.equal(await co.isChecked('#list-mcp'),false);
  await co.setInputFiles('#company-materials',{name:'extra.md',mimeType:'text/markdown',buffer:Buffer.from('Added in editor')});
  await co.waitForSelector('#dropMaterial2');
  await co.click('#dropMaterial1');
  await co.waitForSelector('#dropMaterial2',{state:'detached'});
  await co.setInputFiles('#company-materials',{name:'case.pdf',mimeType:'application/pdf',buffer:pdf});
  await co.waitForSelector('#dropMaterial2');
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
  assert.equal(publicInfo.challenge.timeLimitHours,2);
  assert.doesNotMatch(JSON.stringify(publicInfo),/Import without duplicates|retry a batch|PRIVATE MODEL|PRIVATE KEY|LOCKED MATERIAL|SAFETY_MARKER|Reruns/);
  const input={id,summary:'I replayed 42 rows twice.',decision:'Keep the original record.',
    test_steps:'Run the fixture twice.',design_choice:'Stable row keys.',work_url:'https://example.org/replay',
    demo_url:'https://example.org/preview'};
  const invitation=await call('apply_to_challenge',{...input,request_materials:true});
  const ticket={id,requestId:invitation.requestId};
  const getZip=()=>call('download_challenge_materials',ticket);
  assert.equal((await getZip()).status,'needs_candidate_confirmation');
  await call('download_challenge_materials',{...ticket,id:'bcn'},true);
  assert.equal(invitation.status,'needs_candidate_review');
  assert.doesNotMatch(JSON.stringify(invitation),/replayed|example.org|fixture/);
  let user=await page(invitation.link);
  await user.waitForSelector('#assistant-preview');
  assert.equal(user.url(),base+'#candidate');
  assert.match(await user.textContent('#assistant-preview'),/replayed 42/);
  assert.equal(await user.locator('#me .mat,#shareZip').count(),0);
  assert.doesNotMatch(await user.textContent('#me'),/SAFETY_MARKER|PRIVATE MODEL|LOCKED MATERIAL/);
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
  await user.click('[data-a=start]');await user.click('#visitStep1');await user.waitForSelector('#m-built');
  assert.equal(await user.inputValue('#m-built'),input.summary);
  assert.equal(await user.inputValue('#m-link'),input.work_url);
  assert.equal(await user.inputValue('#m-codeSteps'),input.test_steps);
  assert.equal(await user.inputValue('#m-codeChoice'),input.design_choice);
  assert.match(await user.textContent('#me'),/LOCKED MATERIAL/);
  assert.equal((await getZip()).status,'needs_candidate_confirmation');
  await user.click('#shareZip');
  await user.waitForSelector('#shareZip',{state:'detached'});
  const downloaded=await getZip();
  assert.equal(downloaded.status,'downloaded');
  try{
    const archive=await readFile(downloaded.path);
    assert.equal(archive.readUInt32LE(0),0x04034b50);
    assert.match(archive.toString(),/inputs.csv/);
    assert.ok(archive.includes(pdf));
    assert.match(archive.toString(),/Added in editor/);
    assert.match(archive.toString(),/42,SAFETY_MARKER/);
    assert.match(archive.toString(),/LOCKED MATERIAL/);
    assert.doesNotMatch(archive.toString(),/PRIVATE MODEL|PRIVATE KEY|replayed 42|example.org/);
  }finally{await unlink(downloaded.path);await rmdir(dirname(downloaded.path))}
  await call('download_challenge_materials',ticket,true);
  assert.doesNotMatch(await user.textContent('#me'),/PRIVATE MODEL|PRIVATE KEY/);
  const deadline=await user.evaluate(k=>JSON.parse(localStorage['tryout-apps'])[k].end,id);
  assert.ok(deadline>Date.now()+7100000&&deadline<=Date.now()+7200000);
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
  await user.click('#next');await user.waitForSelector('.receipt');
  await co.click('#v-home');await co.waitForSelector('.review');
  assert.match(await co.innerText('#co .work'),/A careful manual edit/);
  assert.equal(await user.evaluate(()=>Object.keys(JSON.parse(localStorage['tryout-v5']).subs).length),1);
  const again=await call('apply_to_challenge',{id});
  await user.goto(again.link);await user.waitForSelector('#me #det .work');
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

  // Account linking. The role comes from the browser session, and the server enforces it.
  const posting={job_description:'Lead growth campaigns for a network of clinics and report the results every week.',role:'Growth lead',lang:'en'};
  const codeFrom=async p=>{
    await p.click('#linkAssistant');await p.waitForSelector('#assistant-link .linkCode');
    return (await p.innerText('#assistant-link .linkCode')).trim();
  };
  await call('generate_tryout',posting,true);
  await call('link_account',{code:'AAAA-AAAA'},true);
  await user.click('#v-prof');
  const candidateCode=await codeFrom(user);
  const candidate=await call('link_account',{code:candidateCode});
  assert.equal(candidate.role,'candidate');
  assert.doesNotMatch(JSON.stringify(candidate),/Noa|session/);
  await call('link_account',{code:candidateCode},true);
  for(const [name,args] of [['generate_tryout',posting],['create_challenge_draft',draft],['import_jobs',{url:'https://example.org/jobs'}]])await call(name,args,true);
  assert.equal(generated.length,0,'a candidate session never reaches the agent');
  await co.click('#v-roles');
  const employer=await call('link_account',{code:await codeFrom(co)});
  assert.deepEqual([employer.role,employer.account,employer.verification],['employer','Atlas Labs','simulated']);
  await call('apply_to_challenge',{id:'bcn'},true);
  const steps=[];
  const answer=(await client.callTool({name:'generate_tryout',arguments:posting},undefined,{onprogress:p=>steps.push(p.message)})).structuredContent;
  assert.equal(answer.status,'needs_employer_review');
  assert.equal(generated[0].company,'Atlas Labs');
  assert.ok(steps.includes('design'));
  assert.doesNotMatch(JSON.stringify(answer),/PRIVATE/);
  const before=await co.evaluate(()=>Object.keys(JSON.parse(localStorage['tryout-v5']).roles).length);
  const review=await page(answer.link);
  await review.waitForSelector('#e-title');
  assert.equal(await review.inputValue('#e-title'),'Ten trial clinics');
  assert.match(await review.innerText('#co'),/test-model[\s\S]*PRIVATE RUBRIC/);
  assert.equal(await review.evaluate(()=>Object.keys(JSON.parse(localStorage['tryout-v5']).roles).length),before,'generation never publishes');
  await review.click('#pub');await review.waitForSelector('#co .rows');
  assert.match(await review.innerText('#co .rows'),/Ten trial clinics/);
  await review.close();

  // The instructions on screen name this server, its real port and an ID its catalogue knows.
  const command=`claude mcp add tryout -e PORT=${port} -- node "$PWD/mcp.mjs"`;
  const {tools}=await client.listTools();
  const guideOf=async(p,side)=>{
    await p.click('#useMcp-'+side);
    const lines=await p.locator('#mcp-guide-'+side+' .cmd code').allInnerTexts();
    assert.equal(lines[0],command);
    for(const name of await p.locator('#mcp-guide-'+side+' small code').allInnerTexts())
      assert.ok(name==='npm run --silent mcp:config'||tools.some(x=>x.name===name),name);
    return lines[1];
  };
  await co.click('#v-new');
  assert.match(await guideOf(co,'co'),/Tryout/);
  await co.click('#mcp-guide-co #linkAssistant');
  await co.waitForFunction(()=>/[A-Z2-9]{4}-[A-Z2-9]{4}/.test(document.querySelector('#mcp-guide-co li:last-child code')?.textContent));
  const joining=await page(base+'#candidate?challenge=bcn');
  assert.match(await guideOf(joining,'me'),/\bbcn\b.*Prosper AI/);
  await call('get_challenge',{id:'bcn'});
  await joining.close();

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
