// Every value the agent hands to a tool is checked against these shapes before any code uses it.
import { z } from 'zod';
import { TAG, TYPES } from '../src/engine.js';

export const SKILLS = Object.keys(TAG);
const text = (max, min = 1) => z.string().trim().min(min).max(max);
const name = text(60);

export const analysisShape = {
  company: z.string().trim().max(80).describe('Employer named in the posting, or empty'),
  role: z.string().trim().max(80).describe('Job title in the posting, at most 6 words'),
  discipline: z.enum(TYPES).describe('Closest discipline for the exercise'),
  responsibilities: z.array(z.object({
    summary: text(160),
    quote: text(240, 8).describe('Exact words copied from the job description that support it')
  })).min(1).max(5),
  skills: z.array(z.enum(SKILLS)).min(3).max(6).describe('Skill keys used to match candidates'),
  competencies: z.array(text(70)).min(2).max(4).describe('Decision-making competencies to observe, a few words each, in the output language')
};

const column = z.object({
  name, type: z.enum(['id', 'date', 'category', 'number', 'yesno']), about: text(140),
  prefix: z.string().max(4).optional(), from: z.string().max(10).optional(), to: z.string().max(10).optional(),
  values: z.array(z.string().max(40)).max(30).optional(), weights: z.array(z.number().positive()).max(30).optional(),
  min: z.number().optional(), max: z.number().optional(), dec: z.number().int().min(0).max(3).optional(),
  cap: z.number().nullish(), p: z.number().min(0).max(1).optional()
});
export const datasetShape = {
  name: name.describe('File name ending in .csv'),
  rows: z.number().int().min(60).max(1200),
  columns: z.array(column).min(3).max(10),
  effects: z.array(z.object({ when: name, equals: z.string().max(40), column: name, factor: z.number().min(0.1).max(10) })).min(1).max(5)
    .describe('Causes to plant. "when" is an earlier category or yesno column, "column" a later number or yesno column'),
  traps: z.array(z.object({ kind: z.enum(['missing', 'duplicates', 'outliers', 'mixed_case']), column: name.optional(), pct: z.number().min(1).max(12) })).max(4).default([])
};

const codeFile = z.object({ name, text: text(9000) });
export const draftShape = {
  type: z.enum(TYPES), title: text(90), task: text(1200, 80), deliver: text(400, 15),
  look: z.array(text(200)).min(3).max(4).describe('Review criteria, specific to this problem, without giving the answer away'),
  question: text(260, 10).describe('The one question answered on video'),
  tags: z.array(z.enum(SKILLS)).min(3).max(6),
  docs: z.array(z.object({ name, text: text(6000, 20) })).max(4).default([]),
  screens: z.array(z.object({ name, blocks: z.array(z.object({
    kind: z.enum(['title', 'text', 'error', 'card', 'input', 'button', 'link', 'picture']), text: text(180)
  })).min(1).max(9) })).max(3).default([]).describe('Only for design roles'),
  code: z.object({ files: z.array(codeFile).min(1).max(4), test: codeFile, solution: z.array(codeFile).min(1).max(4) }).nullish()
    .describe('Only for engineering roles')
};

export const feasibilityShape = {
  steps: z.array(z.object({
    criterion: z.number().int().min(1).max(4).describe('Which review criterion this step satisfies, counting from 1'),
    finding: text(240), source: name.describe('Material file name, or "task"'),
    evidence: text(200).describe('Column name for a CSV, or an exact excerpt for any other source'),
    minutes: z.number().int().min(1).max(600)
  })).min(2).max(8),
  calculations: z.array(z.object({
    label: text(120), expression: text(120).describe('Arithmetic with digits, + - * / and parentheses, such as (32-18)/200*100'),
    result: z.number()
  })).max(8).default([])
};

export const guideShape = {
  criteria: z.array(z.object({ what: text(160), weak: text(500), strong: text(500) })).min(3).max(4),
  answer: text(1800, 40).describe('A strong reference answer, at most 120 words'),
  followups: z.array(text(240, 10)).min(2).max(3).describe('Interview follow-up questions')
};

// The closing message is a receipt. The exercise itself lives in the validated tool state.
export const receiptSchema = z.object({
  status: z.enum(['ready', 'blocked']),
  revision: z.number().int(),
  decision: z.string().describe('One sentence: why this problem suits the role'),
  corrected: z.array(z.string()).describe('Problems the validators found that you fixed')
});

// Public input of POST /api/generate-tryout.
export const requestSchema = z.object({
  company: text(80), role: z.string().trim().max(160).default(''), jobDescription: z.string().trim().min(40).max(9000),
  language: z.enum(['es', 'en']).default('es'), timeLimitHours: z.number().int().min(1).max(336).default(2),
  scenario: z.enum(['prosper-pilot']).optional(),
  revision: z.object({ challenge: z.record(z.string(), z.unknown()), note: text(1500) }).strict().optional()
}).strict();
