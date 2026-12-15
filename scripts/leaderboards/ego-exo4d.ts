import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2311.18259';

export default {
  benchmark: 'ego-exo4d',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Tables 12 and 25 of arXiv:2311.18259 (Grauman et al., Meta, CVPR 2024).',
  headline: '3D human body pose Mean Per Joint Position Error (MPJPE, cm, lower is better) on the Ego-Exo4D test split combining baselines from Table 12 and CVPR 2024 EgoVis challenge entries from Table 25 of arXiv:2311.18259.',
  stats: {
    mpjve: { name: 'Mean Per Joint Velocity Error (MPJVE, m/s)', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t12 = tables.find(
      (g) => g.length >= 5 && /Method/i.test(g[0]?.[0] ?? '') && /Test/i.test(g[0]?.[3] ?? '') && /MPJPE/i.test(g[1]?.[3] ?? '') && g.some((r) => /EgoEgo/i.test(r[0] ?? '')),
    );
    const t25 = tables.find(
      (g) => g.length >= 4 && /^MPJPE$/i.test(g[0]?.[1] ?? '') && /^MPJVE$/i.test(g[0]?.[2] ?? '') && g.some((r) => /Multi-Scale Model Fusion/i.test(r[0] ?? '')),
    );
    if (!t12 || !t25) throw new Error('ego-exo4d: Table 12 or Table 25 not found');
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const r of t12.slice(2)) {
      const model = (r[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!model || /Static pose/i.test(model)) continue;
      const mpjpe = num(r[3]);
      if (mpjpe === undefined) continue;
      const metrics: Record<string, number> = {};
      const mpjve = num(r[4]); if (mpjve !== undefined) metrics.mpjve = mpjve;
      seen.add(model.toLowerCase());
      rows.push({ model, score: mpjpe, ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    for (const r of t25.slice(1)) {
      const raw = (r[0] ?? '').replace(/\s+/g, ' ').trim();
      const model = raw.replace(/\s*\(baseline\)\s*$/i, '').trim();
      if (!model || seen.has(model.toLowerCase())) continue;
      const mpjpe = num(r[1]);
      if (mpjpe === undefined) continue;
      const metrics: Record<string, number> = {};
      const mpjve = num(r[2]); if (mpjve !== undefined) metrics.mpjve = mpjve;
      seen.add(model.toLowerCase());
      rows.push({ model, score: mpjpe, ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    if (rows.length !== 6) throw new Error(`ego-exo4d: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
