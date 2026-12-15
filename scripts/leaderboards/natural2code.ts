import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2312.11805';

export default {
  benchmark: 'natural2code',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 2 of arXiv:2312.11805 (Gemini Team, Google, 2023).',
  headline: 'Zero-shot Python code generation pass@1 accuracy (%) on Natural2Code from Table 2 of the Gemini 1.0 technical report (arXiv:2312.11805).',
  aliases: {
    'Gemini 1.0 Ultra': 'gemini-1-0-ultra',
    'Gemini 1.0 Pro': 'gemini-1-0-pro',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find((g) => g.some((r) => /Natural2Code/i.test(r[0] ?? '')));
    if (!t) throw new Error('natural2code: Table 2 not found');
    const row = t.find((r) => /Natural2Code/i.test(r[0] ?? ''))!;
    const cols: [number, string][] = [
      [1, 'Gemini 1.0 Ultra'],
      [2, 'Gemini 1.0 Pro'],
      [3, 'GPT-4 (snapshot unspecified)'],
      [4, 'GPT-3.5 (snapshot unspecified)'],
    ];
    const rows: LeaderboardRow[] = [];
    for (const [col, model] of cols) {
      const score = num((row[col] ?? '').split('%')[0]);
      if (score !== undefined) rows.push({ model, score });
    }
    if (rows.length !== 4) throw new Error(`natural2code: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
