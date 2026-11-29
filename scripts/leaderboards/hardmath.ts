// HARDMath evaluates graduate-level applied mathematics problems in asymptotic analysis and approximation methods.
// Table 5 of arXiv:2410.09988 reports overall accuracy (%) and four problem-type splits across zero-shot and few-shot settings.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2410.09988';

const board: Leaderboard = {
  benchmark: 'hardmath',
  static: 'paper',
  url: 'https://github.com/sarahmart/HARDMath',
  feed,
  terms: 'The authors publish Table 5 on arXiv. https://arxiv.org/abs/2410.09988',
  aliases: {
    'GPT-3.5': 'gpt-3-5-turbo-jan-2024',
    'GPT-4': 'gpt-4-jun-2023',
    'o1-mini': 'o1-mini',
    'Llama3-8b': 'llama-3-8b',
  },
  parts: {
    nondim: { name: 'Nondimensionalization', group: 'Problem type' },
    roots: { name: 'Polynomial roots', group: 'Problem type' },
    odes: { name: 'Nonlinear ODEs', group: 'Problem type' },
    integrals: { name: 'Asymptotic integrals', group: 'Problem type' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t5 = tables.find((t) =>
      t[0]?.includes('ALL') &&
      t[0]?.includes('Nondim') &&
      t[0]?.includes('Roots') &&
      t[0]?.includes('ODEs') &&
      t[0]?.includes('Integrals'),
    );
    if (!t5) throw new Error('Missing HARDMath Table 5');

    const rows: LeaderboardRow[] = [];
    for (const cells of t5.slice(1)) {
      const raw = (cells[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!raw || /models$/i.test(raw)) continue;
      const score = numberCell(cells[1] ?? '');
      if (!Number.isFinite(score)) continue;
      const m = raw.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
      const model = (m ? m[1] : raw).trim();
      const setting = m ? m[2].trim() : undefined;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['nondim', 2],
        ['roots', 3],
        ['odes', 4],
        ['integrals', 5],
      ];
      for (const [k, i] of cols) {
        const v = numberCell(cells[i] ?? '');
        if (Number.isFinite(v)) metrics[k] = v;
      }
      const row: LeaderboardRow = { model, score, metrics };
      if (setting) row.setting = setting;
      rows.push(row);
    }
    return checked(rows, 10);
  },
};

export default board;
