// SWE-Bench Pro Verified (OpenCompass) repairs reward-hacking channels and refines 102 inconsistent tasks across 731 SWE-Bench Pro software-engineering instances.
// Table 3 of the benchmark-introducing paper publishes Baseline, Anti-hacking, and Verified resolve accuracy (%) for GLM-5.2 and DeepSeek-V4-Pro.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2609.08149';

const board: Leaderboard = {
  benchmark: 'swe-bench-pro-verified-opencompass',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.08149',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2609.08149 with robots.txt allowing HTML access.',
  headline: 'SWE-Bench Pro Verified resolve accuracy (%) across 731 refined instances (Table 3)',
  stats: {
    baseline: { name: 'Baseline accuracy', unit: '%', better: 'higher' },
    anti_hacking: { name: 'Anti-hacking accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      tbl => tbl[0]?.[0] === 'Model' && tbl[0]?.includes('Anti-hacking') && tbl[0]?.includes('Verified'),
    );
    if (!t) throw new Error('SWE-Bench Pro Verified Table 3 not found');

    const baseCol = t[0].indexOf('Baseline');
    const antiCol = t[0].indexOf('Anti-hacking');
    const verCol = t[0].indexOf('Verified');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[verCol]);
      if (!model || score === undefined) continue;
      const baseline = num(r[baseCol]);
      const anti = num(r[antiCol]);
      const metrics: Record<string, number> = {};
      if (baseline !== undefined) metrics.baseline = baseline;
      if (anti !== undefined) metrics.anti_hacking = anti;
      rows.push({ model, score, metrics });
    }
    return checked(rows);
  },
};

export default board;
