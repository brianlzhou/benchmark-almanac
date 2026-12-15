import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/mtkresearch/RAD-Bench';
const FEED = 'https://raw.githubusercontent.com/mtkresearch/RAD-Bench/main/README.md';

export default {
  benchmark: 'rad-bench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the RAD-Bench repository README (arXiv:2409.12558).',
  headline: 'RAD-Bench average multi-turn retrieval-augmented dialogue score (0 to 10, higher is better) across six domains from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /academic/i.test((g[0] ?? []).join(' ')) && /average/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('rad-bench: Average results table not found');
    const avgIdx = t[0].findIndex((h) => /^average$/i.test(cleanCell(h)));
    if (avgIdx < 0) throw new Error('rad-bench: Average column not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[avgIdx]);
      if (score === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(score, 2) });
    }
    if (rows.length < 10) throw new Error(`rad-bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
