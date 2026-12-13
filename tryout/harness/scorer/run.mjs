#!/usr/bin/env node
// Tryout harness: enterprise parameters -> build a challenge -> check it -> score fake submissions -> grade the scorer.
//
//   node harness/scorer/run.mjs harness/scorer/enterprises/prosper-reminders.json            offline, free, no key
//   node harness/scorer/run.mjs harness/scorer/enterprises/prosper-reminders.json --live     Claude builds and scores (costs money)
//
// Options: --live  --model claude-opus-5-5  --max-calls 40  --pool 24  --repeat  --no-cache  --quiet
// Exit code: 0 = publishable and the scorers pass, 1 = something failed (read report.md), 2 = bad input.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { candidateZip, companyZip, say, slug, TYPES } from '../../src/engine.js';
import { buildChallenge } from './challenge.mjs';
import { makeClaude } from '../shared/claude.mjs';
import { challengeGates } from './gates.mjs';
import { loadApp } from '../shared/load.mjs';
import { makeProbes } from './probes.mjs';
import { mdToHtml } from './html.mjs';
import { nextSteps, renderReport } from './report.mjs';
import { makeScorers, scorecard, ten } from './score.mjs';
import { installWorkerShim } from '../shared/worker-shim.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));

// What an enterprise gives us. Only "name" and one way to get a challenge (jd, example or seedRole) are required.
export const Enterprise = z.object({
  name: z.string().min(1),
  company: z.string().optional(),
  lang: z.enum(['en', 'es']).default('en'),
  hours: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(2),
  jd: z.string().optional(), jdFile: z.string().optional(),
  example: z.string().optional(), seedRole: z.string().optional(),
  type: z.enum(TYPES).optional(),
  criteria: z.array(z.string().min(3)).length(5).optional(),
  eligibility: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
  deadline: z.enum(['weekWindow', 'dayWindow', 'shortWindow']).default('weekWindow'),
  format: z.enum(['allFormats', 'webLink', 'pdfFile', 'zipFile']).default('allFormats'),
  policy: z.enum(['bothVideo', 'cameraOnly', 'uploadOnly']).default('bothVideo'),
  answers: z.enum(['videoReply', 'flexReply']).default('flexReply'),
  replyDays: z.number().int().min(1).max(30).default(7),
  pool: z.number().int().min(0).max(100).default(24),
  redraftModel: z.boolean().default(false),
}).refine(e => e.jd || e.jdFile || e.example || e.seedRole, 'give "jd", "jdFile", "example" or "seedRole"');

function args(argv) {
  const o = { file: null, live: false, model: 'claude-opus-5-5', maxCalls: 40, repeat: false, noCache: false, quiet: false, pool: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--live') o.live = true; else if (a === '--repeat') o.repeat = true; else if (a === '--no-cache') o.noCache = true; else if (a === '--quiet') o.quiet = true;
    else if (a === '--model') o.model = argv[++i]; else if (a === '--max-calls') o.maxCalls = +argv[++i]; else if (a === '--pool') o.pool = +argv[++i];
    else if (!a.startsWith('--')) o.file = a; else throw new Error('unknown option ' + a);
  }
  return o;
}

