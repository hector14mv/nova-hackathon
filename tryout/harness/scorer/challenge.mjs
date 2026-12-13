// Stage 1, BUILD: from the enterprise's parameters to a finished challenge, the same steps as the app
// (src/app/6-company.js gen + doGuide + doModel): challenge -> code check -> one fix -> marking guide -> model answer.
// Without Claude it starts from a prepared example, so the rest of the harness still runs.
import { checkCode, cleanChallenge, cleanGuide, cleanModel, compact, factsText } from '../../src/engine.js';

const clone = v => structuredClone(v);

export async function buildChallenge(ent, { claude, app }) {
  const L = ent.lang, trace = [], step = async (name, fn) => { const t0 = Date.now(); const out = await fn(); trace.push({ step: name, ok: !!out, ms: Date.now() - t0 }); return out; };
  let c = null, source = '';

  // Live: Claude designs the challenge from the job description (the enterprise's own, or the example's posting).
  const exJd = ent.example && app.JD.find(x => x.k === ent.example)?.jd, jd = ent.jd || (exJd ? (typeof exJd === 'object' ? exJd[L] : exJd) : '');
  if (claude && jd) {
    c = await step('challenge (Claude)', async () => cleanChallenge(await claude.ask('challenge', { jd }, L, ent.hours)));
    if (c) source = `claude:${claude.model}`;
  }
  if (!c && ent.example) {
    const j = app.JD.find(x => x.k === ent.example);
    if (!j) throw new Error(`example "${ent.example}" not found; try one of ${app.JD.map(x => x.k).join(', ')}`);
    c = clone(j.c); source = `example:${ent.example}`;
    if (j.c.src && !c.src) c.src = j.c.src;
  }
  if (!c && ent.seedRole) {
    const r = app.SEED.roles[ent.seedRole];
    if (!r) throw new Error(`seed role "${ent.seedRole}" not found; try one of ${Object.keys(app.SEED.roles).join(', ')}`);
    c = clone(r); source = `seed:${ent.seedRole}`;
  }
  if (!c) throw new Error('No challenge: give "jd" and run with --live, or set "example" / "seedRole" in the enterprise file.');

  // The enterprise's parameters win over whatever the challenge came with.
  Object.assign(c, { hours: ent.hours, days: ent.replyDays, deadline: ent.deadline, format: ent.format, policy: ent.policy, answers: ent.answers });
  if (ent.company && !c.co) c.co = ent.company;
  if (ent.criteria?.length) c.crit = ent.criteria;

  if (c.code) {
    c.check = await step('code check', () => checkCode(c.code));
    if (c.check.ran && !c.check.ok && claude) {
      const z = await step('code fix (Claude)', async () => cleanChallenge(await claude.ask('fix', { challenge: JSON.stringify(compact(c, L)), problem: c.check.problem }, L, ent.hours)));
      if (z?.code) { const k = await checkCode(z.code); if (k.ok) Object.assign(c, { code: z.code, check: k }); }
    }
  }
  const facts = () => factsText(c, L).join('\n') || 'None.';
  if (!c.guide && claude) c.guide = await step('marking guide (Claude)', async () => cleanGuide(await claude.ask('guide', { challenge: JSON.stringify(compact(c, L)), facts: facts() }, L, ent.hours)));
  if (claude && (!c.model || ent.redraftModel)) {
    const m = await step('model answer (Claude)', async () => cleanModel(await claude.ask('model', { challenge: JSON.stringify(compact(c, L)), facts: facts() }, L, ent.hours)));
    if (m) c.model = m;
  }
  if (!c.model) { // the app's offline draft (draftModel in 2-models.js): marking guide answer + strong descriptions
    const g = c.guide; c.model = { ok: 0, draft: 'local', answer: g?.answer || '', keys: (g?.rubric?.length ? g.rubric.map(r => r.strong || r.what) : c.look || []).slice(0, 5) };
  }
  return { c, source, trace };
}
