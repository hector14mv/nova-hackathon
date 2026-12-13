// Stage 2, CHECK THE CHALLENGE: gates a challenge must pass before a company publishes it.
// "block" = do not publish; "warn" = a person should look. Every gate says what it measured.
import { build, candidateFiles, keyHits, localScore, say, scoreTen } from '../../src/engine.js';

const words = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9%]+/).filter(Boolean);
const grams = (t, n) => { const w = words(t), s = new Set(); for (let i = 0; i + n <= w.length; i++) s.add(w.slice(i, i + n).join(' ')); return s; };
// share of the secret's 8-word runs that also appear in what candidates get
const overlap = (secret, open) => { const a = grams(secret, 8); if (!a.size) return 0; const b = grams(open, 8); return [...a].filter(x => b.has(x)).length / a.size; };
const TRAP_WORDS = { duplicates: ['duplicate', 'repeated row', 'duplicad', 'repetid'], missing: ['missing value', 'empty value', 'valores vacios', 'valor vacio'], outliers: ['outlier', 'ten times', 'atipic', 'diez veces'], mixed_case: ['capital letters', 'in capitals', 'mayuscula'] };

export function challengeGates(c, ent, app) {
  const L = ent.lang, s = v => say(v, L), out = [];
  const gate = (id, name, pass, detail, level = 'block') => out.push({ id, name, pass: !!pass, level: pass ? 'ok' : level, detail });
  const files = candidateFiles(c, L), open = files.map(f => f.text || '').join('\n'), openN = open.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const brief = [s(c.task), s(c.deliver), ...c.look.map(s), ...c.qs.map(s)].join('\n');

  gate('G1', 'Complete brief', s(c.title) && s(c.task) && s(c.deliver) && c.look.length && s(c.qs[0]),
    `title ${!!s(c.title)}, task ${!!s(c.task)}, deliver ${!!s(c.deliver)}, ${c.look.length} review points, video question ${!!s(c.qs[0])}`);

  const crit = app.critOf(c), wantType = !ent.type || c.type === ent.type, wantCo = !ent.company || String(c.co || '').toLowerCase().includes(ent.company.toLowerCase());
  gate('G2', 'Matches the enterprise parameters', wantType && wantCo && crit.length === 5 && c.hours === ent.hours,
    `type ${c.type}${ent.type ? ` (asked ${ent.type})` : ''}, company "${c.co || ''}"${ent.company ? ` (asked "${ent.company}")` : ''}, ${crit.length} scoring criteria${ent.criteria?.length ? ' (company-written)' : ' (default for the job type)'}, ${c.hours} h`);

  const csvs = c.mats.filter(m => m.kind === 'csv');
  if (csvs.length) {
    const facts = csvs.flatMap(m => build(m.spec).facts);
    gate('G3', 'Planted causes are findable in the data', facts.every(f => f.clear),
      facts.map(f => `${f.when}=${f.equals} → ${f.column}: ${f.yes ? Math.round(f.inside * 100) + '% vs ' + Math.round(f.rest * 100) + '%' : f.inside.toFixed(1) + ' vs ' + f.rest.toFixed(1)}${f.clear ? '' : ' (not clear)'}`).join('; ') || 'no planted cause');
  }
  if (c.code) gate('G4', 'Code: starter fails, solution passes', c.check?.ok,
    c.check?.ran ? (c.check.ok ? `${c.check.fails} of ${c.check.total} tests fail with the starter, all pass with the solution` : c.check.problem) : 'could not run');

  // Leaks: what only the company may see must not reach the candidate zip.
  const leaks = [];
  const mo = overlap(s(c.model?.answer), open); if (mo > 0.1) leaks.push(`${Math.round(mo * 100)}% of the model answer`);
  const go = overlap(s(c.guide?.answer), open); if (go > 0.1) leaks.push(`${Math.round(go * 100)}% of the marking guide answer`);
  if (files.some(f => /solu(tion|cion)/i.test(f.path))) leaks.push('a solution file');
  if (c.code) for (const f of c.code.solution) { const start = c.code.files.find(x => x.name === f.name); const fixed = s(f.text).split('\n').filter(x => x.trim().length > 12 && !s(start?.text).includes(x)); if (fixed.some(x => open.includes(x))) leaks.push(`fixed lines of ${f.name}`); }
  for (const m of csvs) for (const q of m.spec.traps) { const w = (TRAP_WORDS[q.kind] || []).find(x => brief.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes(x)); if (w) leaks.push(`the brief names the "${q.kind}" flaw ("${w}")`); }
  for (const m of csvs) for (const e of m.spec.effects) for (const line of brief.split(/(?<=[.!?])\s+|\n/)) { const x = line.toLowerCase(); if (x.includes(String(e.equals).toLowerCase()) && x.includes(e.column.replace(/_/g, ' ').toLowerCase())) leaks.push(`the brief points at the planted cause: "${line.trim().slice(0, 90)}"`); }
  gate('G5', 'Nothing secret reaches candidates', !leaks.length, leaks.length ? leaks.join('; ') : `checked ${files.length} candidate files (${words(open).length} words)`);

  // The company's own answer must pass its own scoring. If it does not, the criteria or key points are wrong.
  const keys = (c.model?.keys || []).filter(k => s(k)), ma = s(c.model?.answer);
  if (ma) {
    const est = localScore(crit.map(s), ma, keys.map(s)), hits = keyHits(keys.map(s), ma).filter(x => x.hit).length, ten = scoreTen(est.total);
    gate('G6', 'Model answer passes its own scoring', ten >= 6 && (!keys.length || hits / keys.length >= 0.6),
      `offline estimate ${ten}/10, covers ${hits} of ${keys.length} of its own key points`, 'warn');
  } else gate('G6', 'Model answer passes its own scoring', false, 'no model answer: Claude scores without a reference', 'warn');
  gate('G7', 'A person approved the model answer', c.model?.ok === 1, c.model?.ok === 1 ? 'approved' : `draft (${c.model?.draft || 'prepared example'}): the company must read and approve it before publishing`, 'warn');
  if (c.src) gate('G8', 'Real company marked as unofficial', /unofficial demo|demo no oficial/i.test(openN), c.src);
  // data files are worked on, not read: only prose counts towards reading time
  const read = words(files.filter(f => !/\.csv$/i.test(f.path)).map(f => f.text || '').join('\n')).length, budget = Math.round(c.hours * 60 * 0.15 * 200);
  gate('G9', 'Reading fits the time box', read <= budget, `${read} words to read; budget ${budget} (15% of ${c.hours} h at 200 words/min)`, 'warn');
  return out;
}
