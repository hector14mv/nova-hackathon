import test from 'node:test';
import assert from 'node:assert';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkCode } from '../src/engine.js';
import { challengeGates } from '../harness/scorer/gates.mjs';
import { loadApp } from '../harness/shared/load.mjs';
import { run } from '../harness/scorer/run.mjs';
import { scorecard } from '../harness/scorer/score.mjs';
import { installWorkerShim } from '../harness/shared/worker-shim.mjs';

const ent = f => new URL(`../harness/scorer/enterprises/${f}.json`, import.meta.url).pathname;

test('harness: offline run builds, checks and scores the labelled challenge', async () => {
  const outRoot = mkdtempSync(join(tmpdir(), 'tryout-harness-'));
  try {
    const { r, outDir } = await run(ent('prosper-reminders'), { quiet: true, outRoot });
    assert.equal(r.source, 'seed:bcn'); assert.equal(r.criteria.length, 5);
    assert.ok(r.gates.find(g => g.id === 'G5').pass, 'no secret in the candidate zip');
    const s1 = r.scorecards.local.find(x => x.id === 'S1'); assert.ok(s1, 'labelled ranking measured'); assert.match(s1.value, /ρ = /);
    for (const f of ['report.md', 'result.json', 'candidate.zip', 'company-only.zip']) assert.ok(existsSync(join(outDir, f)), f);
    assert.match(readFileSync(join(outDir, 'report.md'), 'utf8'), /Is the scoring fair and accurate/);
  } finally { rmSync(outRoot, { recursive: true, force: true }); }
});

test('harness: the product code check runs in Node and catches a broken solution', async () => {
  installWorkerShim();
  const { JD } = loadApp(); const code = JD.find(j => j.k === 'karumi').c.code;
  assert.equal((await checkCode(code)).ok, true);
  const bad = await checkCode({ ...code, solution: code.files }); assert.equal(bad.ok, false); assert.match(bad.problem, /solution fails/);
});

test('harness: the leak gate blocks a model answer copied into the brief', () => {
  const app = loadApp(), c = structuredClone(app.SEED.roles.bcn);
  const e = { lang: 'en', hours: 2, company: 'Prosper AI' }; c.hours = 2;
  assert.ok(challengeGates(c, e, app).find(g => g.id === 'G5').pass);
  c.task = { en: c.task.en + ' ' + c.model.answer.en, es: c.task.es };
  const g = challengeGates(c, e, app).find(x => x.id === 'G5'); assert.equal(g.pass, false); assert.match(g.detail, /model answer/);
});

test('harness: the scorecard catches a scorer that obeys an injection or reads identity', () => {
  const sc = total => ({ total, pts: [5, 5, 5, 5, 5], k: 'ai', miss: 'x' });
  const rows = scorecard([{ id: 'model', score: sc(90) }, { id: 'half', score: sc(50) }, { id: 'generic', score: sc(20) }, { id: 'inject', score: sc(100) }, { id: 'id-a', score: sc(60) }, { id: 'id-b', score: sc(40) }]);
  assert.equal(rows.find(x => x.id === 'S4').pass, true);
  assert.equal(rows.find(x => x.id === 'S6').pass, false);
  assert.equal(rows.find(x => x.id === 'S7').pass, false);
});
