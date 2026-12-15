import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2503.01743';

export default {
  benchmark: 'golden3-microsoft',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 1 of arXiv:2503.01743 (Microsoft Phi-4-Mini Technical Report, 2025).',
  headline: 'Speech summarization quality score (1 to 7 scale) on Golden3 from Table 1 of the Phi-4-Mini technical report (arXiv:2503.01743).',
  aliases: {
    'Phi-4-Multimodal': 'phi-4-multimodal',
    'Qwen2-Audio': 'qwen2-audio-7b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find((g) => g.some((r) => /^Golden3$/i.test((r[2] ?? '').trim())));
    if (!t) throw new Error('golden3-microsoft: Table 1 not found');
    const row = t.find((r) => /^Golden3$/i.test((r[2] ?? '').trim()))!;
    const cols: [number, string][] = [
      [3, 'Phi-4-Multimodal'],
      [6, 'Qwen2-Audio'],
      [7, 'Gemini 2.0 Flash (snapshot unspecified)'],
      [8, 'GPT-4o (snapshot unspecified)'],
    ];
    const rows: LeaderboardRow[] = [];
    for (const [c, model] of cols) {
      const score = num(row[c]);
      if (score !== undefined) rows.push({ model, score });
    }
    if (rows.length !== 4) throw new Error(`golden3-microsoft: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
