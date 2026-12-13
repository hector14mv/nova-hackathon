// The Tryout generation agent: a bounded Claude Agent SDK loop shared by the web app and the MCP server.
import { mkdtemp, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { z } from 'zod';
import { query } from '@anthropic-ai/claude-agent-sdk';
import { receiptSchema } from './schemas.mjs';
import { SCENARIOS } from './scenarios.mjs';
import { systemPrompt, userPrompt } from './prompts.mjs';
import { createToolbox, SERVER } from './tools.mjs';

export const LIMITS = { turns: 20, usd: 1, ms: 170000 };
export const MODEL = process.env.TRYOUT_AGENT_MODEL || 'claude-opus-5-5';
// Each stage starts when the model begins that tool call. Nothing here is on a timer.
const STAGE = {
  analyze_job_description: 'skills', load_scenario: 'materials', generate_dataset: 'materials', prepare_challenge_draft: 'design',
  validate_challenge: 'validate', validate_materials: 'validate', check_solution_feasibility: 'validate', prepare_evaluation_guide: 'criteria'
};

export class AgentError extends Error { constructor(code) { super(code); this.code = code; } }

// The agent process receives its own credentials and nothing else: no provider keys from .env, no parent session variables.
export function agentEnv(env = process.env) {
  const keep = ['PATH', 'HOME', 'USER', 'USERPROFILE', 'SystemRoot', 'TMPDIR', 'TEMP', 'LANG', 'ANTHROPIC_API_KEY', 'CLAUDE_CODE_OAUTH_TOKEN'];
  return { ...Object.fromEntries(keep.filter(k => env[k]).map(k => [k, env[k]])),
    CLAUDE_AGENT_SDK_CLIENT_APP: 'tryout/1.0', CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1' };
}

function reason(message) {
  if (/not logged in|login|authentication|api key|credential/i.test(message)) return 'no_credentials';
  if (/rate.?limit|usage limit|overloaded|429|529/i.test(message)) return 'limit';
  return 'agent';
}

/** Runs one generation. `emit` receives real progress. Resolves with a validated challenge or throws AgentError. */
export async function generateTryout(input, { emit = () => {}, signal, run = query, limits = LIMITS } = {}) {
  const { company, role, jobDescription, language: lang, timeLimitHours: hours, revision } = input;
  const scenario = input.scenario && SCENARIOS[input.scenario];
  const box = createToolbox({ company, role, jobDescription, lang, hours, scenario, revision, onTool: step => emit({ type: 'tool', ...step }) });
  const stop = new AbortController(), abort = () => stop.abort();
  let timedOut = false, stage = '', final = null, failure = '';
  const timer = setTimeout(() => { timedOut = true; stop.abort(); }, limits.ms);
  signal?.addEventListener('abort', abort, { once: true });
  if (signal?.aborted) stop.abort();
  const cwd = await mkdtemp(join(tmpdir(), 'tryout-agent-')), started = Date.now();
  const enter = next => { if (next && next !== stage) { stage = next; emit({ type: 'stage', stage }); } };
  try {
    enter('analyze');
    for await (const message of run({
      prompt: userPrompt({ company, role, jobDescription, revision }),
      options: {
        model: MODEL, effort: 'low', systemPrompt: systemPrompt({ lang, hours, scenario }),
        // Built-in tools are off, so there is no shell, file or web access. Only this run's tools are approved.
        tools: [], mcpServers: { [SERVER]: box.server }, strictMcpConfig: true,
        allowedTools: box.names.map(n => `mcp__${SERVER}__${n}`), permissionMode: 'dontAsk',
        settingSources: [], persistSession: false, cwd, env: agentEnv(),
        maxTurns: limits.turns, maxBudgetUsd: limits.usd, abortController: stop, includePartialMessages: true,
        outputFormat: { type: 'json_schema', schema: z.toJSONSchema(receiptSchema, { target: 'draft-7' }) }
      }
    })) {
      const block = message.type === 'stream_event' && message.event.type === 'content_block_start' && message.event.content_block;
      if (block?.type === 'tool_use') enter(STAGE[block.name.split('__').pop()]);
      if (message.type === 'assistant' && message.error) failure = message.error;
      if (message.type === 'result') final = message;
    }
  } catch (error) {
    if (!stop.signal.aborted && !final) throw new AgentError(reason(`${failure} ${error.message}`));
  } finally {
    clearTimeout(timer); signal?.removeEventListener('abort', abort);
    await rmdir(cwd).catch(() => {});
  }
  if (stop.signal.aborted) throw new AgentError(timedOut ? 'timeout' : 'cancelled');
  if (final?.subtype !== 'success' || final.is_error) throw new AgentError(/max_turns|max_budget/.test(final?.subtype) ? 'bounds' :
    reason([failure, final?.result, ...(final?.errors || [])].join(' ')));
  const receipt = receiptSchema.safeParse(final.structured_output), challenge = box.result();
  if (!receipt.success || receipt.data.status !== 'ready' || !challenge) throw new AgentError('not_validated');
  return { challenge, run: {
    live: true, model: MODEL, session: final.session_id, seconds: Math.round((Date.now() - started) / 1000), turns: final.num_turns,
    usd: +(final.total_cost_usd || 0).toFixed(3), revision: box.state.revision, decision: receipt.data.decision, corrected: receipt.data.corrected,
    trace: box.state.trace
  } };
}
