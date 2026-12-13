#!/usr/bin/env node
// Hiring hackathon harness: company parameters -> plan -> candidates -> expert judge -> is the judge fair?
//
//   node harness/hackathon/run.mjs harness/hackathon/events/prosper-ai.json            offline (needs the saved passages)
//   node harness/hackathon/run.mjs harness/hackathon/events/prosper-ai.json --live     Claude writes passages and judges
//
// Options: --live --interactive (answer the agent's questions yourself) --rebuild (make challenges again)
//          --quick (judge the candidates only, skip the fairness pairs: about 4x cheaper)
//          --model claude-opus-5-5 --max-calls 200 --concurrency 4 --quiet
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { say, slug } from '../../src/engine.js';
import { makeClaude } from '../shared/claude.mjs';
import { loadApp } from '../shared/load.mjs';
import { installWorkerShim } from '../shared/worker-shim.mjs';
import { designFor, compose, fairnessMetrics } from './fairness.mjs';
import { makeJudge } from './judge.mjs';
import { createChallenge, repairLeaks } from './creator.mjs';
import { DEFAULT_WEIGHTS, findChallenge, planHackathon } from './organizer.mjs';
import { cvText, FIELDS, screenRole } from './screening.mjs';
import { renderHackathon } from './page.mjs';
import { snippetBank } from './snippets.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = resolve(HERE, '..');

export const Hackathon = z.object({
  name: z.string().min(1), company: z.string().min(1), lang: z.enum(['en', 'es']).default('en'),
  src: z.string().optional(), unofficial: z.boolean().default(false),
  start: z.string().refine(v => !Number.isNaN(Date.parse(v)), 'a date like 2027-01-16T10:00'),
  durationHours: z.number().min(4).max(72).default(24), challengeHours: z.number().min(1).max(8).default(2),
  participants: z.number().int().min(2).max(500).default(40),
  roles: z.array(z.object({
    role: z.string().min(1), hires: z.number().int().min(1), id: z.string().optional(), type: z.string().optional(),
    challenges: z.array(z.string()).min(1).optional(),                                    // ready-made Tryout challenges, or:
    problem: z.object({ text: z.string().min(20), context: z.string().optional() }).optional(), // the company's problem
    mode: z.enum(['default', 'guided']).default('default'), answers: z.array(z.string()).optional(),
    filters: z.object({ fields: z.array(z.enum(Object.keys(FIELDS), { message: `each field must be one of: ${Object.keys(FIELDS).join(', ')} (one per quoted item)` })).optional(), minYears: z.number().min(0).optional() }).optional(),
  }).refine(r => r.challenges || r.problem, 'each role needs "challenges" or a "problem"')).min(1),
  filters: z.object({ countries: z.array(z.string()).optional(), languages: z.array(z.string()).optional(), workPermit: z.string().optional() }).passthrough().default({}),
  weights: z.object(Object.fromEntries(Object.keys(DEFAULT_WEIGHTS).map(k => [k, z.number().min(0).optional()]))).default({}),
  eligibility: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
  replyDays: z.number().int().min(1).max(30).default(7), shortlistPerHire: z.number().int().min(1).max(10).default(3),
  minutesPerReview: z.number().min(1).max(120).default(20), candidatesPerChallenge: z.number().int().min(5).max(60).default(20),
});

async function pool(items, limit, fn) { const out = new Array(items.length); let i = 0; await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } })); return out; }

