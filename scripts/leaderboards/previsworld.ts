// PrevisWorld evaluates coding agents on building animated 3D Blender scenes across 205 text, image and video-conditioned tasks at three complexity levels.
// Table 3 reports Overall proxy rubric accuracy (%) across all 205 tasks and per-track T2C, I2C and V2C accuracies for 8 agents.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2612.02018';

const board: Leaderboard = {
  benchmark: 'previsworld',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.02018',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2612.02018 with robots.txt allowing HTML access.',
  parts: {
    t2cOverall: { name: 'T2C overall', unit: '%', better: 'higher' },
    i2cOverall: { name: 'I2C overall', unit: '%', better: 'higher' },
    v2cOverall: { name: 'V2C overall', unit: '%', better: 'higher' },
  },
  stats: {
    t2cL1: { name: 'T2C L1', unit: '%', better: 'higher' },
    t2cL2: { name: 'T2C L2', unit: '%', better: 'higher' },
    t2cL3: { name: 'T2C L3', unit: '%', better: 'higher' },
    i2cL1: { name: 'I2C L1', unit: '%', better: 'higher' },
    i2cL2: { name: 'I2C L2', unit: '%', better: 'higher' },
    i2cL3: { name: 'I2C L3', unit: '%', better: 'higher' },
    v2cL1: { name: 'V2C L1', unit: '%', better: 'higher' },
    v2cL2: { name: 'V2C L2', unit: '%', better: 'higher' },
    v2cL3: { name: 'V2C L3', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[1]?.[0] === 'Agent' && g[0]?.[13] === 'All tasks' && g[1]?.[13] === 'Overall');
    if (!t) throw new Error('PrevisWorld Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[13]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const fields: [string, number][] = [
        ['t2cL1', 1], ['t2cL2', 2], ['t2cL3', 3], ['t2cOverall', 4],
        ['i2cL1', 5], ['i2cL2', 6], ['i2cL3', 7], ['i2cOverall', 8],
        ['v2cL1', 9], ['v2cL2', 10], ['v2cL3', 11], ['v2cOverall', 12],
      ];
      for (const [k, i] of fields) {
        const v = num(r[i]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model, score, metrics });
    }
    return checked(rows, 8);
  },
};

export default board;
