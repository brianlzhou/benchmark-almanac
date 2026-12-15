import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2605.26494';
const MODELS = ['MiniMax M2.7', 'MiniMax M2.5', 'Claude Opus 4.6', 'Claude Sonnet 4.6', 'GPT-5.4', 'Gemini 3.1 Pro'];

export default {
  benchmark: 'mewc-v2-minimax',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 4 of arXiv:2605.26494 (MiniMax, 2026).',
  headline: 'MEWC v2 Excel financial modeling score (%) from Table 4 of the MiniMax-M2.7 technical report (arXiv:2605.26494).',
  aliases: {
    'MiniMax M2.7': 'minimax-m2-7',
    'MiniMax M2.5': 'minimax-m2-5',
    'Claude Opus 4.6': 'claude-opus-4-6',
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
    'GPT-5.4': 'gpt-5-4',
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find((g) => g.some((r) => /^MEWC v2$/i.test((r[1] ?? '').trim())));
    if (!t) throw new Error('mewc-v2-minimax: Table 4 not found');
    const row = t.find((r) => /^MEWC v2$/i.test((r[1] ?? '').trim()))!;
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < MODELS.length; i++) {
      const score = num(row[i + 2]);
      if (score !== undefined) rows.push({ model: MODELS[i], score });
    }
    if (rows.length !== 6) throw new Error(`mewc-v2-minimax: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
