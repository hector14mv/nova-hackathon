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
  assert.deepEqual(tools.map(x => x.name).sort(), ['apply_to_challenge','create_challenge_draft','get_challenge','import_jobs','list_challenges']);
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
  assert.deepEqual(JSON.parse(json), {...draft, deadline:'weekWindow', policy:'bothVideo', answers:'flexReply'});
  const bad = await client.callTool({name:'import_jobs',arguments:{url:'file:///etc/hosts'}});
  assert.equal(bad.isError, true);
});
