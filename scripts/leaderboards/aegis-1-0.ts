import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2404.05993';
const pct = (v: number) => Math.round(v * 1000) / 10;

export default {
  benchmark: 'aegis-1-0',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 3 of arXiv:2404.05993 (Ghosh et al., NVIDIA, 2024).',
  headline: 'Safety classification F1 (%) on the on-policy AegisSafetyDataset (Aegis 1.0) test set from Table 3 of arXiv:2404.05993, with AUPRC in stats.',
  stats: {
    auprc: { name: 'Aegis On-Policy AUPRC', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => g.length >= 8 && /OURS\s*\(On-Policy\)/i.test(g[0]?.[5] ?? '') && /^AUPRC$/i.test(g[1]?.[5] ?? '') && /^F1$/i.test(g[1]?.[6] ?? ''),
    );
    if (!t) throw new Error('aegis-1-0: Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[0] ?? '').replace(/\s*\(Ours\)\s*$/i, '').replace(/\s+/g, ' ').trim();
      const f1 = num(r[6]);
      if (!model || f1 === undefined) continue;
      const metrics: Record<string, number> = {};
      const auprc = num(r[5]); if (auprc !== undefined) metrics.auprc = pct(auprc);
      rows.push({ model, score: pct(f1), ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    if (rows.length !== 7) throw new Error(`aegis-1-0: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
