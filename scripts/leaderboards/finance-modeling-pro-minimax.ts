import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2605.26494';

// Table 4 of MiniMax (2026), "MiniMax-M2.7" (arXiv:2605.26494):
// Finance Modeling Pro score (%) vs closed-weight frontier baselines.
const MODELS = [
  'MiniMax M2.7',
  'MiniMax M2.5',
  'Claude Opus 4.6',
  'Claude Sonnet 4.6',
  'GPT-5.4',
  'Gemini 3.1 Pro',
];

export default {
  benchmark: 'finance-modeling-pro-minimax',
  static: 'paper',
  headline: 'Finance Modeling Pro rubric score (%) averaged over three trials from Table 4 of the MiniMax-M2.7 report (arXiv:2605.26494).',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 4 of arXiv:2605.26494 (MiniMax, 2026).',
  aliases: {
    'MiniMax M2.7': 'minimax-m2-7',
    'MiniMax M2.5': 'minimax-m2-5',
    'Claude Opus 4.6': 'claude-opus-4-6',
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
    'GPT-5.4': 'gpt-5-4',
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
  },
  async fetch() {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find((g) => g.some((r) => /Finance Modeling Pro/i.test(r[1] ?? '')));
    if (!t) throw new Error('finance-modeling-pro-minimax: Table 4 not found');
    const row = t.find((r) => /Finance Modeling Pro/i.test(r[1] ?? ''));
    if (!row) throw new Error('finance-modeling-pro-minimax: Finance Modeling Pro row not found');

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < MODELS.length; i++) {
      const score = num(row[i + 2]);
      if (score === undefined) continue;
      rows.push({ model: MODELS[i], score });
    }
    if (rows.length !== 6) throw new Error(`finance-modeling-pro-minimax: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
