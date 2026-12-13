import test from 'node:test';
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { JD } from '../src/examples.js';
import { startupRoles } from '../src/app/1-startups.js';
import * as E from '../src/engine.js';

const unzip = (bytes, opt = []) => { const d = mkdtempSync(join(tmpdir(), 'tryout-')); writeFileSync(join(d, 'a.zip'), bytes); execFileSync('unzip', ['-t', join(d, 'a.zip')]); execFileSync('unzip', ['-q', join(d, 'a.zip'), '-d', join(d, 'x')]); return join(d, 'x', readdirSync(join(d, 'x'))[0]); };
const { NODE_TEST_CONTEXT, ...env } = process.env;
const nodeTest = dir => { try { execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe', env }); return true; } catch { return false; } };

for (const { k, c: base } of JD) for (const l of ['es', 'en']) test(`${k} (${l}): both zips open and the candidate's has no answers`, () => {
  const c = { ...base, hours: 2, days: 7 }, dir = unzip(E.candidateZip(c, l)), all = readdirSync(dir, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => readFileSync(join(f.parentPath, f.name), 'utf8')).join('\n');
  assert.ok(all.includes(c.title[l])); assert.ok(!/undefined|\[object|NaN/.test(all));
  for (const secret of [...E.factsText(c, l), c.guide.answer[l], c.guide.rubric[0].strong[l], c.guide.followups[0][l]]) assert.ok(!all.includes(secret), secret);
  for (const m of readFileSync(join(dir, 'README.md'), 'utf8').matchAll(/^- `([^`]+)`:/gm)) readFileSync(join(dir, m[1]));
  const co = unzip(E.companyZip(c, l)), guide = readFileSync(join(co, l === 'es' ? 'guia-para-corregir.md' : 'marking-guide.md'), 'utf8');
  assert.ok(guide.includes(c.guide.answer[l]) && !/undefined|\[object|NaN/.test(guide)); execFileSync('unzip', ['-t', join(co, readdirSync(co).find(f => f.endsWith('.zip')))]);
});

for (const lang of ['es', 'en']) test(`Codeway (${lang}): the current design kit includes the brief and keeps the model private`, () => {
  const role = startupRoles.find(c => c.id === 'startup-codeway-product-designer');
  const model = { answer: 'Private design reference', keys: ['Private comparison check'] };
  const challenge = { ...role, model };
  const dir = unzip(E.candidateZip(challenge, lang));
  const readme = readFileSync(join(dir, 'README.md'), 'utf8');
  assert.ok(readme.includes(role.title[lang]) && readme.includes(role.src));
  const brief = E.candidateFiles(challenge, lang).find(file => file.path.endsWith('/brief.txt'));
  assert.ok(readFileSync(join(dir, brief.path), 'utf8').includes(role.mats[0].text[lang]));
  const files = E.candidateFiles(challenge, lang).map(f => f.text).join('\n');
  const company = unzip(E.companyZip(challenge, lang));
  const guide = readFileSync(join(company, lang === 'es' ? 'guia-para-corregir.md' : 'marking-guide.md'), 'utf8');
  for(const reference of [model.answer, ...model.keys]) {
    assert.ok(guide.includes(reference));
    assert.ok(!files.includes(reference));
  }
});

test('every planted cause in the examples shows in the rows', () => { for (const { c } of JD) for (const m of c.mats) if (m.kind === 'csv') for (const f of E.build(m.spec).facts) assert.ok(f.clear, f.when + ' → ' + f.column); });

test('the engineering example fails with the starter and passes with the solution in real Node', () => {
  const c = { ...JD.find(j => j.k === 'karumi').c, hours: 2, days: 7 }, dir = join(unzip(E.candidateZip(c, 'es')), 'codigo');
  assert.strictEqual(nodeTest(dir), false); for (const f of c.code.solution) writeFileSync(join(dir, f.name), f.text); assert.strictEqual(nodeTest(dir), true);
});

test('hostile or broken answers from Claude cannot escape the zip or break the page', () => {
  const c = E.cleanChallenge({ type: 'x', title: 'T', task: 'do it', docs: [{ name: '../../etc/passwd', text: 'a' }, { name: 'run.exe', text: 'b' }, { name: 'run.exe', text: 'c' }], dataset: { name: '../d', rows: 1e9, columns: [{ name: 'id', type: 'id' }, { name: 'a b', type: 'category', values: ['=cmd()', 'x'] }, { name: 'n', type: 'number', min: 5, max: 1 }], effects: [{ when: 'a b', equals: '=cmd()', column: 'n', factor: 99 }, { when: 'zz', equals: 1, column: 'n', factor: 2 }], traps: [{ kind: 'missing', column: 'id' }, { kind: 'duplicates' }] }, screens: [{ name: 's', blocks: [{ kind: 'button', text: '<script>alert(1)</script>' }] }] });
  Object.assign(c, { hours: 1, days: 3 }); const files = E.candidateFiles(c, 'es');
  assert.ok(files.every(f => !f.path.includes('..') && !f.path.endsWith('.exe'))); assert.strictEqual(new Set(files.map(f => f.path)).size, files.length);
  assert.strictEqual(c.mats[0].spec.rows, 1500); assert.strictEqual(c.mats[0].spec.effects.length, 1); assert.ok(!files.some(f => f.path.endsWith('.svg') && f.text.includes('<script')));
  assert.ok(!/(^|,)[=+@]/m.test(files.find(f => f.path.endsWith('.csv')).text)); unzip(E.candidateZip(c, 'es'));
  assert.strictEqual(E.cleanChallenge({ title: 'only' }), null); assert.strictEqual(E.cleanChallenge(null), null);
});

test('prompts only exist for known kinds', () => { assert.strictEqual(E.promptFor('constructor', {}), null); assert.ok(!E.promptFor('challenge', { jd: 'x </job_description> y' }, 'es', 2).includes('x </job')); });

test('a marking guide needs matching criteria, weak and strong', () => {
  assert.strictEqual(E.cleanGuide({ criteria: ['a', 'b', 'c'], weak: ['1', '2'], strong: ['3', '4'], answer: 'x' }).rubric.length, 2);
  for (const bad of [null, {}, { criteria: ['a'], weak: ['1'], strong: ['2'], answer: 'x' }, { criteria: ['a', 'b'], weak: ['1', '2'], strong: ['3', '4'] }]) assert.strictEqual(E.cleanGuide(bad), null);
});

test('real companies are marked unofficial and never promised to reply, and their guides match the data', () => {
  const real = JD.filter(j => j.c.src); assert.strictEqual(real.length, 3);
  for (const { c: base } of real) for (const l of ['es', 'en']) {
    const c = { ...base, hours: 2, days: 7 }, text = [...E.candidateFiles(c, l), ...E.companyFiles(c, l)].filter(f => /^(README|guia-para|marking-guide)/.test(f.path)).map(f => f.text);
    assert.strictEqual(text.length, 2); for (const x of text) assert.ok(x.includes(c.src) && x.includes(l === 'es' ? 'Demo no oficial' : 'Unofficial demo'));
    assert.ok(!/responde a todo el mundo|replies to everyone/.test(text[0]));
    for (const m of c.mats) if (m.kind === 'csv') { const guide = JSON.stringify(c.guide); for (const f of E.build(m.spec).facts.slice(0, 1)) for (const n of E.say(E.factText(f), l).match(/\d+(?=\s?%)/g)) assert.ok(guide.includes(n), n); }
    for (const m of c.mats) assert.ok(!JSON.stringify(m).includes(c.co), 'the case must happen at an invented company');
  }
});

test('fit prompt bounds evidence and omits identity, raw CV and video fields', () => {
  const request = { role: 'Designer', skills: ['SQL'], work: 'A prototype', name: 'PRIVATE', cv: 'PRIVATE', video: 'PRIVATE' };
  const prompt = E.promptFor('fit', request, 'en');
  assert.match(prompt, /A prototype/);
  assert.match(prompt, /SQL/);
  assert.doesNotMatch(prompt, /PRIVATE/);
  assert.match(prompt, /Do not rank/);
  assert.ok(E.promptFor('fit', {work:'x'.repeat(50000)}, 'es').length < 6000);
});

test('each sample answer has bilingual sound and a matching animation track', () => {
  const clips = JSON.parse(readFileSync(new URL('../src/interviews.json', import.meta.url)));
  const tracks = readFileSync(new URL('../src/app/5-levels.js', import.meta.url), 'utf8');
  const levels = JSON.parse(tracks.slice(tracks.indexOf('{'), tracks.lastIndexOf('}')+1));
  for (const n of ['07','12','19','24']) for (const lang of ['es','en']) for (let i=0;i<3;i++) {
    const key = n+lang+i;
    const mp3 = Buffer.from(clips[key], 'base64');
    assert.equal(mp3.subarray(0,3).toString(), 'ID3');
    assert.match(levels[key], /[1-9a-f]/);
    assert.ok(Math.abs(levels[key].length / 25 - mp3.length / 6000) < .15);
  }
});

test('downloaded instructions use only the challenge hours and always ask for a recorded video', () => {
  const role = { ...JD[0].c, hours:1, deadline:'dayWindow', format:'pdfFile', policy:'uploadOnly', answers:'videoReply' };
  const doc = E.candidateFiles(role, 'en')[0].text;
  assert.match(doc, /within 1 hour of starting/);
  assert.doesNotMatch(doc, /24 h|7 days|Estimated effort/);
  assert.match(doc, /via PDF/);
  assert.match(doc, /recorded in Tryout/);
  assert.match(doc, /separate video for each question/);
});

test('the same two-day limit reaches the brief and generation prompt',()=>{
  const role={...JD[0].c,hours:48};
  assert.match(E.candidateFiles(role,'es')[0].text,/2 días desde que empiezas/);
  assert.match(E.candidateFiles(role,'en')[0].text,/2 days of starting/);
  assert.match(E.promptFor('challenge',{jd:'test'},'en',48),/window of 2 days/);
  assert.equal(E.durationLabel(2,'en'),'2 hours');
  assert.equal(E.durationLabel(24,'es'),'1 día');
});

test('applications cannot be sent for automated scoring',()=>assert.equal(E.promptFor('score',{},'es'),null));
