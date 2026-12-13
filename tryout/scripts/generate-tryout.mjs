// Run the real agent from a terminal and print its tool trace.
// npm run agent                      the guided Prosper AI scenario
// npm run agent -- shakers en        another job from src/examples.js, in Spanish (es) or English (en)
import { JD } from '../src/examples.js';
import { say } from '../src/engine.js';
import { guidedRequest } from '../agents/scenarios.mjs';
import { generateTryout } from '../agents/tryout-generator.mjs';

const [key = 'demo', lang = 'es'] = process.argv.slice(2);
const job = JD.find(j => j.k === key);
if (key !== 'demo' && !job) throw Error('Unknown job. Use demo or ' + JD.map(j => j.k).join(', '));
const input = key === 'demo' ? guidedRequest(lang) :
  { company: job.c.co, role: say(job.c.role, lang), jobDescription: say(job.jd, lang), language: lang, timeLimitHours: 2 };
const started = Date.now(), clock = () => ((Date.now() - started) / 1000).toFixed(1).padStart(6) + 's';
try {
  const { challenge: c, run } = await generateTryout(input, {
    emit: e => console.log(clock(), e.type === 'stage' ? `▸ ${e.stage}` : `  ${e.ok ? '✓' : '✗'} ${e.tool} · ${e.note}`)
  });
  console.log(JSON.stringify({ ...run, trace: run.trace.length + ' tool calls', title: c.title, task: c.task, deliver: c.deliver, look: c.look,
    question: c.qs[0], tags: c.tags, competencies: c.competencies, files: c.mats.map(m => m.name), followups: c.guide.followups }, null, 2));
} catch (error) {
  console.error(clock(), 'failed:', error.code || error.message);
  process.exitCode = 1;
}
