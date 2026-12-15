import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { cleanModelName, guardSnapshot, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://evalmodels.github.io/rbenchv/#leaderboard';
const FEED = 'https://evalmodels.github.io/rbenchv/';

const board: Leaderboard = {
  benchmark: 'rbench-v',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  aliases: {
    'Gemini 2.5 pro-preview-0506': 'gemini-2-5-pro-may-2025',
    'OpenAI GPT-4o-20250327': 'gpt-4o-mar-2025',
    'Qwen2.5VL-72B': 'qwen2-5-vl-72b',
    'Qwen2.5VL-32B': 'qwen2-5-vl-32b',
    'Qwen2.5VL-7B': 'qwen2-5-vl-7b',
    'MiniCPM-2.6-o': 'minicpm-o-2-6',
    'MiniCPM-2.6-V': 'minicpm-v-2-6',
    'Llama4-Scout (109B MoE)': 'llama-4-scout',
  },
  parts: {
    wo_math: { name: 'Without Math', group: 'Split' },
    math: { name: 'Math', group: 'Category' },
    physics: { name: 'Physics', group: 'Category' },
    counting: { name: 'Counting', group: 'Category' },
    game: { name: 'Game', group: 'Category' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const table = tables(html).find((t) => t[0]?.some((c) => /^Overall$/i.test(c.text)));
    if (!table) throw new Error('RBench-V leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      if (r.length < 8) continue;
      const name = cleanModelName(r[0].text);
      const score = num(r[2]?.text);
      if (!name || score === undefined) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['wo_math', 3],
        ['math', 4],
        ['physics', 5],
        ['counting', 6],
        ['game', 7],
      ];
      for (const [k, idx] of cols) {
        const v = num(r[idx]?.text);
        if (v !== undefined) metrics[k] = v;
      }

      rows.push({
        model: guardSnapshot(name),
        score,
        metrics,
      });
    }
    if (!rows.length) throw new Error('No RBench-V rows parsed');
    return rows;
  },
};

export default board;
