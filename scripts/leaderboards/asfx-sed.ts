import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2505.05335';

export default {
  benchmark: 'asfx-sed',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 6 of arXiv:2505.05335 (FLAM, 2025).',
  headline: 'Open-vocabulary sound event detection AUROC (%) on ASFX-SED from Table 6 of arXiv:2505.05335, with Held-out synthetic AUROC in stats.',
  stats: {
    heldOutAuroc: { name: 'Held-out synthetic SED AUROC', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => g.length >= 7 && /ASFX-SED/i.test(g[0]?.[2] ?? '') && g.some((r) => /FLAM - L=128/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('asfx-sed: Table 6 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[0] ?? '').replace(/[∗*]/g, '').replace(/\s+/g, ' ').trim();
      const score = num(r[2]);
      if (!model || score === undefined) continue;
      const held = num(r[1]);
      rows.push({
        model,
        score,
        ...(held !== undefined ? { metrics: { heldOutAuroc: held } } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`asfx-sed: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
