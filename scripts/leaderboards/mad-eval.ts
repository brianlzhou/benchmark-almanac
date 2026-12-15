import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2303.16899';

export default {
  benchmark: 'mad-eval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 4 of arXiv:2303.16899 (Han et al., CVPR 2023).',
  headline: 'CIDEr audio description generation score (higher is better) on MAD-v2 Named (MAD-eval) from Table 4 of arXiv:2303.16899, with ROUGE-L, SPICE, and BERTScore in stats.',
  stats: {
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    spice: { name: 'SPICE', unit: 'score', better: 'higher' },
    bertScore: { name: 'BERTScore', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => g.length >= 5 && /^Methods$/i.test(g[0]?.[0] ?? '') && /Pretraining Data/i.test(g[0]?.[1] ?? '') && /^C$/i.test(g[0]?.[3] ?? '') && /BertS/i.test(g[0]?.[5] ?? ''),
    );
    if (!t) throw new Error('mad-eval: Table 4 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const base = (r[0] ?? '').replace(/\[[^\]]*\]/g, '').replace(/\s*\(ours\)\s*/i, '').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
      const data = (r[1] ?? '').replace(/\s+/g, ' ').trim();
      const cider = num(r[3]);
      if (!base || cider === undefined) continue;
      const model = /AutoAD/i.test(base) ? `${base} (${data})` : base;
      const metrics: Record<string, number> = {};
      const rl = num(r[2]); if (rl !== undefined) metrics.rougeL = rl;
      const sp = num(r[4]); if (sp !== undefined) metrics.spice = sp;
      const bs = num(r[5]); if (bs !== undefined) metrics.bertScore = bs;
      rows.push({ model, score: cider, metrics });
    }
    if (rows.length !== 4) throw new Error(`mad-eval: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