export async function run(file, opt = {}) {
  const log = opt.quiet ? () => {} : (...m) => console.log(...m);
  const envFile = resolve(HERE, '../../.env'); if (existsSync(envFile)) process.loadEnvFile(envFile);
  const ent = Enterprise.parse(JSON.parse(readFileSync(file, 'utf8')));
  if (ent.jdFile) ent.jd = readFileSync(resolve(dirname(file), ent.jdFile), 'utf8');
  if (opt.pool != null) ent.pool = opt.pool;
  installWorkerShim();
  const app = loadApp(ent.lang);
  const claude = opt.live ? makeClaude({ model: opt.model, maxCalls: opt.maxCalls, cacheDir: join(HERE, '..', '.cache'), noCache: opt.noCache }) : null;
  if (opt.live && !process.env.ANTHROPIC_API_KEY) log('  note: ANTHROPIC_API_KEY is not set; the SDK will try other saved credentials');

  log(`1/4 Building the challenge for ${ent.name}${claude ? ` with ${claude.model}` : ' (offline)'}`);
  const { c, source, trace } = await buildChallenge(ent, { claude, app });
  log(`    ${source}: "${say(c.title, ent.lang)}"`);

  log('2/4 Checking the challenge');
  const gates = challengeGates(c, ent, app);
  for (const g of gates) log(`    ${g.pass ? 'ok  ' : g.level === 'block' ? 'FAIL' : 'warn'} ${g.id} ${g.name}`);

  const probes = makeProbes(c, ent, app), { scorers, crit, keys } = makeScorers(c, ent, app, claude);
  log(`3/4 Scoring ${probes.length} submissions with ${Object.keys(scorers).join(' + ')}`);
  const subs = [];
  for (const p of probes) {
    const scores = {};
    for (const [k, f] of Object.entries(scorers)) scores[k] = await f(p.text);
    const sub = { ...p, scores };
    if (opt.repeat && scorers.claude && scores.claude) sub.repeatClaude = await scorers.claude(p.text, 1);
    subs.push(sub);
    log(`    ${p.id.padEnd(8)} ${Object.entries(scores).map(([k, v]) => `${k} ${v ? ten(v.total) : '–'}`).join('  ')}${p.label ? `  (true ${ten(p.label.pts.reduce((a, n) => a + n, 0) * 2)})` : ''}`);
  }

  log('4/4 Grading the scorers');
  const scorecards = {};
  for (const k of Object.keys(scorers)) scorecards[k] = scorecard(subs.map(x => ({ id: x.id, kind: x.kind, label: x.label, score: x.scores[k], repeat: k === 'claude' ? x.repeatClaude : undefined })));

  const at = new Date().toISOString().replace(/\.\d+Z$/, 'Z'), dir = join(opt.outRoot || join(HERE, '..', 'out'), slug(basename(file, '.json'))), outDir = join(dir, at.replace(/:/g, '-'));
  const prevDir = existsSync(dir) ? readdirSync(dir).sort().at(-1) : null, prev = prevDir && existsSync(join(dir, prevDir, 'result.json')) ? JSON.parse(readFileSync(join(dir, prevDir, 'result.json'), 'utf8')) : null;
  const blocked = gates.some(g => !g.pass && g.level === 'block'), failing = Object.values(scorecards).flat().some(x => x.pass === false);
  const r = { at, enterprise: ent, source, model: claude?.model || null, trace, challenge: c, criteria: crit, keys, gates, scorecards,
    submissions: subs.map(({ text, ...x }) => ({ ...x, words: text.split(/\s+/).length })), cost: claude?.stats || null,
    verdict: blocked ? 'blocked' : failing ? 'needs work' : 'pass' };
  r.next = nextSteps(r);

  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'result.json'), JSON.stringify(r, null, 2));
  const md = renderReport(r, prev);
  writeFileSync(join(outDir, 'report.md'), md);
  writeFileSync(join(outDir, 'report.html'), mdToHtml(md, ent.name));
  writeFileSync(join(outDir, 'submissions.json'), JSON.stringify(subs.map(x => ({ id: x.id, note: x.note, text: x.text })), null, 2));
  writeFileSync(join(outDir, 'candidate.zip'), candidateZip(c, ent.lang));
  writeFileSync(join(outDir, 'company-only.zip'), companyZip(c, ent.lang));
  log(`\nVerdict: ${r.verdict.toUpperCase()}${claude ? ` · ${claude.stats.calls} Claude calls, ≈ $${claude.stats.usd.toFixed(2)}` : ''}\nReport:  ${join(outDir, 'report.md')}\nOpen it: open "${join(outDir, 'report.html')}"`);
  return { r, outDir };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let o; try { o = args(process.argv.slice(2)); if (!o.file) throw new Error('usage: node harness/scorer/run.mjs <enterprise.json> [--live]'); } catch (e) { console.error(e.message); process.exit(2); }
  run(o.file, o).then(({ r }) => process.exit(r.verdict === 'pass' ? 0 : 1), e => { console.error(e instanceof z.ZodError ? 'Enterprise file: ' + e.issues.map(i => `${i.path.join('.') || '(file)'}: ${i.message}`).join('; ') : e.message); process.exit(2); });
}
