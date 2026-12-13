// Claude for the harness: same request as api/claude.js (model, adaptive thinking, effort, server-side fallback),
// plus what an evaluation needs: a hard cap on calls, a disk cache (re-runs are free and repeatable) and a cost log.
import Anthropic from '@anthropic-ai/sdk';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseJson, promptFor } from '../../src/engine.js';

// $ per million tokens (input, output). Thinking is billed as output.
const PRICE = { 'claude-opus-5-5': [4, 20], 'claude-sonnet-5-5': [2, 10], 'claude-haiku-5-5': [0.1, 0.5] };
const SMALL = ['profile', 'questions', 'score', 'model']; // the kinds api/claude.js runs at low effort

// Claude's JSON is sometimes off by one bracket. Remove a stray closing bracket where the parser stops, up to 3 times.
export function lenientJson(text) {
  const v = parseJson(text); if (v || text == null) return v;
  let s = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  for (let k = 0; k < 3; k++) {
    try { return JSON.parse(s); } catch (e) {
      const at = +(/position (\d+)/.exec(e.message) || [])[1];
      if (!Number.isFinite(at)) return null;
      const i = s.lastIndexOf('}', at) >= s.lastIndexOf(']', at) ? s.lastIndexOf('}', at) : s.lastIndexOf(']', at);
      if (i < 0) return null; s = s.slice(0, i) + s.slice(i + 1);
    }
  }
  try { return JSON.parse(s); } catch { return null; }
}

export function makeClaude({ model = 'claude-opus-5-5', maxCalls = 40, cacheDir, noCache = false } = {}) {
  const client = new Anthropic({ maxRetries: 2 });
  const stats = { calls: 0, cached: 0, failed: 0, inTok: 0, outTok: 0, usd: 0, capped: 0 };
  if (cacheDir) mkdirSync(cacheDir, { recursive: true });

  async function send(prompt, effort, tag, rep = 0) {
    // rep > 0 asks again on purpose (to measure how stable the answer is), so it gets its own cache entry
    const key = createHash('sha256').update(`${model}\n${effort}\n${rep}\n${prompt}`).digest('hex').slice(0, 24);
    const file = cacheDir && join(cacheDir, `${tag}-${key}.json`);
    if (file && !noCache && existsSync(file)) { stats.cached++; return JSON.parse(readFileSync(file, 'utf8')).text; }
    if (stats.calls >= maxCalls) { stats.capped++; return null; }
    stats.calls++;
    try {
      const stream = client.beta.messages.stream({
        model, max_tokens: 32000, thinking: { type: 'adaptive' }, output_config: { effort },
        // Haiku has no server-side fallback; the others route a refusal to a fallback model, as api/claude.js does.
        ...(/haiku/.test(model) ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }),
        messages: [{ role: 'user', content: prompt }],
      });
      const msg = await stream.finalMessage();
      const [pi, po] = PRICE[model] || PRICE['claude-opus-5-5'];
      stats.inTok += msg.usage.input_tokens; stats.outTok += msg.usage.output_tokens;
      stats.usd += (msg.usage.input_tokens * pi + msg.usage.output_tokens * po) / 1e6;
      if (msg.stop_reason === 'refusal' || msg.stop_reason === 'max_tokens') { stats.failed++; return null; }
      const text = msg.content.filter(b => b.type === 'text').map(b => b.text).join('');
      if (file) writeFileSync(file, JSON.stringify({ model, effort, at: new Date().toISOString(), text }));
      return text;
    } catch (e) {
      stats.failed++;
      if (e instanceof Anthropic.AuthenticationError) throw new Error('Claude: no valid API key (set ANTHROPIC_API_KEY in tryout/.env or run without --live)');
      if (e instanceof Anthropic.RateLimitError) { console.warn('  claude: rate limited, skipping this call'); return null; }
      if (e instanceof Anthropic.APIError) { console.warn(`  claude: API error ${e.status}`); return null; }
      if (/authentication method/i.test(e?.message)) throw new Error('Claude: no API key found. Put ANTHROPIC_API_KEY=... in tryout/.env, or run without --live (free, offline).');
      throw e;
    }
  }

  return {
    model, stats,
    // One of the product's own prompts (src/engine.js), so the harness tests exactly what the app sends.
    async ask(kind, input, lang, hours, rep = 0) {
      const prompt = promptFor(kind, input, lang, hours);
      if (!prompt) throw new Error('unknown prompt ' + kind);
      const effort = SMALL.includes(kind) ? 'low' : 'medium';
      let v = lenientJson(await send(prompt, effort, kind, rep));
      if (v == null) v = lenientJson(await send(prompt, effort, kind, rep + 100)); // like the app: ask once more
      return v;
    },
    // A harness-only prompt (e.g. writing synthetic candidates). Never used by the product.
    async raw(prompt, tag = 'raw', effort = 'low', rep = 0) { return lenientJson(await send(prompt, effort, tag, rep)) ?? lenientJson(await send(prompt, effort, tag, rep + 100)); },
    // A PDF the candidate uploaded -> its text, so quotes can be checked against it. Cached by the file's content.
    async pdfText(bytes) {
      const key = createHash('sha256').update(bytes).digest('hex').slice(0, 24), file = cacheDir && join(cacheDir, `pdf-${key}.json`);
      if (file && existsSync(file)) { stats.cached++; return JSON.parse(readFileSync(file, 'utf8')).text; }
      if (stats.calls >= maxCalls) { stats.capped++; return null; }
      stats.calls++;
      const msg = await client.messages.create({ model, max_tokens: 16000, messages: [{ role: 'user', content: [
        { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: Buffer.from(bytes).toString('base64') } },
        { type: 'text', text: 'Transcribe all the text of this document exactly as written, in reading order. Keep numbers and wording unchanged. Return only the text.' }] }] });
      const [pi, po] = PRICE[model] || PRICE['claude-opus-5-5'];
      stats.inTok += msg.usage.input_tokens; stats.outTok += msg.usage.output_tokens; stats.usd += (msg.usage.input_tokens * pi + msg.usage.output_tokens * po) / 1e6;
      const text = msg.content.filter(b => b.type === 'text').map(b => b.text).join('');
      if (file) writeFileSync(file, JSON.stringify({ model, at: new Date().toISOString(), text }));
      return text;
    },
  };
}
