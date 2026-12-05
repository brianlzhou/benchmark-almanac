// The 13-task research track has a pass-rate headline. The six specialized tasks have no combined score.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { mdTables, ghRaw } from './big-bench-extra-hard.ts';
const feed = ghRaw('Tencent-Hunyuan/HyBioBench', 'README.md');
const board: Leaderboard = {
  benchmark: 'hybiobench', url: 'https://github.com/Tencent-Hunyuan/HyBioBench', feed,
  terms: 'Public official research-track results, credited to Tencent Hy and Tencent AI for Life Sciences Lab.',
  headline: 'End-to-End Research single-run pass rate (13 tasks)',
  aliases: { 'Hy4': 'tencent-hy4' },
  async fetch() {
    const t = mdTables(await fetchText(feed)).find(t => t.head.includes('Single-Run Pass Rate'));
    if (!t) throw new Error('HyBioBench research table missing');
    return t.rows.map(r => {
      const score = Number.parseFloat(r[3]);
      if (!Number.isFinite(score)) throw new Error('Invalid HyBioBench score');
      return { model: r[1], harness: 'Claude Code', setting: r[2], score, cost: Number(r[5].replace('$', '')), trials: 5 };
    });
  },
};
export default board;
