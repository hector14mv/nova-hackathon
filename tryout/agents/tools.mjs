// The agent's only capabilities. Each run gets its own private state and these in-process tools: no shell, files or network.
// Claude proposes, this code generates rows, measures effects, checks arithmetic and decides whether a draft may leave.
import { createSdkMcpServer, tool } from '@anthropic-ai/claude-agent-sdk';
import { build, cleanChallenge, cleanGuide, cleanSpec, csv, factText, say, TAG } from '../src/engine.js';
import { WORDS } from '../src/app/3-files.js';
import { analysisShape, datasetShape, draftShape, feasibilityShape, guideShape } from './schemas.mjs';
import { scenarioFacts } from './scenarios.mjs';

export const SERVER = 'tryout';
export const CHECKS = ['validate_challenge', 'validate_materials', 'check_solution_feasibility'];
const plain = s => String(s).normalize('NFKC').toLowerCase().replace(/[“”«»"'’‘*_`]/g, '').replace(/\s+/g, ' ').trim();
const words = s => String(s).trim().split(/\s+/).filter(Boolean).length;
const figures = s => (String(s).match(/\d+(?:[.,]\d+)*/g) || [])
  .flatMap(n => [n, n.replace(',', '.'), n.replace(/[.,](?=\d{3}\b)/g, '')]).map(Number).filter(Number.isFinite);

// A tiny arithmetic parser. Model text is never evaluated as code.
export function arithmetic(source) {
  const tokens = source.replace(/\s+/g, '').match(/\d+(?:\.\d+)?|[-+*/()]|./g) || [];
  let i = 0;
  const atom = () => {
    const x = tokens[i++];
    if (x === '-') return -atom();
    if (x === '(') { const v = sum(); if (tokens[i++] !== ')') throw Error('Unbalanced parentheses'); return v; }
    if (!/^\d/.test(x ?? '')) throw Error('Only numbers, + - * / and parentheses are allowed');
    return +x;
  };
  const product = () => { let v = atom(); while ('*/'.includes(tokens[i] || ' ')) v = tokens[i++] === '*' ? v * atom() : v / atom(); return v; };
  const sum = () => { let v = product(); while ('+-'.includes(tokens[i] || ' ')) v = tokens[i++] === '+' ? v + product() : v - product(); return v; };
  const value = sum();
  if (i !== tokens.length || !Number.isFinite(value)) throw Error('Invalid expression');
  return value;
}

export function createToolbox({ company, role, jobDescription, lang, hours, scenario, revision, onTool = () => {} }) {
  const state = { analysis: null, dataset: null, challenge: null, revision: 0, passed: {}, guide: null, trace: [] };
  const L = v => say(v, lang);
  const old = revision?.challenge?.dataset, kept = old && cleanSpec(old);
  if (kept) state.dataset = { name: String(old.name || 'data.csv'), ...kept };

  const files = () => {
    const c = state.challenge, code = c.code ? [...c.code.files, c.code.test] : [];
    return [
      ...c.mats.map(m => ({ name: m.name, kind: m.kind, columns: m.spec?.columns.map(x => x.name),
        text: m.kind === 'csv' ? csv(m.spec) : m.kind === 'doc' ? L(m.text) : m.blocks.map(x => L(x.text)).join('\n') })),
      ...code.map(f => ({ name: f.name, kind: 'code', text: L(f.text) }))
    ];
  };
  const facts = () => scenario ? scenarioFacts(scenario.mats) :
    state.challenge.mats.filter(m => m.spec).flatMap(m => build(m.spec).facts.map(f => factText(f).en));

  // One wrapper keeps the audit trail honest: it records what ran, for how long and what the code decided.
  const define = (name, description, shape, run) => tool(name, description, shape, async input => {
    const started = performance.now();
    let out;
    try { out = await run(input); } catch (error) { out = { passed: false, errors: [error.message] }; }
    const { note, ...visible } = out;
    const step = { tool: name, ok: out.passed, ms: Math.round(performance.now() - started), revision: state.revision,
      note: String(out.passed ? note || 'OK' : out.errors.join(' ')).slice(0, 400) };
    state.trace.push(step); onTool(step);
    return { content: [{ type: 'text', text: JSON.stringify(visible) }] };
  });
  const verdict = (name, errors, extra = {}) => {
    if (!errors.length) state.passed[name] = state.revision;
    return { passed: !errors.length, revision: state.revision, errors, ...extra };
  };
  const needDraft = () => { if (!state.challenge) throw Error('Save a draft with prepare_challenge_draft first.'); };

  const materials = scenario ? define('load_scenario',
    'Load the fixed fictional pilot for this role: its files and the figures already computed by code.', {}, () => ({
      passed: true, scenario: scenario.brief, files: scenario.mats.map(m => ({ name: m.name, text: L(m.text) })),
      computed: scenarioFacts(scenario.mats), note: scenario.mats.map(m => m.name).join(' · ')
    })) : define('generate_dataset',
    'Generate fictional rows from a description. Code creates the rows, plants each effect, strengthens it until it can be measured, adds the flaws and returns the measured answer key.',
    datasetShape, input => {
      const spec = cleanSpec(input);
      if (!spec) return { passed: false, errors: ['The description needs at least three valid columns.'] };
      const made = build(spec), errors = [];
      if (spec.effects.length < input.effects.length) errors.push('Some effects were dropped: "when" must be an earlier category or yesno column, "equals" one of its values and "column" a later number or yesno column.');
      for (const f of made.facts) if (!f.clear) errors.push(`The effect of ${f.when}=${f.equals} on ${f.column} cannot be measured. Use more rows, a more common value or a stronger factor.`);
      if (errors.length) return { passed: false, errors };
      const name = input.name.replace(/(\.\w+)?$/, '.csv');
      state.dataset = { name, ...spec };
      return { passed: true, file: name, rows: made.rows.length, columns: spec.columns.map(c => c.name), sample: csv(spec).split('\n').slice(0, 4),
        measuredEffects: made.facts.map(f => factText(f).en), flaws: made.flaws.map(f => f.en),
        note: `${name} · ${made.rows.length} rows · ${made.facts.length} measured effects` };
    });

  const tools = [
    define('analyze_job_description', 'Record your reading of the role. Code verifies that every quote appears in the posting and lists the skill keywords it detects on its own.', analysisShape, input => {
      const source = plain(jobDescription), missing = input.responsibilities.filter(r => !source.includes(plain(r.quote)));
      if (missing.length) return { passed: false, errors: missing.map(r => `Quote not found in the job description: "${r.quote}". Copy exact words.`) };
      const detected = Object.keys(WORDS).filter(k => WORDS[k].test(`${role}\n${jobDescription}`));
      state.analysis = input;
      return { passed: true, detectedSkills: detected, notInYourList: detected.filter(k => !input.skills.includes(k)), note: input.competencies.join(' · ') };
    }),
    materials,
    define('prepare_challenge_draft', 'Save the exercise. The current dataset or scenario files are attached automatically. Replaces the previous draft and invalidates its checks.', draftShape, input => {
      const clean = cleanChallenge({ ...input, company, role: role || state.analysis?.role, dataset: scenario ? null : state.dataset, ...(scenario ? { docs: [], screens: [], code: null } : {}) });
      if (!clean) return { passed: false, errors: ['Title and task are required.'] };
      if (scenario) clean.mats = scenario.mats;
      state.challenge = clean; state.revision++; state.guide = null;
      return { passed: true, revision: state.revision, files: files().map(f => f.name), note: `v${state.revision} · ${clean.title}` };
    }),
    define('validate_challenge', 'Check the saved draft: length, language, criteria, skill vocabulary, neutrality and scenario constraints.', {}, () => {
      needDraft();
      const c = state.challenge, errors = [], q = L(c.qs[0]), all = [c.title, c.task, c.deliver, ...c.look, q].join(' ');
      if (words(c.title) > 9) errors.push('Title: at most 6 words.');
      if (words(c.task) > 110) errors.push(`Task: ${words(c.task)} words. Use 2 to 4 short sentences.`);
      if (words(q) > 30 || !q.includes('?')) errors.push('Question: one question of at most 22 words.');
      if (new Set(c.look.map(plain)).size < 3) errors.push('Use at least three different criteria.');
      if (c.tags.some(k => !TAG[k]) || new Set(c.tags).size < 3) errors.push(`Tags must be 3 to 6 different keys from: ${Object.keys(TAG).join(', ')}.`);
      if (state.analysis && !c.tags.some(k => state.analysis.skills.includes(k))) errors.push('No tag matches the skills found in the job description.');
      for (const name of new Set([company, state.analysis?.company].filter(Boolean))) {
        if (plain(all).includes(plain(name))) errors.push(`Do not place ${name} inside the fictional case. Use an invented organisation.`);
      }
      const es = (all.match(/\b(el|la|los|las|de|que|una?|para|con)\b/gi) || []).length, en = (all.match(/\b(the|of|and|to|an?|for|with|is)\b/gi) || []).length;
      if (lang === 'es' ? en > es : es > en) errors.push(`Write the exercise in ${lang === 'es' ? 'Spanish' : 'English'}.`);
      if (scenario) {
        const fields = { task: c.task, deliver: c.deliver, question: q };
        for (const [field, rule, message] of scenario.rules) if (!rule.test(fields[field])) errors.push(`Scenario: ${message}.`);
        if (c.tags.length !== scenario.tags.length || scenario.tags.some(k => !c.tags.includes(k))) errors.push(`Scenario: the tags must be ${scenario.tags.join(', ')}.`);
      }
      return verdict('validate_challenge', errors);
    }),
    define('validate_materials', 'Check that the files exist, support the task, contain only fictional contacts and do not give the answer away.', {}, () => {
      needDraft();
      const c = state.challenge, list = files(), errors = [], names = list.map(f => f.name.toLowerCase());
      const visible = [c.title, c.task, c.deliver, ...c.look, L(c.qs[0]), ...list.filter(f => f.kind !== 'csv').map(f => f.text)].join('\n');
      if (!list.length) errors.push('The exercise has no materials.');
      if (['data', 'growth', 'sales'].includes(c.type) && !c.mats.some(m => m.spec)) errors.push(`A ${c.type} exercise needs generate_dataset before the draft.`);
      if (c.type === 'design' && !c.mats.some(m => m.kind === 'screen')) errors.push('A design exercise needs at least one screen.');
      if (c.type === 'eng' && !c.code) errors.push('An engineering exercise needs code with files, test and solution.');
      for (const ref of new Set(visible.match(/\b[\w-]+\.(?:csv|md|txt|sql|log|svg)\b/gi) || [])) {
        if (!names.includes(ref.toLowerCase())) errors.push(`${ref} is mentioned but not included. Files: ${names.join(', ') || 'none'}.`);
      }
      for (const mail of visible.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || []) {
        if (!/@(?:[\w-]+\.)*example\.(com|org|net)\.?$/i.test(mail)) errors.push(`Use an example.com address instead of ${mail}.`);
      }
      for (const link of visible.match(/https?:\/\/[^\s)]+/g) || []) {
        if (!/^https?:\/\/(?:[\w-]+\.)*example\.(com|org|net)\b/i.test(link)) errors.push(`Remove the external link ${link}.`);
      }
      for (const f of list) if (f.kind === 'doc' && words(f.text) > 260) errors.push(`${f.name}: ${words(f.text)} words. Use at most 220.`);
      // A sentence that names both sides of a planted cause would hand over the answer.
      for (const e of c.mats.flatMap(m => m.spec?.effects || [])) for (const sentence of visible.split(/[.\n]/)) {
        if (!['yes', 'no'].includes(e.equals) && plain(sentence).includes(plain(e.equals)) && sentence.includes(e.column)) {
          errors.push(`This sentence gives away a planted cause: "${sentence.trim().slice(0, 120)}".`);
        }
      }
      return verdict('validate_materials', errors, { files: list.map(f => f.name), note: list.map(f => f.name).join(' · ') });
    }),
    define('check_solution_feasibility', 'Test a solution path: every criterion is covered, each piece of evidence exists, the arithmetic is right and the work fits the time limit.', feasibilityShape, input => {
      needDraft();
      const c = state.challenge, errors = [], sources = [...files(), { name: 'task', kind: 'doc', text: `${c.task} ${c.deliver}` }];
      c.look.forEach((x, i) => { if (!input.steps.some(s => s.criterion === i + 1)) errors.push(`No step covers criterion ${i + 1}: "${x}".`); });
      for (const s of input.steps) {
        const f = sources.find(x => x.name.toLowerCase() === s.source.toLowerCase());
        if (!f) { errors.push(`Unknown source ${s.source}. Use: ${sources.map(x => x.name).join(', ')}.`); continue; }
        const found = f.columns ? s.evidence.split(/[^\p{L}\p{N}_]+/u).some(k => f.columns.includes(k)) : plain(f.text).includes(plain(s.evidence));
        if (!found) errors.push(`${s.source} does not contain "${s.evidence}".`);
      }
      const given = [...sources.flatMap(f => figures(f.text)), ...facts().flatMap(figures)];
      // Small counts and unit conversions are fine. Any other figure must come from the files or the measured facts.
      const known = new Set([...given, ...given.map(n => n / 100), 60, 100, 1000, ...Array(13).keys()]);
      for (const x of input.calculations) {
        try {
          const value = arithmetic(x.expression), stray = [...new Set(figures(x.expression).filter(n => !known.has(n)))];
          if (Math.abs(value - x.result) > Math.max(0.06, Math.abs(value) * 0.01)) errors.push(`${x.label}: ${x.expression} = ${+value.toFixed(3)}, not ${x.result}.`);
          if (stray.length) errors.push(`${x.label}: ${stray.join(', ')} does not appear in the materials.`);
          known.add(x.result).add(value);
        } catch (error) { errors.push(`${x.label}: ${error.message}.`); }
      }
      // Keep a quarter of the window for recording. A window of days is still a few hours of work.
      const minutes = input.steps.reduce((a, s) => a + s.minutes, 0), limit = Math.min(hours * 45, 360);
      if (minutes > limit) errors.push(`The solution takes ${minutes} minutes. Reduce the scope to ${limit} or less.`);
      return verdict('check_solution_feasibility', errors, { minutes, limit, note: `${minutes} / ${hours * 60} min · ${input.calculations.length} calculations verified` });
    }),
    define('prepare_evaluation_guide', 'Save the private marking guide and interview follow-ups. Accepted only when the current draft has passed all three checks.', guideShape, input => {
      needDraft();
      const pending = CHECKS.filter(k => state.passed[k] !== state.revision);
      if (pending.length) return { passed: false, errors: [`Revision ${state.revision} has not passed: ${pending.join(', ')}.`] };
      const guide = cleanGuide({ criteria: input.criteria.map(c => c.what), weak: input.criteria.map(c => c.weak),
        strong: input.criteria.map(c => c.strong), answer: input.answer, followups: input.followups });
      if (!guide) return { passed: false, errors: ['The guide needs complete criteria and an answer.'] };
      state.guide = guide;
      return { passed: true, revision: state.revision, note: `${guide.rubric.length} criteria · ${guide.followups.length} follow-ups` };
    })
  ];

  return {
    state, tools, names: tools.map(t => t.name),
    server: createSdkMcpServer({ name: SERVER, version: '1.0.0', tools, alwaysLoad: true }),
    // Code has the last word. A confident final message cannot release a draft that skipped a check.
    result() {
      if (!state.challenge || !state.analysis || !state.guide || CHECKS.some(k => state.passed[k] !== state.revision)) return null;
      return { ...state.challenge, guide: state.guide, competencies: state.analysis.competencies, employer: state.analysis.company, hours };
    }
  };
}
