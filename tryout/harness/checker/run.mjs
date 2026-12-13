#!/usr/bin/env node
// Solution checker: the company's open challenge + its own solution -> checklist -> every uploaded answer checked -> shortlist.
//
//   npm run check -- harness/challenges/prosper-reminders/challenge.json --live
//
// Options: --live  --votes 3  --judge claude-haiku-5-5  --max-calls 600  --quiet
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { shortlist } from '../../src/checker.js';
import { makeClaude } from '../shared/claude.mjs';
import { answerText, checkAnswer, checklistFor } from './core.mjs';
import { renderCheck } from './page.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = resolve(HERE, '..');

export const Challenge = z.object({
  company: z.string().min(1), unofficial: z.boolean().default(false), lang: z.enum(['en', 'es']).default('en'),
  title: z.string().min(3).max(120).describe('the main problem, shown to everyone'),
  paragraph: z.string().min(20).max(2000).describe('a paragraph explaining it, shown to everyone'),
  params: z.object({ countries: z.array(z.string()).optional(), languages: z.array(z.string()).optional(), workPermit: z.string().optional(), fields: z.array(z.string()).optional(), minYears: z.number().optional() }).default({}),
  format: z.enum(['text', 'pdf', 'repo', 'any']).default('any'), hours: z.number().min(0.5).max(168).default(2),
  openFiles: z.array(z.string()).default([]).describe('shown only once a candidate opens the challenge'),
  solution: z.string().describe('path to the company solution (.md, .txt or .pdf); never shown to candidates'),
  answers: z.string().describe('folder with one file per candidate (.md, .txt, .pdf)'),
  shortlist: z.number().int().min(1).default(3), votes: z.number().int().min(1).max(5).default(3),
});

export async function runCheck(file, opt = {}) {
  const log = opt.quiet ? () => {} : (...m) => console.log(...m);
  const envFile = resolve(ROOT, '../.env'); if (existsSync(envFile)) process.loadEnvFile(envFile);
  const base = dirname(resolve(file)), ch = Challenge.parse(JSON.parse(readFileSync(file, 'utf8'))), at = p => resolve(base, p);
  const author = opt.live ? makeClaude({ model: 'claude-opus-5-5', maxCalls: 10, cacheDir: join(ROOT, '.cache') }) : null;
  const judge = opt.live ? makeClaude({ model: opt.judge || 'claude-haiku-5-5', maxCalls: opt.maxCalls ?? 600, cacheDir: join(ROOT, '.cache') }) : null;

  ch.solutionText = (await answerText(at(ch.solution), author)).text;
  log(`1. "${ch.title}" (${ch.company}): checklist from the company's solution`);
  const ck = await checklistFor(ch, { claude: author, file: join(base, 'checklist.json'), log });
  for (const it of ck.items) log(`   ${it.id} ${it.kind === 'closed' ? `[${it.value}${it.unit ? ' ' + it.unit : ''} ± ${it.tol ?? 'auto'}]` : '[open]'} ${it.must ? 'MUST ' : ''}w${it.weight} ${it.text}`);
  if (!ck.approved) log('   (draft: the company has not approved it yet; set "approved": true in checklist.json)');
  if (!judge) throw new Error('Checking answers needs --live (the offline checker is not reliable enough to rank people).');

  const files = readdirSync(at(ch.answers)).filter(f => ['.md', '.txt', '.pdf'].includes(extname(f).toLowerCase())).sort();
  log(`2. Checking ${files.length} answers, ${ch.votes} votes per open item, judge ${judge.model}`);
  const rows = [];
  for (const f of files) {
    const { text, via } = await answerText(join(at(ch.answers), f), author);
    const r = await checkAnswer(ck.items, text, { judge, lang: ch.lang, votes: ch.votes });
    rows.push({ id: basename(f, extname(f)), file: f, via, words: text.split(/\s+/).length, text, ...r });
    log(`   ${basename(f).padEnd(22)} ${r.score.low === r.score.high ? `${r.score.point}` : `${r.score.low}–${r.score.high}`}/100  met ${r.score.met}/${ck.items.length}${r.score.uncertain ? `, ${r.score.uncertain} uncertain` : ''}${r.score.mustMissing.length ? `, missing must-have ${r.score.mustMissing.join(',')}` : ''}`);
  }
  const ranked = shortlist(rows, ch.shortlist);
  log(`3. Shortlist of ${ch.shortlist}: in ${ranked.filter(r => r.band === 'in').map(r => r.id).join(', ') || '—'} · too close (a person reads) ${ranked.filter(r => r.band === 'close').map(r => r.id).join(', ') || '—'}`);

  const stamp = new Date().toISOString().replace(/\.\d+Z$/, 'Z'), outDir = join(opt.outRoot || join(ROOT, 'out'), 'check-' + basename(base), stamp.replace(/:/g, '-'));
  const cost = { calls: judge.stats.calls + author.stats.calls, cached: judge.stats.cached + author.stats.cached, usd: judge.stats.usd + author.stats.usd };
  const result = { at: stamp, judge: judge.model, challenge: { ...ch, solutionText: undefined, openFiles: ch.openFiles.map(p => ({ name: basename(p), text: existsSync(at(p)) ? readFileSync(at(p), 'utf8').slice(0, 4000) : '' })) }, checklist: ck, ranked, cost };
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'result.json'), JSON.stringify(result, null, 2));
  writeFileSync(join(outDir, 'check.html'), renderCheck(result));
  log(`\n${cost.calls} Claude calls (${cost.cached} cached) ≈ $${cost.usd.toFixed(2)}\nOpen it: open "${join(outDir, 'check.html')}"`);
  return { result, outDir };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), val = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  const o = { live: a.includes('--live'), quiet: a.includes('--quiet'), judge: val('--judge'), maxCalls: val('--max-calls') ? +val('--max-calls') : undefined };
  const file = a.find((x, i) => !x.startsWith('--') && !['--judge', '--max-calls', '--votes'].includes(a[i - 1]));
  if (!file) { console.error('usage: npm run check -- <challenge.json> --live'); process.exit(2); }
  runCheck(file, o).then(() => process.exit(0), e => { console.error(e instanceof z.ZodError ? 'Challenge file: ' + e.issues.map(i => `${i.path.join('.') || '(file)'}: ${i.message}`).join('; ') : e.message); process.exit(2); });
}
