import test from 'node:test';
import assert from 'node:assert';
import * as E from '../src/engine.js';

const crit = [E.b('Compara ausencias por tipo de visita', 'Compares missed visits by visit type'), E.b('Cuantifica el trabajo de recepción', 'Quantifies front desk workload'), E.b('Lo explica con claridad', 'Explains it clearly')];

test('cleanScore keeps one 0-10 score per criterion and recomputes the total', () => {
  const v = E.cleanScore({ scores: [{ points: 12, why: 'a' }, { points: 3.4, why: 'b' }, { points: -2, why: 'c' }], summary: 's', tip: 't', total: 99 }, 3);
  assert.deepEqual(v.pts, [10, 3, 0]); assert.equal(v.total, 43); assert.equal(v.k, 'ai');
  assert.equal(E.cleanScore({ scores: [{ points: 5, why: 'a' }] }, 3), null);
  assert.equal(E.cleanScore({ scores: [{ points: 'x', why: 'a' }] }, 1), null);
  assert.equal(E.cleanScore(null, 2), null);
});

test('localScore is deterministic, bilingual and rewards evidence', () => {
  const strong = 'Recommendation: follow-ups only. Missed visits by visit type: follow-ups fall from 32 to 18, first visits rise from 24 to 26. Voice adds 42 handoffs, 252 minutes of front desk workload.';
  const a = E.localScore(crit, strong, true), b = E.localScore(crit, strong, true), weak = E.localScore(crit, 'It works.', true);
  assert.deepEqual(a, b); assert.equal(a.k, 'local'); assert.equal(a.pts.length, 3);
  assert.ok(a.total > weak.total, `${a.total} > ${weak.total}`);
  for (const w of a.why) assert.ok(w.es && w.en);
  assert.equal(E.localScore(crit, '', true).total, 0);
});

test('the score prompt sends only the work, never identity', () => {
  const p = E.promptFor('score', { role: 'PM', task: 'T', criteria: ['a', 'b'], work: 'W', name: 'Secret Name', cv: 'CV' }, 'en');
  assert.ok(p.includes('"work":"W"')); assert.ok(!p.includes('Secret Name')); assert.ok(!p.includes('CV"'));
});