export async function runHackathon(file, opt = {}) {
  const log = opt.quiet ? () => {} : (...m) => console.log(...m);
  const envFile = resolve(ROOT, '../.env'); if (existsSync(envFile)) process.loadEnvFile(envFile);
  const h = Hackathon.parse(JSON.parse(readFileSync(file, 'utf8'))), L = h.lang, s = v => say(v, L);
  installWorkerShim();
  const app = loadApp(L);
  const claude = opt.live ? makeClaude({ model: opt.model || 'claude-opus-5-5', maxCalls: opt.maxCalls ?? 200, cacheDir: join(ROOT, '.cache') }) : null;
  // Reading CVs is a high-volume, simple task: Haiku (CLAUDE.md: Haiku inside loops that call the model many times).
  const reader = opt.live ? makeClaude({ model: 'claude-haiku-5-5', maxCalls: 400, cacheDir: join(ROOT, '.cache') }) : null;

  // 0. Challenges: ready-made, or built from the company's problem (default or guided). Built ones are saved,
  //    so the demo replays them without calling Claude.
  const made = join(ROOT, 'fixtures', 'challenges');
  for (const r of h.roles) {
    if (r.challenges) { r.built = r.challenges.map(id => findChallenge(app, id)); r.origin = 'ready-made Tryout challenge'; continue; }
    const key = slug(`${basename(file, '.json')}-${r.id || r.role}-${r.mode}`), saved = join(made, `${key}.json`);
    if (existsSync(saved) && !opt.rebuild) {
      const x = JSON.parse(readFileSync(saved, 'utf8'));
      if (!x.repair && claude) { x.c.crit = x.c.crit || null; const rep = await repairLeaks(x.c, h, app, claude, log); if (rep.repaired) { x.repair = rep; writeFileSync(saved, JSON.stringify(x, null, 2)); } }
      r.built = [x.c]; r.origin = `${x.mode} (agent questions: ${x.qa.length})${x.repair ? ', leak repaired by the agent' : ''}`; r.qa = x.qa; continue;
    }
    log(`0. ${r.role}: building the challenge from the company's problem (${r.mode})`);
    const x = await createChallenge(h, r, { claude, interactive: opt.interactive, log });
    x.repair = await repairLeaks(x.c, h, app, claude, log);
    mkdirSync(made, { recursive: true }); writeFileSync(saved, JSON.stringify({ at: new Date().toISOString(), model: claude?.model, mode: x.mode, qa: x.qa, trace: x.trace, repair: x.repair?.repaired ? x.repair : null, c: x.c }, null, 2));
    r.built = [x.c]; r.origin = `${x.mode} (agent questions: ${x.qa.length})`; r.qa = x.qa;
    log(`   "${s(x.c.title)}" · ${x.trace.map(t => `${t.step} ${t.ok ? '✓' : '✗'}`).join(' → ')}`);
  }

  log(`A. Planning "${h.name}"`);
  const plan = planHackathon(h, app);
  for (const t of plan.tracks) log(`   ${t.role}: ${t.seats} seats, shortlist ${t.shortlist}, challenges: ${t.challenges.map(c => s(c.title)).join(' · ')}`);
  for (const g of plan.gates.filter(g => !g.pass)) log(`   ${g.level === 'block' ? 'FAIL' : 'warn'} ${g.id} ${g.name}: ${g.detail}`);

  const boards = [], fairness = {}, merged = { accuracy: [], invariance: [], sensitivity: [] }, mergedScores = {};
  let bib = 100;
  for (const [ti, t] of plan.tracks.entries()) {
    const rows = [], need = t.challenges.length * h.candidatesPerChallenge;
    const sc = await screenRole(h.roles[ti], h.filters, 100 + ti * 37, need, { claude: reader });
    const ok = sc.applicants.filter(a => a.screen.status !== 'not eligible');
    log(`S. ${t.role}: ${sc.applicants.length} applied → ${ok.length} pass the CV filters (${sc.applicants.filter(a => a.screen.status === 'to confirm').length} to confirm); reader agrees with the truth on ${sc.readerAccuracy.agree} of ${sc.readerAccuracy.n}`);
    let seatNo = 0;
    for (const c of t.challenges) {
      log(`B. ${s(c.title)}: passages with planted quality`);
      const bank = await snippetBank(c, L, plan.rubric.map(x => x.text), { claude, dir: join(ROOT, 'fixtures', 'snippets'), log });
      log(`   ${bank.checks.kept} of ${bank.checks.written} passages passed both checks (figures by code, level read blind)${bank.flagged.length ? `; fallback cells ${bank.flagged.join(', ')}` : ''}`);
      const judge = makeJudge(c, plan, L, claude), design = designFor(bank, plan.rubric, { n: h.candidatesPerChallenge, seed: [...c.id].reduce((a, ch) => a + ch.charCodeAt(0), 0) });
      if (opt.quick) { design.invariance = []; design.sensitivity = []; } // --quick: judge the candidates only, skip the controlled pairs
      const all = [...design.accuracy, ...design.invariance, ...design.sensitivity], uniq = [...new Map(all.map(x => [x.id, x])).values()];
      log(`C. Judging ${uniq.length} submissions${claude ? ` with ${claude.model}` : ' (offline estimate)'}`);
      const scored = {}, texts = {};
      await pool(uniq, opt.concurrency || 4, async x => { const text = compose(bank, x.levels, x.seed, L, x.factor); texts[x.id] = text; scored[x.id] = await judge.score(text, x.factor === 'repeat' ? 1 : 0); });
      fairness[c.id] = { title: s(c.title), bank: { model: bank.model, at: bank.at, checks: bank.checks, flagged: bank.flagged }, ...fairnessMetrics(design, scored, plan.rubric) };
      for (const r of fairness[c.id].rows) log(`   ${r.pass === true ? 'ok  ' : r.pass === false ? 'FAIL' : '--  '} ${r.id} ${r.rule}: ${r.value}`);
      for (const k of Object.keys(merged)) merged[k].push(...design[k].map(x => ({ ...x, id: `${c.id}:${x.id}`, base: x.base ? `${c.id}:${x.base}` : x.base })));
      for (const [id, v] of Object.entries(scored)) mergedScores[`${c.id}:${id}`] = v;
      // The candidates on the leaderboard are the accuracy submissions: each one is a fictional person with a known true score.
      for (const x of design.accuracy) { const v = scored[x.id]; if (!v) continue; const ap = ok[seatNo++]; rows.push({ applicant: ap?.id || null, bib: ++bib, challenge: c.id, title: s(c.title), score: v.total, truth: x.truth, levels: x.levels, pts: v.pts, missed: v.miss || '', quotes: v.q, text: texts[x.id], judge: { text: texts[x.id], c } }); }
    }
    rows.sort((a, z) => z.score - a.score || a.bib - z.bib);
    rows.forEach((r, i) => { r.rank = i + 1; r.shortlisted = i < t.shortlist; });
    for (const r of rows.filter(r => r.shortlisted)) r.questions = await makeJudge(r.judge.c, plan, L, claude).questions(r.text);
    rows.forEach(r => delete r.judge);
    const funnel = { applied: sc.applicants.length, eligible: ok.length, confirm: sc.applicants.filter(a => a.screen.status === 'to confirm').length, tookChallenge: rows.length, shortlisted: rows.filter(r => r.shortlisted).length };
    const screening = { filters: sc.filters, readerAccuracy: sc.readerAccuracy, applicants: sc.applicants.map(a => ({ id: a.id, reader: a.reader, status: a.screen.status, truthStatus: a.truthStatus, checks: a.screen.checks, cv: cvText(a) })) };
    boards.push({ role: t.role, hires: t.hires, seats: t.seats, shortlist: t.shortlist, origin: t.origin, qa: h.roles[ti].qa || [], funnel, screening, rows });
  }
  const overall = fairnessMetrics(merged, mergedScores, plan.rubric);
  log('D. Overall'); for (const r of overall.rows) log(`   ${r.pass === true ? 'ok  ' : r.pass === false ? 'FAIL' : '--  '} ${r.id} ${r.rule}: ${r.value}`);

  const at = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const result = {
    at, harness: 'tryout-hackathon/1', judge: claude ? claude.model : 'offline estimate', lang: L,
    params: { ...h, roles: h.roles.map(({ built, qa, ...r }) => r) }, plan: { ...plan, tracks: plan.tracks.map(t => ({ role: t.role, hires: t.hires, seats: t.seats, shortlist: t.shortlist, challenges: t.challenges.map(c => ({ id: c.id, title: s(c.title), task: s(c.task), deliver: s(c.deliver), hours: c.hours, type: c.type })) })) },
    boards, fairness: { overall, byChallenge: fairness }, cost: claude ? { ...claude.stats, usd: claude.stats.usd + reader.stats.usd, calls: claude.stats.calls + reader.stats.calls, cached: claude.stats.cached + reader.stats.cached, cvReader: reader.stats } : null,
  };
  const outDir = join(opt.outRoot || join(ROOT, 'out'), 'hackathon-' + slug(basename(file, '.json')), at.replace(/:/g, '-'));
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'hackathon.json'), JSON.stringify(result, null, 2));
  writeFileSync(join(outDir, 'hackathon.html'), renderHackathon(result));
  log(`\n${result.cost ? `${result.cost.calls} Claude calls (${result.cost.cached} cached), ≈ $${result.cost.usd.toFixed(2)}\n` : ''}Open it: open "${join(outDir, 'hackathon.html')}"`);
  return { result, outDir };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), o = { live: a.includes('--live'), quiet: a.includes('--quiet'), interactive: a.includes('--interactive'), rebuild: a.includes('--rebuild'), quick: a.includes('--quick') };
  const val = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  if (val('--model')) o.model = val('--model'); if (val('--max-calls')) o.maxCalls = +val('--max-calls'); if (val('--concurrency')) o.concurrency = +val('--concurrency');
  const file = a.find((x, i) => !x.startsWith('--') && !['--model', '--max-calls', '--concurrency'].includes(a[i - 1]));
  if (!file) { console.error('usage: node harness/hackathon/run.mjs <hackathon.json> [--live]'); process.exit(2); }
  runHackathon(file, o).then(() => process.exit(0), e => { console.error(e instanceof z.ZodError ? 'Hackathon file: ' + e.issues.map(i => `${i.path.join('.') || '(file)'}: ${i.message}`).join('; ') : e.message); process.exit(2); });
}
