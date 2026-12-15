// MomaGraph-Bench evaluates vision-language models on indoor embodied task planning across four difficulty tiers.
// Table 2 reports Overall accuracy (%) and Tier 1 to Tier 4 accuracies both without and with scene-graph reasoning for 10 models (20 model-setting rows).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2512.16909';

function parseParams(s: string | undefined): number | undefined {
  const m = s?.trim().match(/^(\d+(?:\.\d+)?)B$/i);
  return m ? Number(m[1]) : undefined;
}

const board: Leaderboard = {
  benchmark: 'momagraph-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2512.16909',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2512.16909 with robots.txt allowing HTML access.',
  parts: {
    tier1: { name: 'Tier 1', unit: '%', better: 'higher' },
    tier2: { name: 'Tier 2', unit: '%', better: 'higher' },
    tier3: { name: 'Tier 3', unit: '%', better: 'higher' },
    tier4: { name: 'Tier 4', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[1] === 'Models' && g[1]?.[3] === 'Tier 1' && g[2]?.[3] === 'w/o Graph');
    if (!t) throw new Error('MomaGraph-Bench Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(3)) {
      const model = (r[1] ?? '').replace(/\(Ours\)/i, '').trim();
      const params = parseParams(r[2]);
      const woScore = num(r[11]);
      const wScore = num(r[12]);
      if (!model) continue;

      if (woScore !== undefined) {
        const metrics: Record<string, number> = {};
        const fields: [string, number][] = [['tier1', 3], ['tier2', 5], ['tier3', 7], ['tier4', 9]];
        for (const [k, i] of fields) {
          const v = num(r[i]);
          if (v !== undefined) metrics[k] = v;
        }
        rows.push({
          model,
          setting: 'Without graph',
          ...(params !== undefined ? { params } : {}),
          score: woScore,
          metrics,
        });
      }
      if (wScore !== undefined) {
        const metrics: Record<string, number> = {};
        const fields: [string, number][] = [['tier1', 4], ['tier2', 6], ['tier3', 8], ['tier4', 10]];
        for (const [k, i] of fields) {
          const v = num(r[i]);
          if (v !== undefined) metrics[k] = v;
        }
        rows.push({
          model,
          setting: 'With graph',
          ...(params !== undefined ? { params } : {}),
          score: wScore,
          metrics,
        });
      }
    }
    return checked(rows, 20);
  },
};

export default board;
