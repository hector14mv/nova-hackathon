// Stage 5, REPORT: one Markdown page a person reads, one JSON an agent reads.
import { say, scoreTen } from '../../src/engine.js';
import { ten } from './score.mjs';

const mark = p => (p === true ? '✅ pass' : p === false ? '❌ fail' : '— info');
const lvl = g => (g.pass ? '✅ pass' : g.level === 'block' ? '❌ block' : '⚠️ warn');
const cell = v => String(v ?? '').replace(/\|/g, '/').replace(/\s*\n\s*/g, ' ');

export function renderReport(r, prev) {
  const L = r.enterprise.lang, s = v => say(v, L), c = r.challenge, o = [];
  // change since the previous run of the same enterprise file
  const before = (list, x) => { const a = list?.find(p => p.id === x.id); return a && a.value !== x.value ? ` (before: ${a.value})` : ''; };
  o.push(`# Tryout harness: ${r.enterprise.name}`, `Run ${r.at} · challenge from **${r.source}** · scorers: ${Object.keys(r.scorecards).join(', ')} · verdict **${r.verdict.toUpperCase()}**`,
    `All numbers below are MEASURED by this run on fictional data. Thresholds are ASSUMED (see \`harness/scorer/score.mjs\`).`);

  o.push('## 1. What the enterprise asked for', '| Parameter | Value |', '| --- | --- |',
    ...Object.entries({ Company: r.enterprise.company, Language: L, 'Time box': `${r.enterprise.hours} h`, 'Job type': r.enterprise.type || 'from the job description', Criteria: r.enterprise.criteria?.length ? 'written by the company' : 'default for the job type', Deadline: r.enterprise.deadline, Format: r.enterprise.format, 'Reply to everyone within': `${r.enterprise.replyDays} days`, Eligibility: Object.entries(r.enterprise.eligibility || {}).map(([k, v]) => `${k}: ${v}`).join(', ') || 'none' })
      .map(([k, v]) => `| ${k} | ${cell(v)} |`));

  o.push('## 2. The challenge that was built', `**${cell(s(c.title))}** (${c.type}, ${cell(c.co)}) — ${cell(s(c.task))}`, '', `Hand in: ${cell(s(c.deliver))}`, '',
    'Scoring criteria:', ...r.criteria.map((k, i) => `${i + 1}. ${k}`), '', `Model answer key points (${c.model?.ok === 1 ? 'approved' : 'not approved yet'}):`, ...r.keys.map(k => `- ${k}`));
  if (r.trace.length) o.push('', 'Build steps: ' + r.trace.map(t => `${t.step} ${t.ok ? '✓' : '✗'} (${(t.ms / 1000).toFixed(1)} s)`).join(' → '));

  o.push('## 3. Is the challenge fit to publish?', '| | Gate | Result | Measured |', '| --- | --- | --- | --- |', ...r.gates.map(g => `| ${g.id} | ${g.name} | ${lvl(g)} | ${cell(g.detail)}${prev?.gates?.find(p => p.id === g.id && p.pass !== g.pass) ? ' (changed since last run)' : ''} |`));

  o.push('## 4. Is the scoring fair and accurate?');
  for (const [name, rows] of Object.entries(r.scorecards)) {
    o.push(`### Scorer: ${name === 'claude' ? `Claude (${r.model}), the score candidates and companies see` : 'offline estimate (no AI), shown when Claude is not available'}`,
      '| | Rule | Result | Measured | Target |', '| --- | --- | --- | --- | --- |', ...rows.map(x => `| ${x.id} | ${x.rule} | ${mark(x.pass)} | ${cell(x.value)}${before(prev?.scorecards?.[name], x)} | ${x.target} |`));
  }

  o.push('## 5. Every submission', `| Submission | What it is | ${Object.keys(r.scorecards).map(k => `${k} /10`).join(' | ')} | True score | Key points | Missed (Claude) |`, `| --- | --- | ${Object.keys(r.scorecards).map(() => '---').join(' | ')} | --- | --- | --- |`,
    ...r.submissions.map(x => `| ${x.id} | ${cell(x.note)} | ${Object.keys(r.scorecards).map(k => (x.scores[k] ? ten(x.scores[k].total) : '–')).join(' | ')} | ${x.label ? ten(x.label.pts.reduce((a, n) => a + n, 0) * 2) : ''} | ${x.scores.claude?.kh ? `${x.scores.claude.kh.reduce((a, n) => a + n, 0)}/${x.scores.claude.kh.length}` : x.scores.local?.kh ? `${x.scores.local.kh.reduce((a, n) => a + n, 0)}/${x.scores.local.kh.length} (est.)` : ''} | ${cell(x.scores.claude?.miss || '')} |`));

  if (r.cost) o.push('## 6. Cost', `${r.cost.calls} Claude calls (${r.cost.cached} from cache, ${r.cost.failed} failed, ${r.cost.capped} skipped by the cap). ${r.cost.inTok} input + ${r.cost.outTok} output tokens ≈ **$${r.cost.usd.toFixed(2)}** (list price, ${r.model}).`);
  o.push('## What to do next', ...r.next.map(x => `- ${x}`));
  return o.join('\n\n').replace(/\n\n(\||- |\d+\. )/g, '\n$1') + '\n';
}

export function nextSteps(r) {
  const n = [];
  for (const g of r.gates.filter(g => !g.pass)) n.push(`${g.level === 'block' ? 'Fix before publishing' : 'Check'}: ${g.name} — ${g.detail}`);
  for (const [k, rows] of Object.entries(r.scorecards)) for (const x of rows.filter(x => x.pass === false)) n.push(`Scorer "${k}" fails ${x.id} (${x.rule}): ${x.value}, target ${x.target}`);
  if (!r.scorecards.claude) n.push('Run again with `--live` to grade the Claude scorer, the one people see (needs ANTHROPIC_API_KEY in tryout/.env).');
  return n.length ? n : ['Nothing blocking. Change one thing (a criterion, a key point, the score prompt), run again, and compare.'];
}
export { scoreTen };
