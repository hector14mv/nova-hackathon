// POST /api/generate-tryout: runs the Claude Agent SDK generator and streams its real progress as JSON lines.
// {type:'stage'} and {type:'tool'} while it works, then one {type:'result'} or {type:'error'}.
// The runtime needs a child process, so this route lives in the Node server (dev.mjs). See "How Claude powers Tryout".
import { requestSchema } from '../agents/schemas.mjs';

const HOUR = 3600e3;
export function tryoutGenerator({ env = process.env, generate, sessions, stage, limits = { hourly: 30, parallel: 2 } } = {}) {
  const hits = [];
  let active = 0;
  return async (req, res) => {
    const json = (status, body) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(body)); };
    if (req.method !== 'POST' || !/^application\/json\b/i.test(req.headers['content-type'] || '')) return json(405, { error: 'method' });
    // The editor calls from its own page. Any other client needs a session that an employer approved in the browser.
    const { origin, host } = req.headers, browser = !!origin && URL.parse(origin)?.host === host;
    if (origin && !browser) return json(403, { error: 'origin' });
    const account = browser ? null : sessions?.get(req.headers['x-tryout-session']);
    if (!browser && account?.role !== 'employer') return json(403, { error: 'employer_session' });
    let input;
    try {
      const body = JSON.parse(req.body);
      // A linked assistant always generates for the company that approved it, whatever the model wrote.
      input = requestSchema.parse(account ? { ...body, company: account.subject, scenario: undefined, revision: undefined } : body);
    } catch { return json(400, { error: 'input' }); }
    if (env.TRYOUT_AGENT === 'off') return json(503, { error: 'disabled' });
    // A hosted server never borrows a developer's login: it needs its own key.
    if (env.VERCEL && !env.ANTHROPIC_API_KEY) return json(503, { error: 'no_credentials' });
    const now = Date.now();
    while (hits.length && now - hits[0] > HOUR) hits.shift();
    if (active >= limits.parallel || hits.length >= limits.hourly) return json(429, { error: 'limit' });
    hits.push(now); active++;
    const stop = new AbortController();
    res.on('close', () => stop.abort());
    res.writeHead(200, { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
    const emit = event => { if (!res.writableEnded && !res.destroyed) res.write(JSON.stringify(event) + '\n'); };
    try {
      generate ??= (await import('../agents/tryout-generator.mjs')).generateTryout;
      const { challenge, run } = await generate(input, { emit, signal: stop.signal });
      if (!account) emit({ type: 'result', challenge, run });
      else {
        // The assistant gets a summary and a link. The marking guide and hidden causes open only in the employer's editor.
        const { token, expires } = stage({ generated: true, challenge, run });
        const { title, task, deliver, look, qs, tags, competencies, hours, mats } = challenge;
        emit({ type: 'result', token, expires, run, summary: { company: account.subject, role: input.role, title, task, deliver, criteria: look, questions: qs, skills: tags, competencies,
          timeLimitHours: hours, materials: mats.map(m => m.name) } });
      }
    } catch (error) {
      if (!error.code) console.error('generate-tryout', error.message);
      emit({ type: 'error', code: error.code && /^[a-z_]+$/.test(error.code) ? error.code : 'agent' });
    } finally { active--; res.end(); }
  };
}
export default tryoutGenerator();
