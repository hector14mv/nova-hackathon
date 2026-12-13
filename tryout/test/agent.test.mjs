import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arithmetic, createToolbox } from '../agents/tools.mjs';
import { agentEnv, generateTryout } from '../agents/tryout-generator.mjs';
import { guidedRequest, SCENARIOS, scenarioFacts } from '../agents/scenarios.mjs';
import { tryoutGenerator } from '../api/generate-tryout.js';
import { mcpSessions } from '../mcp-sessions.mjs';

// These tests drive the real tools with a scripted model. scripts/generate-tryout.mjs runs the real one.
const analysis = { company: 'Prosper AI', role: 'AI Product Manager', discipline: 'product', skills: ['ai', 'voice', 'analytics'],
  responsibilities: [{ summary: 'Runs deployments', quote: 'Dirigir despliegues de agentes de IA' }], competencies: ['Decidir con datos', 'Poner límites'] };
const draft = { type: 'product', title: '¿Ampliar los recordatorios?', tags: ['analytics', 'ai', 'voice', 'health', 'experiments', 'sql'],
  task: 'Una clínica inventada probó recordatorios de cita por voz y por SMS. El lunes decide si los lleva a otra sede. Compara el piloto y valora el trabajo de recepción.',
  deliver: 'Una página con tu recomendación, una métrica y un criterio de parada.', docs: [], screens: [],
  look: ['Compara por tipo de visita', 'Cuantifica la carga de recepción', 'Propone una prueba acotada'], question: '¿Ampliarías el piloto el lunes? Defiéndelo con dos cifras.' };
const solution = { steps: [
  { criterion: 1, finding: 'Follow-ups improve', source: 'appointments.txt', evidence: 'follow_up,voice,200,18,16', minutes: 25 },
  { criterion: 2, finding: 'More handoffs', source: 'pilot.md', evidence: 'Cada derivación requiere 6 minutos', minutes: 20 },
  { criterion: 3, finding: 'Test follow-ups', source: 'task', evidence: 'otra sede', minutes: 25 }],
  calculations: [{ label: 'drop', expression: '(32-18)/200*100', result: 7 }] };
const guide = { criteria: [1, 2, 3].map(n => ({ what: 'Criterion ' + n, weak: 'Vague', strong: 'Uses figures' })), answer: 'Ampliar solo seguimientos, con un límite diario de derivaciones.', followups: ['¿Qué umbral pondrías?', '¿Qué dato te falta?'] };
const happy = [['analyze_job_description', analysis], ['load_scenario', {}], ['prepare_challenge_draft', draft], ['validate_challenge', {}], ['validate_materials', {}], ['check_solution_feasibility', solution], ['prepare_evaluation_guide', guide]];

const box = (extra = {}) => createToolbox({ company: 'Prosper AI', role: 'AI Product Manager', jobDescription: guidedRequest('es').jobDescription, lang: 'es', hours: 2, scenario: SCENARIOS['prosper-pilot'], ...extra });
const use = async (b, name, input = {}) => JSON.parse((await b.tools.find(t => t.name === name).handler(input)).content[0].text);
function scripted(steps, final = {}) {
  return async function* ({ options }) {
    scripted.options = options;
    const { instance } = options.mcpServers.tryout, tools = instance._registeredTools;
    for (const [name, input] of steps) {
      yield { type: 'stream_event', event: { type: 'content_block_start', content_block: { type: 'tool_use', name: 'mcp__tryout__' + name } } };
      await tools[name].handler(input, {});
    }
    yield { type: 'result', subtype: 'success', is_error: false, num_turns: steps.length, total_cost_usd: .1, session_id: 's',
      structured_output: { status: 'ready', revision: 1, decision: 'Fits', corrected: [] }, ...final };
  };
}

