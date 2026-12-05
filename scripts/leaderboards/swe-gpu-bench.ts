// SWE-GPU-Bench (ByteDance, arXiv:2611.41278): repository-level GPU software engineering benchmark across 30 repos.
// Reads the current general-set evaluation table (378 tasks) from the official project website, keeping historical
// retained-subset rows with differing denominators separate.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://chenfengshijie.github.io/SWE-GPU-Bench-website/';

const board: Leaderboard = {
  benchmark: 'swe-gpu-bench',
  url: URL,
  feed: URL,
  terms: 'Public leaderboard published on the SWE-GPU-Bench project site by the authors.',
  stats: {
    patchRate: { name: 'Patch apply rate', unit: '%', better: 'higher' },
    compileRate: { name: 'Compile rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const allTables = tables(html);
    // First table is the current 378-task general-set evaluation ("Current general-set evaluation")
    const main = allTables.find(
      (t) =>
        t.length >= 4 &&
        t[0]?.[0]?.text === 'Model' &&
        t[0]?.[1]?.text === 'Framework' &&
        t[0]?.[4]?.text.startsWith('Test'),
    );
    if (!main) throw new Error('SWE-GPU-Bench current general-set table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(1)) {
      const model = r[0]?.text.trim();
      const harness = r[1]?.text.trim() || undefined;
      const patchRate = num(r[2]?.text);
      const compileRate = num(r[3]?.text);
      const score = num(r[4]?.text);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      if (patchRate !== undefined) metrics.patchRate = patchRate;
      if (compileRate !== undefined) metrics.compileRate = compileRate;
      rows.push({
        model,
        harness,
        setting: 'General set (378 tasks)',
        score,
        metrics,
      });
    }
    if (rows.length < 4) throw new Error(`Expected at least 4 SWE-GPU-Bench rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
