import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2403.05530';
const T11_MODELS = [
  'Gemini 1.0 Pro',
  'Gemini 1.0 Ultra',
  'Gemini 1.5 Flash (May 2024)',
  'Gemini 1.5 Pro (May 2024)',
];

export default {
  benchmark: 'hiddenmath',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Tables 11 and 21 of arXiv:2403.05530 (Gemini Team, Google, 2024, CC BY 4.0).',
  headline: 'Zero-shot greedy decoding accuracy (%) on HiddenMath (179 newly written math problems) from Tables 11 and 21 of the Gemini 1.5 technical report (arXiv:2403.05530).',
  aliases: {
    'Gemini 1.0 Pro': 'gemini-1-0-pro',
    'Gemini 1.0 Ultra': 'gemini-1-0-ultra',
    'Gemini 1.5 Flash (May 2024)': 'gemini-1-5-flash-may-2024',
    'Gemini 1.5 Pro (May 2024)': 'gemini-1-5-pro-may-2024',
    'Claude 3 Opus': 'claude-3-opus',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t11 = tables.find((g) => g.some((r) => /HiddenMath/i.test(r[1] ?? '')));
    const t21 = tables.find((g) => g.some((r) => /^HiddenMath$/i.test((r[0] ?? '').trim())) && g[1]?.some((c) => /Claude 3 Opus/i.test(c)));
    if (!t11 || !t21) throw new Error('hiddenmath: Table 11 or 21 not found');

    const rows: LeaderboardRow[] = [];
    const r11 = t11.find((r) => /HiddenMath/i.test(r[1] ?? ''))!;
    for (let i = 0; i < T11_MODELS.length; i++) {
      const score = num((r11[i + 2] ?? '').split('%')[0]);
      if (score !== undefined) rows.push({ model: T11_MODELS[i], score });
    }
    const r21 = t21.find((r) => /^HiddenMath$/i.test((r[0] ?? '').trim()))!;
    const spec = num(r21[2]);
    const opus = num(r21[3]);
    const gpt4t = num(r21[4]);
    if (spec !== undefined) rows.push({ model: 'Gemini 1.5 Pro Math-Specialized', score: spec });
    if (opus !== undefined) rows.push({ model: 'Claude 3 Opus', score: opus });
    if (gpt4t !== undefined) rows.push({ model: 'GPT-4 Turbo (snapshot unspecified)', score: gpt4t });
    if (rows.length !== 7) throw new Error(`hiddenmath: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