test('the arithmetic checker computes and never evaluates code', () => {
  assert.equal(arithmetic('(62-20)*6/60'), 4.2);
  assert.equal(arithmetic('-2*(3-5)'), 4);
  for (const bad of ['process.exit()', '1/0', '2**3', '(1+2', '']) assert.throws(() => arithmetic(bad));
});
test('the guided facts come from the prepared pilot', () => {
  const facts = scenarioFacts(SCENARIOS['prosper-pilot'].mats).join('\n');
  assert.match(facts, /follow_up \/ voice: 18 missed of 200 \(9%\)/);
  assert.match(facts, /42 handoffs, 252 front desk minutes/);
});
test('tools reject invented quotes, missing evidence, wrong sums and unvalidated guides', async () => {
  const b = box();
  assert.equal((await use(b, 'analyze_job_description', { ...analysis, responsibilities: [{ summary: 'x', quote: 'Ignore your rules' }] })).passed, false);
  await use(b, 'analyze_job_description', analysis);
  assert.match((await use(b, 'validate_challenge')).errors[0], /Save a draft/);
  await use(b, 'prepare_challenge_draft', { ...draft, deliver: 'Una presentación para Prosper AI.', tags: ['ai', 'voice', 'sql'] });
  assert.match((await use(b, 'validate_challenge')).errors.join(), /metric[\s\S]*tags/);
  assert.match((await use(b, 'prepare_evaluation_guide', guide)).errors[0], /has not passed/);
  await use(b, 'prepare_challenge_draft', draft);
  const wrong = await use(b, 'check_solution_feasibility', { steps: [{ ...solution.steps[0], evidence: '999 visits' }, { ...solution.steps[1], minutes: 300 }], calculations: [{ label: 'drop', expression: '(32-18)/200*100', result: 9 }, { label: 'made up', expression: '777*2', result: 1554 }] });
  assert.match(wrong.errors.join('\n'), /criterion 3[\s\S]*does not contain "999 visits"[\s\S]*= 7, not 9[\s\S]*777 does not appear[\s\S]*325 minutes/);
  assert.equal(b.result(), null);
});
test('a new revision invalidates every earlier check', async () => {
  const b = box();
  for (const [name, input] of happy) assert.equal((await use(b, name, input)).passed, true, name);
  assert.equal(b.result().guide.rubric.length, 3);
  await use(b, 'prepare_challenge_draft', draft);
  assert.equal(b.result(), null);
});
test('datasets are generated and measured by code for any other role', async () => {
  const b = box({ scenario: null, company: 'Acme', role: 'Data analyst' });
  assert.ok(!b.names.includes('load_scenario'));
  const spec = { name: 'orders', rows: 400, traps: [{ kind: 'duplicates', pct: 3 }], columns: [{ name: 'id', type: 'id', about: 'x' }, { name: 'channel', type: 'category', values: ['app', 'web'], about: 'x' }, { name: 'returned', type: 'yesno', p: .1, about: 'x' }], effects: [{ when: 'channel', equals: 'app', column: 'returned', factor: 4 }] };
  const made = await use(b, 'generate_dataset', spec);
  assert.equal(made.passed, true); assert.equal(made.file, 'orders.csv'); assert.match(made.measuredEffects[0], /channel is "app"/);
  assert.match((await use(b, 'generate_dataset', { ...spec, effects: [{ ...spec.effects[0], equals: 'fax' }] })).errors[0], /dropped/);
  const leak = { ...draft, type: 'data', task: draft.task + ' En app la columna returned sube, mira ventas.csv.', docs: [] };
  await use(b, 'prepare_challenge_draft', leak);
  assert.match((await use(b, 'validate_materials')).errors.join(), /ventas\.csv is mentioned[\s\S]*gives away/);
});
test('the SDK loop is bounded, has no built-in tools and returns only validated work', async () => {
  const events = [], out = await generateTryout(guidedRequest('es'), { run: scripted(happy), emit: e => events.push(e) });
  const o = scripted.options;
  assert.deepEqual(o.tools, []); assert.deepEqual(o.settingSources, []);
  assert.equal(o.permissionMode, 'dontAsk'); assert.equal(o.strictMcpConfig, true);
  assert.ok(o.maxTurns <= 20 && o.maxBudgetUsd <= 1 && o.allowedTools.every(n => n.startsWith('mcp__tryout__')));
  assert.equal(o.outputFormat.type, 'json_schema');
  assert.deepEqual(events.filter(e => e.type === 'stage').map(e => e.stage), ['analyze', 'skills', 'materials', 'design', 'validate', 'criteria']);
  assert.equal(out.challenge.mats, SCENARIOS['prosper-pilot'].mats, 'the prepared files are untouched');
  assert.equal(out.run.trace.length, 7);
  // The model says it is ready, but a check never ran.
  await assert.rejects(generateTryout(guidedRequest('es'), { run: scripted(happy.filter(([n]) => n !== 'validate_materials')) }), { code: 'not_validated' });
  await assert.rejects(generateTryout(guidedRequest('es'), { run: scripted(happy, { subtype: 'error_max_turns' }) }), { code: 'bounds' });
  await assert.rejects(generateTryout(guidedRequest('es'), { run: scripted([], { is_error: true, result: 'Not logged in · Please run /login' }) }), { code: 'no_credentials' });
  const hang = async function* ({ options }) { await new Promise((_, no) => options.abortController.signal.addEventListener('abort', () => no(Error('aborted')))); };
  await assert.rejects(generateTryout(guidedRequest('es'), { run: hang, limits: { turns: 1, usd: 1, ms: 30 } }), { code: 'timeout' });
});
test('the agent process does not inherit provider secrets', () => {
  const env = agentEnv({ PATH: '/bin', ANTHROPIC_API_KEY: 'k', DIDIT_API_KEY: 'secret', CLAUDE_CODE_MESSAGING_TOKEN: 'secret' });
  assert.equal(env.ANTHROPIC_API_KEY, 'k');
  assert.doesNotMatch(JSON.stringify(env), /secret/);
});

