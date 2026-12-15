import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/Anjiang-Wei/EquiBench';
const FEED = 'https://raw.githubusercontent.com/Anjiang-Wei/EquiBench/main/README.md';

export default {
  benchmark: 'equibench',
  static: 'paper',
  aliases: { 'claude3.5-sonnet-2024-10-22': 'claude-3-5-sonnet-october-2024' },
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the EquiBench repository README (arXiv:2502.12466).',
  headline: 'EquiBench overall semantic equivalence accuracy (%) across six compiler-analysis categories from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /overall accuracy/i.test((g[0] ?? []).join(' ')) && /\bdce\b/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('equibench: Overall Accuracy table not found');
    const scoreIdx = t[0].findIndex((h) => /overall accuracy/i.test(h));
    if (scoreIdx < 0) throw new Error('equibench: Overall Accuracy column not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[scoreIdx]);
      if (score === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(score, 1) });
    }
    if (rows.length < 10) throw new Error(`equibench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
