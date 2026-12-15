import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, fetchFirstOk, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/WenxuanZhu1103/4D-Bench';
const FEED = 'https://raw.githubusercontent.com/WenxuanZhu1103/4D-Bench/master/README.md';

export default {
  benchmark: '4d-bench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the 4D-Bench repository README (arXiv:2503.17827).',
  headline: '4D-Bench overall 4D object QA accuracy (%) across counting, temporal, action, spatial, and appearance tasks from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const { text: md } = await fetchFirstOk([
      FEED,
      'https://raw.githubusercontent.com/WenxuanZhu1103/4D-Bench/main/README.md',
    ]);
    const t = parseMdTables(md).find(
      (g) => /object counting/i.test((g[0] ?? []).join(' ')) && /overall/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('4d-bench: Overall QA table not found');
    const ovIdx = t[0].findIndex((h) => /^overall/i.test(cleanCell(h)));
    if (ovIdx < 0) throw new Error('4d-bench: Overall column not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[ovIdx]);
      if (score === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(score, 2) });
    }
    if (rows.length < 10) throw new Error(`4d-bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