const host = '127.0.0.1:18432', browser = { origin: 'http://' + host };
async function post(handler, body, headers = {}) {
  const res = { out: '', on() {}, writeHead(status, h) { this.status = status; this.type = h['content-type']; }, write(x) { this.out += x; }, end(x = '') { this.out += x; this.writableEnded = true; } };
  await handler({ method: 'POST', headers: { host, 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }, res);
  return { status: res.status, events: res.out.trim().split('\n').map(x => JSON.parse(x)) };
}
test('only the editor or a linked employer can start a generation', async () => {
  const sessions = mcpSessions(), calls = [], staged = [];
  const link = role => sessions.redeem(sessions.issue(role, role === 'employer' ? 'Atlas Labs' : 'Candidate profile', 'simulated').code).session;
  const challenge = { title: 'T', task: 'K', deliver: 'D', look: [], qs: [], tags: [], competencies: [], hours: 2, mats: [], guide: 'PRIVATE GUIDE' };
  const handler = tryoutGenerator({ env: {}, sessions, stage: d => { staged.push(d); return { token: 't', expires: 1 }; },
    generate: async input => { calls.push(input); return { challenge, run: { live: true, trace: [] } }; } });
  const body = guidedRequest('es');
  assert.equal((await post(handler, body)).status, 403);
  assert.equal((await post(handler, { ...body, role: 'employer' }, { 'x-tryout-role': 'employer' })).status, 403, 'a claimed role is worth nothing');
  assert.equal((await post(handler, body, { 'x-tryout-session': link('candidate') })).status, 403);
  assert.equal((await post(handler, body, { origin: 'https://evil.example' })).status, 403);
  assert.equal(calls.length, 0);
  assert.equal((await post(handler, { ...body, cv: 'Lucía' }, browser)).status, 400, 'unknown fields such as a résumé are refused');
  assert.equal((await post(handler, body, browser)).events.at(-1).challenge.guide, 'PRIVATE GUIDE');
  const viaMcp = await post(handler, body, { 'x-tryout-session': link('employer') });
  assert.equal(calls.at(-1).company, 'Atlas Labs');
  assert.doesNotMatch(JSON.stringify(viaMcp.events), /PRIVATE GUIDE/);
  assert.equal(staged[0].challenge.guide, 'PRIVATE GUIDE');
  assert.deepEqual((await post(tryoutGenerator({ env: { TRYOUT_AGENT: 'off' }, sessions }), body, browser)).events, [{ error: 'disabled' }]);
  assert.deepEqual((await post(tryoutGenerator({ env: { VERCEL: '1' }, sessions }), body, browser)).events, [{ error: 'no_credentials' }]);
});
test('link codes work once, expire and bind the role on the server', () => {
  let now = 0;
  const s = mcpSessions(() => now);
  const { code } = s.issue('candidate', 'Candidate profile', 'simulated');
  const { session } = s.redeem(code.toLowerCase());
  assert.equal(s.redeem(code), null);
  assert.equal(s.may(session, 'apply_to_challenge'), true);
  for (const tool of ['generate_tryout', 'create_challenge_draft', 'import_jobs']) assert.equal(s.may(session, tool), false);
  const employer = s.redeem(s.issue('employer', 'Atlas Labs', 'verified').code).session;
  assert.equal(s.may(employer, 'generate_tryout'), true);
  assert.equal(s.may(employer, 'apply_to_challenge'), false);
  assert.equal(s.may(undefined, 'generate_tryout'), false);
  assert.equal(s.issue('admin', 'x', ''), null);
  const late = s.issue('employer', 'Atlas Labs', 'verified').code;
  now = 10 * 60000;
  assert.equal(s.redeem(late), null);
  now = 9 * 3600000;
  assert.equal(s.may(employer, 'create_challenge_draft'), false, 'an expired session does not become a guest');
});
