import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/Alice1998/URS';
const FEED = 'https://raw.githubusercontent.com/Alice1998/URS/main/README.md';

export default {
  benchmark: 'urs-user-centric',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the URS repository README (arXiv:2404.13940).',
  headline: 'URS overall multi-intent score (0 to 10, higher is better) across 1,031 evaluated user-reported cases from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /solve problem/i.test((g[0] ?? []).join(' ')) && /\ball\b/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('urs-user-centric: results table not found');
    const allIdx = t[0].findIndex((h) => /^all$/i.test(cleanCell(h)));
    if (allIdx < 0) throw new Error('urs-user-centric: All column not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name) || /^cases$/i.test(name)) continue;
      const score = firstNum(r[allIdx]);
      if (score === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(score, 2) });
    }
    if (rows.length < 8) throw new Error(`urs-user-centric: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
