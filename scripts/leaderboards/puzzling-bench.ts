// Puzzling-Bench evaluates models on 23,777 human-written puzzles with community-verified answers.
// Table 4 reports Pilot-255 accuracy (%) judged by Opus 4.8 (primary, with 95% CI), Opus 5.5 and GPT-5.6 along with judge spread and errored rows for 9 frontier models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2611.34331v1';

const board: Leaderboard = {
  benchmark: 'puzzling-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.34331',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2611.34331 with robots.txt allowing HTML access.',
  stats: {
    opus55Judge: { name: 'Opus 5.5 judge accuracy', unit: '%', better: 'higher' },
    gpt56Judge: { name: 'GPT-5.6 judge accuracy', unit: '%', better: 'higher' },
    judgeSpread: { name: 'Cross-judge spread', unit: '%', better: 'lower' },
    erroredRows: { name: 'Errored puzzles excluded', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[1]?.[0] === 'Model' && g[1]?.[2] === 'Opus 4.8' && g[1]?.[7] === 'Errored rows');
    if (!t) throw new Error('Puzzling-Bench Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[2]);
      if (!model || score === undefined) continue;
      const harnessEffort = (r[1] ?? '').trim();
      const setting = harnessEffort ? `Pilot-255, Harness ${harnessEffort.replace(/\s*\/\s*/, ', ')}` : 'Pilot-255';
      const ciMatch = (r[3] ?? '').match(/(\d+(?:\.\d+)?)\s*[^\d.]+\s*(\d+(?:\.\d+)?)/);
      const low = ciMatch ? num(ciMatch[1]) : undefined;
      const high = ciMatch ? num(ciMatch[2]) : undefined;
      const metrics: Record<string, number> = {};
      const opus55 = num(r[4]);
      const gpt56 = num(r[5]);
      const spread = num(r[6]);
      const errored = num(r[7]);
      if (opus55 !== undefined) metrics.opus55Judge = opus55;
      if (gpt56 !== undefined) metrics.gpt56Judge = gpt56;
      if (spread !== undefined) metrics.judgeSpread = spread;
      if (errored !== undefined) metrics.erroredRows = errored;
      rows.push({
        model,
        setting,
        score,
        ...(low !== undefined && high !== undefined ? { low, high } : {}),
        metrics,
      });
    }
    return checked(rows, 9);
  },
};

export default board;
