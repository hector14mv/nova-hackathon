import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

test('local MCP produces an editable draft and rejects non-HTTPS sources', async t => {
  const client = new Client({ name: 'tryout-test', version: '1' });
  const transport = new StdioClientTransport({
    command: process.execPath, args: [fileURLToPath(new URL('../mcp.mjs', import.meta.url))]
  });
  await client.connect(transport);
  t.after(() => client.close());
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(x => x.name).sort(), ['account_status','apply_to_challenge','create_challenge_draft','download_challenge_materials','generate_tryout','get_challenge','import_jobs','link_account','list_challenges']);
  const draft = {
    co:'Example', role:'Growth lead', title:'El reto & la métrica', task:'Choose a campaign goal.',
    place:'Madrid', deliver:'Media plan', type:'growth', kind:'campaign', sector:'consumer',
    look:['States a measurable target'], qs:['What would you test first?'], format:'pdfFile'
  };
  const r = await client.callTool({ name:'create_challenge_draft', arguments:draft });
  assert.equal(r.isError, false);
  const [link,json] = r.content[0].text.split('\n');
  const url = new URL(link);
  assert.equal(url.hostname, '127.0.0.1');
  assert.equal(decodeURIComponent(url.hash.slice('#company?draft='.length)), json);
  assert.deepEqual(JSON.parse(json), {...draft, timeLimitHours:2, policy:'bothVideo', answers:'flexReply'});
  const locked = await client.callTool({name:'generate_tryout',arguments:{job_description:'Lead growth campaigns for a consumer app and report results weekly.'}});
  assert.equal(locked.isError, true);
  assert.match(locked.content[0].text, /not linked to an employer/);
  assert.equal((await client.callTool({name:'account_status',arguments:{}})).structuredContent.status, 'guest');
  const bad = await client.callTool({name:'import_jobs',arguments:{url:'file:///etc/hosts'}});
  assert.equal(bad.isError, true);
});

import {draftMaterials} from '../src/app/3-materials.js';
test('employer materials retain exact bytes and reject unsupported or ambiguous input',()=>{
  const text='mes,coste\r\nenero,30';
  assert.equal(draftMaterials([{name:'análisis.csv',text}])[0].text,text);
  for(const name of ['../file.csv','dir/file.csv','a.exe','brief.txt','empty.pdf','bad.json']){
    assert.throws(()=>draftMaterials([{name,text}]));
  }
  assert.throws(()=>draftMaterials([{name:'a.pdf',base64:btoa('text')}]));
  assert.throws(()=>draftMaterials([{name:'a.md',text},{name:'A.md',text}]));
  assert.throws(()=>draftMaterials([{name:'big.md',text:'é'.repeat(524289)}]));
  assert.throws(()=>draftMaterials(Array.from({length:9},(_,i)=>({name:i+'.txt',text}))));
});
