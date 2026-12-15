// CUTE evaluates character-level token understanding across 14 orthographic manipulation tasks.
// Reads results.csv from the official backing dataset and matches the Space's 0 to 100% average formula.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { round, stripMarkup, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://huggingface.co/spaces/leukas/cute_leaderboard';
const FEED = 'https://huggingface.co/datasets/leukas/cute_results/raw/main/results.csv';

const TASKS: [string, string][] = [
  ['spell', 'Spell'],
  ['spell_inverse', 'Spell Inverse'],
  ['cont_char', 'Contains Character'],
  ['cont_word', 'Contains Word'],
  ['orth', 'Orthographic Similarity'],
  ['sem', 'Semantic Similarity'],
  ['ins_char', 'Insert Character'],
  ['del_char', 'Delete Character'],
  ['sub_char', 'Substitute Character'],
  ['swap_char', 'Swap Character'],
  ['ins_word', 'Insert Word'],
  ['del_word', 'Delete Word'],
  ['sub_word', 'Substitute Word'],
  ['swap_word', 'Swap Word'],
];

const board: Leaderboard = {
  benchmark: 'cute-tokens',
  url: URL,
  feed: FEED,
  terms: 'Public Hugging Face Dataset backing the official CUTE Space with robots.txt permitting raw file reads.',
  parts: Object.fromEntries(TASKS.map(([k, name]) => [k, { name, group: 'Task' }])),
  aliases: {
    'meta-llama/Llama-2-13b-chat-hf': 'llama-2-chat-13b',
    'mistralai/Mistral-8x7B-Instruct-v0.1': 'mixtral-8x7b-instruct-v0-1',
    'databricks/dbrx-instruct': 'dbrx',
    'meta-llama/Meta-Llama-3.1-405B-Instruct': 'llama-3-1-405b',
    'meta-llama/Llama-3.2-1B-Instruct': 'llama-3-2-1b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const records = parseCsv(await fetchText(FEED));
    const rows: LeaderboardRow[] = [];
    for (const r of records) {
      const rawModel = stripMarkup(r.model);
      if (!rawModel) continue;
      // Original Apr 2024 c4ai-command-r-plus must stay distinct from Aug 2024 command-r-plus Refresh.
      const model = /^CohereForAI\/c4ai-command-r-plus$/i.test(rawModel) ? 'Command R+ (April 2024)' : rawModel;
      const metrics: Record<string, number> = {};
      const vals: number[] = [];
      for (const [col] of TASKS) {
        const v = Number(r[col]);
        if (!Number.isFinite(v)) continue;
        const pct = round(v * 100, 1);
        metrics[col] = pct;
        vals.push(v * 100);
      }
      if (vals.length !== TASKS.length) continue;
      const avg = round(vals.reduce((a, b) => a + b, 0) / vals.length, 1);
      rows.push({ model, score: avg, open: true, metrics });
    }
    return verifyRows(rows, 10, 'CUTE');
  },
};

export default board;
