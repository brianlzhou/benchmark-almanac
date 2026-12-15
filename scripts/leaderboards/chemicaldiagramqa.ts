import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2403.05530';

// Table 18 of Gemini Team, Google (2024), "Gemini 1.5: Unlocking multimodal
// understanding across millions of tokens of context" (arXiv:2403.05530, May 2024 release).
const MODELS = [
  'Gemini 1.0 Pro',
  'Gemini 1.0 Ultra',
  'Gemini 1.5 Flash (May 2024)',
  'Gemini 1.5 Pro (May 2024)',
];

export default {
  benchmark: 'chemicaldiagramqa',
  static: 'paper',
  headline: 'Zero-shot ChemicalDiagramQA accuracy (%) from Table 18 of the Gemini 1.5 technical report (arXiv:2403.05530).',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 18 of arXiv:2403.05530 (Gemini Team, Google, 2024, CC BY 4.0).',
  aliases: {
    'Gemini 1.0 Pro': 'gemini-1-0-pro',
    'Gemini 1.0 Ultra': 'gemini-1-0-ultra',
    'Gemini 1.5 Flash (May 2024)': 'gemini-1-5-flash-may-2024',
    'Gemini 1.5 Pro (May 2024)': 'gemini-1-5-pro-may-2024',
  },
  async fetch() {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find((g) => g.some((r) => /ChemicalDiagramQA/i.test(r[1] ?? '')));
    if (!t) throw new Error('chemicaldiagramqa: Table 18 not found');
    const row = t.find((r) => /ChemicalDiagramQA/i.test(r[1] ?? ''));
    if (!row) throw new Error('chemicaldiagramqa: ChemicalDiagramQA row not found');

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < MODELS.length; i++) {
      const score = num(row[i + 2]);
      if (score === undefined) continue;
      rows.push({ model: MODELS[i], score });
    }
    if (rows.length !== 4) throw new Error(`chemicaldiagramqa: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
