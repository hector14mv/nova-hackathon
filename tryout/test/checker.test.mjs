import test from 'node:test';
import assert from 'node:assert';
import { cleanChecklist, cleanClosed, cleanOpen, decide, num, quoted, scoreOf, shortlist } from '../src/checker.js';
import { textToPdf } from '../harness/checker/mkpdf.mjs';
import { answerText } from '../harness/checker/core.mjs';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const H = { kind: 'closed', value: 4.2, unit: 'hours', tol: 0.2 };

test('numbers: thousands, decimals with comma, signs', () => {
  assert.equal(num('1,250 calls'), 1250); assert.equal(num('4,2 h'), 4.2); assert.equal(num('−3%'), -3); assert.equal(num('none'), null);
});

test('quotes: case, accents and punctuation do not matter, numbers do', () => {
  assert.ok(quoted('only for follow-ups', 'Only for follow-ups. Then'));
  assert.ok(quoted('4.2 hours', 'that is 4.2 hours.'));
  assert.ok(!quoted('4 hours', 'that is 4.2 hours.'));
  assert.ok(!quoted('we ran a survey', 'We did not survey anyone.'));
});

test('closed items: equivalent forms count, wrong values and invented quotes do not', () => {
  const work = 'Handoffs go from 20 to 62; that is 252 extra minutes for the front desk. It fell from sixteen to nine percent.';
  assert.equal(cleanClosed({ quote: 'that is 252 extra minutes for the front desk', stated: '252 minutes', value: 4.2 }, work, H).met, true);
  assert.equal(cleanClosed({ quote: 'from sixteen to nine percent', value: 9 }, work, { kind: 'closed', value: 9, tol: 0.5 }).met, true);
  const wrong = cleanClosed({ quote: 'Handoffs go from 20 to 62', value: 62 }, work, H); assert.equal(wrong.met, false); assert.equal(wrong.wrong, true);
  const fake = cleanClosed({ quote: 'we saved 4.2 hours', value: 4.2 }, work, H); assert.equal(fake.met, false); assert.equal(fake.dropped, true);
});

test('open items: a yes needs a real quote', () => {
  assert.equal(cleanOpen({ met: true, quote: 'switch back to SMS that day', why: 'ok' }, 'I would switch back to SMS that day.').met, true);
  const v = cleanOpen({ met: true, quote: 'I tested it with 50 users', why: 'x' }, 'I would switch back.'); assert.equal(v.met, false); assert.equal(v.dropped, true);
});

test('votes: unanimous decides, a split vote is uncertain', () => {
  assert.equal(decide([{ met: true }, { met: true }, { met: true }]).status, 'met');
  assert.equal(decide([{ met: false }, { met: false }, { met: false }]).status, 'missed');
  assert.equal(decide([{ met: true }, { met: false }, { met: true }]).status, 'uncertain');
});

test('score is a range; must-haves; shortlist sends close calls to a person', () => {
  const items = [{ id: 'K1', weight: 3, must: true }, { id: 'K2', weight: 1 }, { id: 'K3', weight: 1 }];
  const s = scoreOf(items, [{ status: 'met' }, { status: 'uncertain' }, { status: 'missed' }]);
  assert.deepEqual([s.low, s.high], [60, 80]); assert.deepEqual(s.mustMissing, []);
  assert.deepEqual(scoreOf(items, [{ status: 'missed' }, { status: 'met' }, { status: 'met' }]).mustMissing, ['K1']);
  const row = (id, low, high, must = []) => ({ id, score: { low, high, point: (low + high) / 2, mustMissing: must } });
  const r = shortlist([row('a', 90, 90), row('b', 70, 70), row('c', 60, 75), row('d', 40, 40), row('e', 95, 95, ['K1'])], 2);
  const band = id => r.find(x => x.id === id).band;
  assert.equal(band('a'), 'in'); assert.equal(band('b'), 'close'); assert.equal(band('c'), 'close'); assert.equal(band('d'), 'out'); assert.equal(band('e'), 'out');
});

test('checklist: closed values must be figures the company wrote; at most one suggested must-have', () => {
  const v = cleanChecklist({ items: [{ kind: 'closed', text: 'rate', value: 9, unit: '%', must: true, weight: 2 }, { kind: 'closed', text: 'derived', value: 7, must: true, weight: 3 }, { kind: 'open', text: 'decides', must: true, weight: 3 }] }, 'Misses fall from 16% to 9%.');
  assert.equal(v.items[0].kind, 'closed'); assert.equal(v.items[1].kind, 'open');
  assert.equal(v.items.filter(x => x.must).length, 1);
});

test('PDF answers are read back word for word', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'pdf-')), f = join(dir, 'a.pdf');
  writeFileSync(f, textToPdf('Recommendation: follow-ups only. Misses fall from 32 to 18 per 200 appointments, which is a long sentence that has to wrap onto the next line.'));
  try { const { text } = await answerText(f, null); assert.ok(quoted('Misses fall from 32 to 18 per 200 appointments', text)); } catch (e) { if (!/pdftotext/.test(e.message)) throw e; } finally { rmSync(dir, { recursive: true, force: true }); }
});
