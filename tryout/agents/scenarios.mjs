// Fixed fictional grounding for the guided demo. The prepared memo, PDF and narrated clip describe exactly this pilot,
// so the browser names a scenario and the server supplies its files. Neither the client nor the model can edit them.
import { SROLES } from '../src/app/2-data.js';
import { jobsInfo } from '../src/app/3-openings.js';
import { say } from '../src/engine.js';

const role = SROLES.find(r => r.id === 'bcn');
export const SCENARIOS = {
  'prosper-pilot': {
    mats: role.mats,
    // Fixed so the match percentage the presenter rehearsed does not change between runs.
    tags: ['analytics', 'ai', 'voice', 'health', 'experiments', 'sql'],
    brief: `An invented clinic ran a two-week simulated pilot of an AI voice agent for appointment reminders, compared with SMS.
On Monday the clinic decides whether to take the voice agent to another site. Missed appointments and front desk workload pull in different directions.`,
    constraints: [
      'Keep this decision, this clinic and these two files. Do not add docs, data or numbers of your own.',
      'Mention in the task the appointment reminders, the pilot comparison, the Monday decision and the front desk workload.',
      'The deliverable is a one-page recommendation that includes one metric and one stopping rule.',
      'The video question asks whether the candidate would expand the pilot on Monday and asks them to defend it with two figures.',
      'The skill tags are analytics, ai, voice, health, experiments and sql.',
      'One criterion covers differences between visit types, one the front desk workload, one a bounded next test. Word them yourself without revealing the result.'
    ],
    rules: [
      ['task', /recordatorio|reminder/i, 'the task must mention the appointment reminders'],
      ['task', /lunes|monday/i, 'the task must mention the Monday decision'],
      ['task', /recepci[oó]n|front desk|reception/i, 'the task must mention front desk workload'],
      ['deliver', /p[aá]gina|page/i, 'the deliverable must be one page'],
      ['deliver', /m[eé]trica|metric/i, 'the deliverable must ask for a metric'],
      ['deliver', /parada|parar|detener|stop/i, 'the deliverable must ask for a stopping rule'],
      ['question', /ampl[ií]|extend|escal|expand|scale|roll/i, 'the question must ask whether to expand the pilot'],
      ['question', /lunes|monday/i, 'the question must refer to Monday'],
      ['question', /dos (cifras|datos|n[uú]meros)|two (figures|numbers)/i, 'the question must ask for two figures']
    ]
  }
};

// Ground truth is computed here, never by the model.
export function scenarioFacts(mats) {
  const [head, ...rows] = say(mats.find(m => m.name.endsWith('.txt')).text, 'en').trim().split('\n').map(r => r.split(','));
  const data = rows.map(r => Object.fromEntries(head.map((k, i) => [k, i > 1 ? +r[i] : r[i]])));
  const sum = (rows, k) => rows.reduce((a, r) => a + r[k], 0);
  const voice = data.filter(r => r.channel === 'voice'), sms = data.filter(r => r.channel === 'sms');
  const extra = sum(voice, 'handoffs') - sum(sms, 'handoffs');
  return [
    ...data.map(r => `${r.visit} / ${r.channel}: ${r.missed} missed of ${r.appointments} (${r.missed / r.appointments * 100}%), ${r.handoffs} handoffs`),
    ...[['sms', sms], ['voice', voice]].map(([k, r]) => `overall ${k}: ${sum(r, 'missed')} missed of ${sum(r, 'appointments')} (${sum(r, 'missed') / sum(r, 'appointments') * 100}%), ${sum(r, 'handoffs')} handoffs`),
    `voice adds ${extra} handoffs, ${extra * 6} front desk minutes at 6 minutes each`
  ];
}

// The same request the guided demo sends, for the terminal script and tests.
export const guidedRequest = (lang = 'es') => ({
  company: role.co, role: say(role.role, lang), jobDescription: `${role.co}, ${say(role.role, lang)}, ${jobsInfo.bcn[0]}.\n\n${say(jobsInfo.bcn[1], lang)}`,
  language: lang, timeLimitHours: role.hours, scenario: 'prosper-pilot'
});
