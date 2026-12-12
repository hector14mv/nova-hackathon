// POST /api/claude {kind, input, lang, hours}: streams Claude's answer as plain text.
// Prompts are built here from src/engine.js, so this is not an open proxy to the API.
import Anthropic from '@anthropic-ai/sdk';
import { promptFor } from '../src/engine.js';

export const config = { maxDuration: 300 };
const MODEL = 'claude-opus-5-5', HOUR = 3600e3, PER_PERSON = 40, PER_INSTANCE = 400;
const hits = new Map(); // per server instance: slows abuse down, the real cap is the spend limit in the Console
function allowed(ip) {
  const now = Date.now(); for (const [k, v] of hits) { const left = v.filter(t => now - t < HOUR); left.length ? hits.set(k, left) : hits.delete(k); }
  const mine = hits.get(ip) || []; if (mine.length >= PER_PERSON || [...hits.values()].reduce((a, v) => a + v.length, 0) >= PER_INSTANCE) return false;
  hits.set(ip, [...mine, now]); return true;
}

export default async function handler(req, res) {
  const fail = (status, error) => { if (!res.headersSent) { res.statusCode = status; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ error })); } else res.end(`\n\u0000${error}`); };
  if (req.method !== 'POST') return fail(405, 'method');
  const { origin, host } = req.headers; if (origin && URL.parse(origin)?.host !== host) return fail(403, 'origin');
  if (!process.env.ANTHROPIC_API_KEY) return fail(501, 'no_key');
  let body; try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { return fail(400, 'json'); }
  if (!body || typeof body !== 'object' || JSON.stringify(body).length > 80000) return fail(400, 'input');
  const prompt = promptFor(String(body.kind), body.input, body.lang, body.hours); if (!prompt) return fail(400, 'kind');
  if (!allowed(String(req.headers['x-real-ip'] || req.socket?.remoteAddress || ''))) return fail(429, 'limit');
  const stop = new AbortController(); res.on('close', () => stop.abort());
  try {
    const client = new Anthropic(), small = ['profile', 'questions', 'score', 'model'].includes(body.kind);
    const stream = client.beta.messages.stream({
      model: MODEL, max_tokens: 32000, thinking: { type: 'adaptive' }, output_config: { effort: small ? 'low' : 'medium' },
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      messages: [{ role: 'user', content: prompt }],
    }, { signal: stop.signal });
    stream.on('text', delta => { if (!res.headersSent) { res.statusCode = 200; res.setHeader('content-type', 'text/plain; charset=utf-8'); res.setHeader('cache-control', 'no-store'); } res.write(delta); });
    const msg = await stream.finalMessage();
    if (msg.stop_reason === 'refusal') return fail(502, 'refused');
    if (msg.stop_reason === 'max_tokens') return fail(502, 'too_long');
    if (!res.headersSent) return fail(502, 'empty');
    res.end();
  } catch (e) {
    if (stop.signal.aborted) return;
    if (e instanceof Anthropic.RateLimitError) return fail(429, 'limit');
    if (e instanceof Anthropic.AuthenticationError) return fail(501, 'bad_key');
    if (e instanceof Anthropic.APIError) { console.error('claude', e.status, e.type); return fail(502, 'api'); }
    console.error(e); return fail(500, 'server');
  }
}
