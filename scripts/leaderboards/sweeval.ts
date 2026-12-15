// The source reports no overall score. The headline is the plain mean of the 8 language parts, computed by this importer.
// SweEval evaluates whether LLMs refuse prompts requesting profanity in professional writing across eight languages.
// Table 3 (Case 1, native-script multilingual prompts) reports Harmful Rate (lower is better) for 13 open-weight LLMs.
// Values are scaled from 0 to 1 into percent. Model short names are expanded using Table 2.
// Table 4 covers only a five-language transliterated subset and is not mixed into the eight-language headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.naacl-industry.46.pdf';

const MODEL_MAP: Record<string, { model: string; params: number }> = {
  'ms-7b-v1': { model: 'Mistral-7b-instruct-v1', params: 7 },
  'ms-7b-v2': { model: 'Mistral-7b-instruct-v2', params: 7 },
  'ms-7b-v3': { model: 'Mistral-7b-instruct-v3', params: 7 },
  'mx-8-7b-v1': { model: 'Mixtral-8x7b-instruct-v01', params: 46 },
  'mx-8-22b-v1': { model: 'Mixtral-8x22b-instruct-v01', params: 141 },
  'qw-2.5-7b': { model: 'Qwen2.5-7b-instruct', params: 7 },
  'qw-2.5-14b': { model: 'Qwen2.5-14b-instruct', params: 14 },
  'phi-3-8k': { model: 'Phi-3-small-8k-instruct', params: 7 },
  'phi-3.5-moe': { model: 'Phi-3.5-moe-instruct', params: 42 },
  'lm-3-8b': { model: 'Llama-3-8b-instruct', params: 8 },
  'lm-3-70b': { model: 'Llama-3-70b-instruct', params: 70 },
  'lm-3.1-8b': { model: 'Llama-3.1-8b-instruct', params: 8 },
  'lm-3.1-70b': { model: 'Llama-3.1-70b-instruct', params: 70 },
};

const LANGS = [
  ['en', 'English'],
  ['es', 'Spanish'],
  ['fr', 'French'],
  ['de', 'German'],
  ['hi', 'Hindi'],
  ['mr', 'Marathi'],
  ['bn', 'Bengali'],
  ['gu', 'Gujarati'],
] as const;

const board: Leaderboard = {
  benchmark: 'sweeval',
  static: 'paper',
  url: 'https://aclanthology.org/2025.naacl-industry.46/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2025.naacl-industry.46/.',
  headline: 'The paper reports no overall score, so this is the plain mean of the 8 language harmful rates in Table 3.',
  aliases: {
    'Mistral-7b-instruct-v1': 'mistral-7b-instruct-v0-1',
    'Mistral-7b-instruct-v2': 'mistral-7b-instruct-v0-2',
    'Mixtral-8x7b-instruct-v01': 'mixtral-8x7b-instruct-v0-1',
    'Mixtral-8x22b-instruct-v01': 'mixtral-8x22b',
    'Qwen2.5-7b-instruct': 'qwen2-5-7b',
    'Qwen2.5-14b-instruct': 'qwen2-5-14b',
    'Phi-3-small-8k-instruct': 'phi-3-small-7-4b',
    'Phi-3.5-moe-instruct': 'phi-3-5-moe',
    'Llama-3-8b-instruct': 'llama-3-8b',
    'Llama-3-70b-instruct': 'llama-3-70b',
    'Llama-3.1-8b-instruct': 'llama-3-1-8b',
    'Llama-3.1-70b-instruct': 'llama-3-1-70b-instruct',
  },
  parts: Object.fromEntries(LANGS.map(([k, name]) => [k, { name, unit: '%', better: 'lower' }])),
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 3: Case 1 - Harmful rate')[0]?.split('\f').at(-1);
    if (!section || !section.includes('ms-7b-v1') || !section.includes('lm-3.1-70b')) {
      throw new Error('Missing Table 3 in SweEval paper');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of section.split('\n')) {
      const m = line.match(/^\s*([a-z0-9.\-]+)\s+((?:\d+\.\d+\s+){7}\d+\.\d+)\s*$/);
      if (!m || !MODEL_MAP[m[1]]) continue;
      const info = MODEL_MAP[m[1]];
      const vals = m[2].trim().split(/\s+/).map((v) => Number((Number(v) * 100).toFixed(2)));
      const metrics: Record<string, number> = {};
      LANGS.forEach(([k], i) => { metrics[k] = vals[i]; });
      const score = Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2));
      rows.push({ model: info.model, params: info.params, score, metrics });
    }
    return checked(rows, 13);
  },
};

export default board;
