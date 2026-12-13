// Stage B, EXPERT JUDGE: Tina's scorer re-used as it is (exact quotes, no quote no points, model answer and
// key points, blind), with the hackathon rubric as its 5 criteria. Only the total changes: weighted by the company.
import { cleanScore, localScore, say } from '../../src/engine.js';

export const weighted = (pts, rubric) => Math.round(pts.reduce((a, p, i) => a + p * rubric[i].w, 0) * 10); // 0-100, shown /10

export function makeJudge(c, plan, L, claude) {
  const s = v => say(v, L), crit = plan.rubric.map(x => x.text), keys = (c.model?.keys || []).map(s).filter(Boolean), model = s(c.model?.answer);
  const input = work => ({ role: s(c.role), task: s(c.task), criteria: crit, ...(model ? { model, keys } : {}), work });
  return {
    async score(work, rep = 0) {
      if (!claude) { const v = localScore(crit, work, keys); return { k: 'local', pts: v.pts, q: v.q, why: v.why.map(s), miss: '', total: weighted(v.pts, plan.rubric) }; }
      const raw = await claude.ask('score', input(work), L, c.hours, rep), v = cleanScore(raw, crit.length, work, keys.length);
      return v ? { ...v, total: weighted(v.pts, plan.rubric), equalTotal: v.total } : null;
    },
    // Two interview questions about this candidate's own decisions (the product's "questions" prompt).
    async questions(work) {
      if (!claude) return [];
      const v = await claude.ask('questions', { task: s(c.task), built: work, cut: '', own: '' }, L, c.hours);
      return (v?.questions || []).filter(q => typeof q === 'string').slice(0, 2);
    },
  };
}
