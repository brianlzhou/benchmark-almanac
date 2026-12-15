// KITTI Vision Benchmark Suite: 2D Object Detection (Car) leaderboard.
// KITTI ranks each benchmark track separately; 2D Car Moderate AP is higher-is-better to match the catalog direction.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const FEED = 'https://www.cvlibs.net/datasets/kitti/eval_object.php?obj_benchmark=2d';

const board: Leaderboard = {
  benchmark: 'kitti-vision-benchmark-suite',
  url: FEED,
  feed: FEED,
  headline: 'KITTI ranks each task separately, so the headline uses Car Moderate AP (percent) from the 2D Object Detection leaderboard.',
  terms: 'KITTI publishes this leaderboard for research evaluation. Results are credited to the KITTI Vision Benchmark Suite.',
  parts: {
    easy: { name: 'Easy', group: 'Difficulty', unit: '%' },
    hard: { name: 'Hard', group: 'Difficulty', unit: '%' },
  },
  stats: {
    runtime: { name: 'Runtime', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const table = tables(await fetchText(FEED)).find((t) => t.some((r) => r.some((c) => c.text === 'Method')));
    if (!table) throw new Error('KITTI 2D Object Detection table missing');
    const rows: LeaderboardRow[] = [];
    for (const c of table.slice(1)) {
      if (!/^\d+$/.test(c[0]?.text.trim() ?? '')) continue;
      const model = c[1]?.text.trim();
      const moderate = num(c[4]?.text);
      const easy = num(c[5]?.text);
      const hard = num(c[6]?.text);
      if (!model || moderate === undefined) continue;
      const metrics: Record<string, number> = {};
      if (easy !== undefined) metrics.easy = easy;
      if (hard !== undefined) metrics.hard = hard;
      const rtText = c[7]?.text ?? '';
      const runtime = /\bs\b/i.test(rtText) ? num(rtText) : undefined;
      if (runtime !== undefined && runtime > 0) metrics.runtime = runtime;
      rows.push({
        model,
        score: moderate,
        setting: 'Car 2D detection',
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 100) throw new Error(`KITTI 2D Object Detection table has only ${rows.length} methods`);
    return rows;
  },
};

export default board;
