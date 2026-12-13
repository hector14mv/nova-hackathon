import test from 'node:test';
import assert from 'node:assert';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compose, designFor } from '../harness/hackathon/fairness.mjs';
import { runHackathon } from '../harness/hackathon/run.mjs';
import { cvText, makeApplicants, readCvLocal, screen, screenRole } from '../harness/hackathon/screening.mjs';
import { figureCheck } from '../harness/hackathon/snippets.mjs';

const RUBRIC = ['a', 'b', 'c', 'd', 'e'].map((key, i) => ({ key, text: key, w: [0.3, 0.25, 0.2, 0.15, 0.1][i] }));
const BANK = { cells: RUBRIC.map((_, ci) => ({ 3: [`c${ci} low one.`, `c${ci} low two.`], 5: [`c${ci} mid.`], 8: [`c${ci} good 12.`], 10: [`c${ci} best 12 and 30.`] })) };

test('screening: filters on age, gender or nationality are refused', async () => {
  await assert.rejects(screenRole({ filters: { age: '<35' } }, {}, 1, 3, { claude: null }), /not a job fact/);
  await assert.rejects(screenRole({}, { nationality: 'ES' }, 1, 3, { claude: null }), /not a job fact/);
});

test('screening: what the CV does not say is "to confirm", never a rejection', () => {
  const f = { fields: ['product'], minYears: 2, countries: ['ES'], languages: ['English'], workPermit: 'EU' };
  assert.equal(screen({ years: { product: 4 }, country: 'ES', languages: ['English'], permit: null }, f).status, 'to confirm');
  assert.equal(screen({ years: { product: 1 }, country: 'ES', languages: ['English'], permit: 'EU' }, f).status, 'not eligible');
  assert.equal(screen({ years: { product: 3 }, country: 'ES', languages: ['English'], permit: 'EU' }, f).status, 'eligible');
});

test('screening: the offline CV reader recovers the planted facts', () => {
  const f = { fields: ['product'], minYears: 2, countries: ['ES'], languages: ['English', 'Spanish'], workPermit: 'EU' };
  for (const a of makeApplicants(30, f, 9)) { const x = readCvLocal(cvText(a)); assert.equal(x.years[a.truth.field] || 0, a.truth.years, a.id); assert.equal(x.country, a.truth.country); }
});

test('planted quality: a sensitivity pair differs in exactly one passage, and figures are checked', () => {
  const d = designFor(BANK, RUBRIC, { n: 10, seed: 3 });
  const base = d.sensitivity.find(x => x.id === 'S1'), up = d.sensitivity.find(x => x.id === 'S1+2');
  const A = compose(BANK, base.levels, base.seed, 'en').split(/(?<=\.)\s/).sort(), B = compose(BANK, up.levels, up.seed, 'en').split(/(?<=\.)\s/).sort();
  assert.equal(A.filter(x => !B.includes(x)).length, 1);
  assert.ok(up.truth > base.truth);
  const known = new Set(['12', '30']);
  assert.equal(figureCheck('I would track it.', 3, known), true); assert.equal(figureCheck('Down to 12.', 3, known), false);
  assert.equal(figureCheck('From 12 to 30.', 10, known), true); assert.equal(figureCheck('From 12 to 99.', 10, known), false);
});

test('hackathon: offline run plans, screens, judges and measures the judge', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'hack-')), file = join(dir, 'h.json');
  writeFileSync(file, JSON.stringify({ name: 't', company: 'Prosper AI', start: '2027-01-16T10:00:00', participants: 12, filters: { countries: ['ES'], languages: ['English'], workPermit: 'EU' },
    roles: [{ role: 'AI Product Manager', hires: 1, challenges: ['bcn'], filters: { fields: ['product'], minYears: 2 } }], candidatesPerChallenge: 10 }));
  try {
    const { result } = await runHackathon(file, { quiet: true, outRoot: dir });
    const b = result.boards[0];
    assert.ok(b.funnel.applied > b.funnel.eligible && b.funnel.eligible >= b.funnel.tookChallenge && b.funnel.shortlisted === 3);
    assert.equal(result.fairness.overall.rows.length, 5);
    assert.ok(result.plan.gates.find(g => g.id === 'H5').pass);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
