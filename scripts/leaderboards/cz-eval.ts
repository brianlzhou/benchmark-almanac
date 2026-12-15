// CZ-EVAL: Czech LLM reasoning and general knowledge benchmark across Klokan-QA and TSP-QA.
// Reads leaderboard/table.csv from the official Hugging Face Space and computes unweighted mean accuracy (%)
// across all five evaluated Czech subtasks (analytical, critical, culture, verbal, klokan).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const PAGE = 'https://huggingface.co/spaces/hynky/cz-eval';
const FEED = 'https://huggingface.co/spaces/hynky/cz-eval/raw/main/leaderboard/table.csv';

const UNDATED_FAMILY = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]?turbo)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]0[- ]?flash|gemini[- ]?2[.]5[- ]?(?:pro|flash)|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2|mistral[- ]?large[- ]?2)$/i;

const TASKS = ['analytical', 'critical', 'culture', 'verbal', 'klokan'] as const;

const board: Leaderboard = {
  benchmark: 'cz-eval',
  url: PAGE,
  feed: FEED,
  terms: 'Public CSV hosted in the official hynky/cz-eval Hugging Face Space.',
  headline: 'Unweighted mean accuracy (%) across the five CZ-EVAL Czech subtasks (Analytical, Critical, Culture, Verbal, and Klokan).',
  aliases: {
    'google/gemini-pro': 'gemini-1-0-pro',
    'google/gemma-7b-it': 'gemma-7b',
    'mistralai/mistral-large': 'mistral-large',
    'mistralai/mistral-medium': 'mistral-medium',
    'mistralai/mixtral-8x7b-instruct': 'mixtral-8x7b',
    'openai/gpt-4-1106-preview': 'gpt-4-turbo-nov-2023',
  },
  parts: {
    analytical: { name: 'TSP Analytical', group: 'Subtask' },
    critical: { name: 'TSP Critical', group: 'Subtask' },
    culture: { name: 'TSP Culture', group: 'Subtask' },
    verbal: { name: 'TSP Verbal', group: 'Subtask' },
    klokan: { name: 'Klokan-QA', group: 'Subtask' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = parseCsv(await fetchText(FEED));
    if (csv.length < 10) throw new Error(`CZ-EVAL table.csv has too few rows: ${csv.length}`);
    const rows: LeaderboardRow[] = [];
    for (const r of csv) {
      const raw = (r['model_name'] ?? '').trim();
      if (!raw) continue;
      const bare = raw.includes('/') ? raw.slice(raw.indexOf('/') + 1) : raw;
      const model = UNDATED_FAMILY.test(bare) ? `${raw} (snapshot unspecified)` : raw;
      const vals = TASKS.map((k) => Number(r[k]));
      if (vals.some((v) => !Number.isFinite(v))) continue;
      const metrics = Object.fromEntries(TASKS.map((k, i) => [k, Math.round(vals[i] * 10000) / 100]));
      const score = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10000) / 100;
      rows.push({ model, score, metrics });
    }
    if (rows.length < 10) throw new Error(`CZ-EVAL returned too few valid rows: ${rows.length}`);
    return rows;
  },
};

export default board;
