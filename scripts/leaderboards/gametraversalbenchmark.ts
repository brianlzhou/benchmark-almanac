import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/umair-nasir14/Game-Traversal-Benchmark';
const FEED = 'https://raw.githubusercontent.com/umair-nasir14/Game-Traversal-Benchmark/main/README.md';

export default {
  benchmark: 'gametraversalbenchmark',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the Game-Traversal-Benchmark repository README (arXiv:2410.07765).',
  headline: 'GameTraversalBenchmark composite GTBS score (%) on 2D grid map traversal from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /^model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /^gtbs/i.test(cleanCell(g[0]?.[1] ?? '')),
    );
    if (!t) throw new Error('gametraversalbenchmark: GTBS table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      let name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name) || /^random-/i.test(name)) continue;
      if (/^GPT-4-o$/i.test(name)) name = 'GPT-4o';
      const score = firstNum((r[1] ?? '').replace(/\$/g, ''));
      if (score === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(score, 2) });
    }
    if (rows.length < 8) throw new Error(`gametraversalbenchmark: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
