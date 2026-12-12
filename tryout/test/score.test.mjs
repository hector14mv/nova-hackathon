import test from 'node:test';
import assert from 'node:assert';
import * as E from '../src/engine.js';
const { keyHits, localScore, cleanScore, promptFor, cleanModel } = E;

const crit = [E.b('Compara ausencias por tipo de visita', 'Compares missed visits by visit type'), E.b('Cuantifica el trabajo de recepción', 'Quantifies front desk workload'), E.b('Lo explica con claridad', 'Explains it clearly')];

test('cleanScore keeps one 0-10 score per criterion and recomputes the total', () => {
  const v = E.cleanScore({ scores: [{ points: 12, why: 'a', quote: 'q1' }, { points: 3.4, why: 'b', quote: 'q2' }, { points: -2, why: 'c', quote: 'q3' }], summary: 's', tip: 't', total: 99 }, 3);
  assert.deepEqual(v.pts, [10, 3, 0]); assert.equal(v.total, 43); assert.equal(v.k, 'ai');
  assert.equal(E.cleanScore({ scores: [{ points: 5, why: 'a', quote: 'x' }] }, 3), null);
  assert.equal(E.cleanScore({ scores: [{ points: 'x', why: 'a', quote: 'x' }] }, 1), null);
  assert.equal(E.cleanScore(null, 2), null);
});

test('no quote, no points: a quote must really be in the work', () => {
  const work = 'Recommendation: follow-ups first. Follow-up misses fall from 32 to 18.';
  const v = E.cleanScore({ scores: [
    { points: 9, why: 'a', quote: 'follow-up misses fall from 32 to 18' },
    { points: 8, why: 'b', quote: 'We ran a survey of 400 patients' },
    { points: 7, why: 'c', quote: '' }] }, 3, work);
  assert.deepEqual(v.pts, [9, 0, 0]); assert.equal(v.q[0], 'follow-up misses fall from 32 to 18'); assert.equal(v.q[1], '');
});

test('localScore is deterministic, bilingual, quotes the work and rewards evidence', () => {
  const strong = 'Recommendation: follow-ups only. Missed visits by visit type: follow-ups fall from 32 to 18, first visits rise from 24 to 26. Voice adds 42 handoffs, 252 minutes of front desk workload.';
  const a = E.localScore(crit, strong), b = E.localScore(crit, strong), weak = E.localScore(crit, 'It works.');
  assert.deepEqual(a, b); assert.equal(a.k, 'local'); assert.equal(a.pts.length, 3);
  assert.ok(a.total > weak.total, `${a.total} > ${weak.total}`);
  for (const w of a.why) assert.ok(w.es && w.en);
  a.q.forEach((q, i) => assert.ok(a.pts[i] === 0 ? q === '' : strong.includes(q)));
  assert.equal(E.localScore(crit, '').total, 0);
});

test('people see one score from 1 to 10, and Claude says what was missed', () => {
  assert.equal(E.scoreTen(0), 1); assert.equal(E.scoreTen(43), 4); assert.equal(E.scoreTen(88), 9); assert.equal(E.scoreTen(100), 10);
  const v = E.cleanScore({ scores: [{ points: 6, why: 'a', quote: 'q' }], missed: 'No test with a stop rule.' }, 1);
  assert.equal(v.miss, 'No test with a stop rule.');
  assert.ok(E.promptFor('score', { role: 'PM', task: 'T', criteria: ['a'], work: 'W' }, 'en').includes('"missed"'));
});

test('the score prompt asks for exact quotes and ignores length', () => {
  const p = E.promptFor('score', { role: 'PM', task: 'T', criteria: ['a: b'], work: 'W' }, 'en');
  assert.ok(p.includes('"quote"')); assert.ok(/length/.test(p)); assert.ok(/give 0 points/.test(p));
});

test('the score prompt sends only the work, never identity', () => {
  const p = E.promptFor('score', { role: 'PM', task: 'T', criteria: ['a', 'b'], work: 'W', name: 'Secret Name', cv: 'CV' }, 'en');
  assert.ok(p.includes('"work":"W"')); assert.ok(!p.includes('Secret Name')); assert.ok(!p.includes('CV"'));
});

test('model answer key points: covered only with words and figures from the work', () => {
  const keys = ['Splits by visit type: follow-up missed visits fall from 32 to 18 (16% to 9%)', 'States the limit: group assignment was not recorded'];
  const work = 'Voice helps follow-ups (16% → 9%) but not first visits. I would expand follow-ups only.';
  const h = keyHits(keys, work);
  assert.equal(h[0].hit, true); assert.ok(work.includes(h[0].q.split(' ')[0]));
  assert.equal(h[1].hit, false); assert.equal(h[1].q, '');
  assert.equal(keyHits(['Sizes the load: 42 handoffs at 6 minutes'], 'It has 12 fewer missed visits.')[0].hit, false);
});

test('offline estimate reports key points and Claude key points need a real quote', () => {
  const crit = ['Metric: one number that shows it worked'], work = 'Metric: follow-up misses under 10%. Two weeks, a random half of follow-ups on voice.';
  const est = localScore(crit, work, ['Proposes a bounded test: random half, two weeks and a stop rule', 'Cleans the log: repeated rows']);
  assert.deepEqual(est.kh, [1, 0]);
  const v = { scores: [{ quote: 'follow-up misses under 10%', points: 8, why: 'Sets a target.' }], keys: [{ hit: true, quote: 'a random half of follow-ups on voice' }, { hit: true, quote: 'I removed duplicates' }], missed: 'x', tip: 'y' };
  const s = cleanScore(v, 1, work, 2);
  assert.deepEqual(s.kh, [1, 0]); assert.equal(s.kq[1], '');
  assert.ok(promptFor('score', { criteria: crit, model: 'Our answer', keys: ['k'], work }, 'en').includes('"model":"Our answer"'));
  assert.equal(cleanModel({ answer: 'A', keys: ['one', 'two'] }).ok, 0);
  assert.equal(cleanModel({ answer: 'A', keys: ['one'] }), null);
});
