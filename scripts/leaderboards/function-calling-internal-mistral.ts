import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2506.10910';

// Table 6 of Mistral AI (2025), "Magistral" (arXiv:2506.10910):
// Benchmarks before and after RL on Mistral's internal function calling benchmark.
export default {
  benchmark: 'function-calling-internal-mistral',
  static: 'paper',
  headline: 'Mistral internal function calling benchmark score (%) before and after RL from Table 6 of the Magistral report (arXiv:2506.10910).',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 6 of arXiv:2506.10910 (Mistral AI, 2025).',
  aliases: {
    'Mistral Medium 3': 'mistral-medium-3',
    'Magistral Medium': 'magistral-medium-1-0',
  },
  async fetch() {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) =>
        g[0]?.some((c) => /Mistral Medium 3/i.test(c)) &&
        g.some((r) => /Function calling/i.test(r[0] ?? '') && /Internal bench/i.test(r[1] ?? '')),
    );
    if (!t) throw new Error('function-calling-internal-mistral: Table 6 not found');
    const row = t.find((r) => /Function calling/i.test(r[0] ?? '') && /Internal bench/i.test(r[1] ?? ''));
    if (!row) throw new Error('function-calling-internal-mistral: Internal bench row not found');

    const rows: LeaderboardRow[] = [];
    for (const [col, model] of [
      [2, 'Mistral Medium 3'],
      [3, 'Magistral Medium'],
    ] as const) {
      const score = num(row[col]);
      if (score !== undefined) rows.push({ model, score });
    }
    if (rows.length !== 2) throw new Error(`function-calling-internal-mistral: expected 2 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
