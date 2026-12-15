import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, fetchFirstOk, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/salesforce/factualNLG';
const FEED = 'https://raw.githubusercontent.com/salesforce/factualNLG/master/README.md';

export default {
  benchmark: 'summedits',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the Salesforce factualNLG repository README (arXiv:2305.14540).',
  headline: 'SummEdits overall balanced factual inconsistency detection accuracy (%) across ten domains from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const { text: md } = await fetchFirstOk([
      FEED,
      'https://raw.githubusercontent.com/salesforce/factualNLG/main/README.md',
    ]);
    const t = parseMdTables(md).find(
      (g) => /podcast/i.test((g[0] ?? []).join(' ')) && /overall/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('summedits: Overall table not found');
    const ovIdx = t[0].findIndex((h) => /^overall$/i.test(cleanCell(h)));
    if (ovIdx < 0) throw new Error('summedits: Overall column not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[ovIdx]);
      if (score === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(score, 1) });
    }
    if (rows.length < 12) throw new Error(`summedits: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
