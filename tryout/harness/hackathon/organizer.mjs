// Stage A, ORGANIZER: from a company's parameters to a hiring hackathon plan.
// Tracks (one per role, each with real Tryout challenges), seats, shortlist, schedule, rules, weighted rubric, gates.
import { b, say } from '../../src/engine.js';
import { challengeGates } from '../scorer/gates.mjs';
import { PROTECTED } from './screening.mjs';

// The expert rubric for individual work. Same 0/3/5/8/10 levels as Tina's scorer; the company weights it.
export const DIMS = {
  delivers: b('Entrega: entrega exactamente lo que se pide y funciona o decide: un arreglo que funciona, un prototipo o la recomendación en las primeras frases', 'Delivers: hands in exactly what was asked, and it works or decides: a running fix, a prototype, or the recommendation in the first sentences'),
  insight: b('Hallazgo: encuentra el problema real escondido en los materiales, no el obvio', 'Insight: finds the real problem hidden in the materials, not the obvious one'),
  evidence: b('Pruebas: cada afirmación se apoya en una cifra de los materiales', 'Evidence: backs every claim with a figure from the materials'),
  decisions: b('Decisiones: dice qué dejó fuera y por qué, y el alcance cabe en el tiempo', 'Decisions: says what they left out and why, and the scope fits the time box'),
  clarity: b('Claridad: alguien no experto entiende el problema, la respuesta y la prueba en una lectura', 'Clarity: a non-expert understands the problem, the answer and the proof in one read'),
};
export const DEFAULT_WEIGHTS = { delivers: 30, insight: 25, evidence: 20, decisions: 15, clarity: 10 };

const pad = n => String(n).padStart(2, '0');
const clock = (start, h) => { const d = new Date(Date.parse(start) + h * 3600e3); return `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };

// Seats per role in proportion to hires (largest remainder), at least one per role.
function seats(total, hires) {
  const sum = hires.reduce((a, n) => a + n, 0), raw = hires.map(h => (total * h) / sum), out = raw.map(x => Math.max(1, Math.floor(x)));
  let left = total - out.reduce((a, n) => a + n, 0);
  for (const i of raw.map((x, i) => [x - Math.floor(x), i]).sort((p, q) => q[0] - p[0]).map(x => x[1])) { if (left <= 0) break; out[i]++; left--; }
  return out;
}

export function findChallenge(app, id) {
  const r = app.SEED.roles[id]; if (r) return structuredClone({ ...r, id });
  const j = app.JD.find(x => x.k === id); if (j) return structuredClone({ ...j.c, id });
  throw new Error(`challenge "${id}" not found; seed roles: ${Object.keys(app.SEED.roles).join(', ')}; examples: ${app.JD.map(x => x.k).join(', ')}`);
}

export function planHackathon(h, app) {
  const L = h.lang, s = v => say(v, L), w = { ...DEFAULT_WEIGHTS, ...(h.weights || {}) }, wsum = Object.values(w).reduce((a, n) => a + n, 0);
  const rubric = Object.entries(DIMS).map(([key, text]) => ({ key, text: s(text), w: w[key] / wsum }));
  const seat = seats(h.participants, h.roles.map(r => r.hires));
  const tracks = h.roles.map((r, i) => {
    const challenges = r.built.map(c0 => {
      const c = structuredClone(c0);
      Object.assign(c, { hours: h.challengeHours, days: h.replyDays, crit: rubric.map(x => x.text) });
      return c;
    });
    return { role: r.role, hires: r.hires, seats: seat[i], shortlist: Math.min(seat[i], r.hires * h.shortlistPerHire), filters: { ...(h.filters || {}), ...(r.filters || {}) }, origin: r.origin, challenges };
  });

  const D = h.durationHours, at = x => clock(h.start, x);
  const schedule = [
    [0, 'Doors, identity check, rules'], [0.5, 'Challenges open: each candidate takes one challenge of their track'],
    [Math.round(D * 0.4), 'Checkpoint: office hours with the company (questions about the brief only)'],
    [D - 2, 'Hand-in closes (no late submissions)'], [D - 2, 'AI judge ranks every submission, blind'],
    [D - 1.5, 'Company reads the shortlist blind, side by side'], [D, `Results + interview invitations; feedback to everyone within ${h.replyDays} days`],
  ].map(([t, label]) => ({ at: at(t), label }));
  const rules = [
    `${h.challengeHours} h of work per challenge, inside a ${D} h event.`, 'Individual work. AI tools are allowed and must be declared in the hand-in.',
    'Judged blind on the rubric below: names, schools and photos are hidden until the company invites you.', 'You keep your work. The company may not use it without paying you.',
    `Every candidate gets written feedback within ${h.replyDays} days.`,
    'First filter, from the CV and job facts only: field of background, years in it, location, languages, work permit. If the CV does not say, it is checked with you; it never rejects you.',
  ];
  const minutes = h.minutesPerReview, shortlisted = tracks.reduce((a, t) => a + t.shortlist, 0);
  const reviewLoad = { minutesPerReview: minutes, readAll: h.participants * minutes, readShortlist: shortlisted * minutes, note: 'ASSUMED minutes per human review' };

  const gates = [];
  const gate = (id, name, pass, detail, level = 'block') => gates.push({ id, name, pass: !!pass, level: pass ? 'ok' : level, detail });
  gate('H1', 'Every role has at least one challenge', tracks.every(t => t.challenges.length), tracks.map(t => `${t.role}: ${t.challenges.length}`).join('; '));
  gate('H2', 'Weights are the company\'s and add up', wsum > 0 && Object.values(w).every(x => x >= 0), rubric.map(x => `${x.key} ${Math.round(x.w * 100)}%`).join(', '));
  gate('H3', 'Challenges fit inside the event', h.challengeHours <= D / 2, `${h.challengeHours} h of work in a ${D} h event`);
  const fkeys = [...Object.keys(h.filters || {}), ...h.roles.flatMap(r => Object.keys(r.filters || {}))];
  gate('H5', 'Filters use job facts only', !fkeys.some(k => PROTECTED.test(k)), fkeys.length ? [...new Set(fkeys)].join(', ') : 'no filters');
  gate('H4', 'Shortlist is smaller than the field', tracks.every(t => t.shortlist < t.seats), tracks.map(t => `${t.role}: ${t.shortlist} of ${t.seats}`).join('; '), 'warn');
  for (const t of tracks) for (const c of t.challenges) for (const g of challengeGates(c, { lang: L, hours: h.challengeHours, company: h.company, criteria: c.crit }, app))
    if (!['G7'].includes(g.id)) gates.push({ ...g, id: `${c.id}/${g.id}`, name: `${s(c.title)}: ${g.name}` });
  return { rubric, tracks, schedule, rules, reviewLoad, gates };
}
