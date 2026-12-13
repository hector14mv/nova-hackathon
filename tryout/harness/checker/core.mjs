// Node side of the solution checker: draft the checklist once, read uploaded answers (text, Markdown, PDF), check them.
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';
import { promisify } from 'node:util';
import { cleanChecklist, cleanClosed, cleanOpen, decide, PROMPTS, scoreOf } from '../../src/checker.js';

const run = promisify(execFile);
const PROMPT_VERSION = 3; // a draft made with an older checklist prompt is drafted again (an approved one is kept)

// The company's solution -> a checklist. Saved next to the challenge so the company can read, edit and approve it.
export async function checklistFor(ch, { claude, file, log = () => {} }) {
  if (existsSync(file)) { const saved = JSON.parse(readFileSync(file, 'utf8')); if (saved.solution === ch.solutionText && (saved.approved || saved.prompt === PROMPT_VERSION)) return saved; log('   the solution changed: drafting the checklist again'); }
  if (!claude) throw new Error(`No checklist yet for "${ch.title}". Run once with --live so the agent drafts it from the solution.`);
  const v = cleanChecklist(await claude.raw(PROMPTS.checklist({ challenge: `${ch.title}\n\n${ch.paragraph}`, solution: ch.solutionText }, ch.lang), 'checklist', 'medium'), ch.solutionText);
  if (!v) throw new Error('The agent could not turn the solution into a checklist. Check the solution text.');
  const out = { solution: ch.solutionText, prompt: PROMPT_VERSION, drafted: { model: claude.model, at: new Date().toISOString() }, ...v };
  mkdirSync(file.replace(/\/[^/]+$/, ''), { recursive: true }); writeFileSync(file, JSON.stringify(out, null, 2));
  return out;
}

// An uploaded answer as text. PDFs: pdftotext if installed (free, exact), else Claude reads the PDF.
export async function answerText(path, claude) {
  const ext = extname(path).toLowerCase();
  if (ext === '.pdf') {
    try { const { stdout } = await run('pdftotext', [path, '-'], { maxBuffer: 20e6 }); if (stdout.trim()) return { text: stdout, via: 'pdftotext' }; } catch { /* not installed */ }
    if (!claude) throw new Error(`${path}: needs pdftotext or --live to read a PDF`);
    return { text: await claude.pdfText(readFileSync(path)), via: 'claude' };
  }
  return { text: readFileSync(path, 'utf8'), via: 'text' };
}

// Check one answer: every item separately, `votes` independent votes each. Quotes are verified by code; closed values compared by code.
export async function checkAnswer(items, work, { judge, lang, votes = 3, limit = 8 }) {
  const jobs = items.flatMap((it, i) => Array.from({ length: votes }, (_, r) => [i, r])); // closed items vote too: the unit conversion is Claude's
  const got = items.map(() => []);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, jobs.length) }, async () => {
    while (next < jobs.length) {
      const [i, r] = jobs[next++], it = items[i];
      const raw = await judge.raw(PROMPTS[it.kind]({ text: it.text, unit: it.unit, work }, lang), `chk-${it.kind}`, 'low', r);
      got[i].push(it.kind === 'closed' ? cleanClosed(raw, work, it) : cleanOpen(raw, work));
    }
  }));
  const results = got.map(decide);
  return { results, score: scoreOf(items, results), droppedQuotes: got.flat().filter(v => v?.dropped).length };
}
