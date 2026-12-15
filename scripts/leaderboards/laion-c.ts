import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseMdTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://github.com/FanfeiLi/LAION-C';
const FEED = 'https://raw.githubusercontent.com/FanfeiLi/LAION-C/main/README.md';

export default {
  benchmark: 'laion-c',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Static paper evaluation table in the official FanfeiLi LAION-C GitHub repository README (ICLR 2025).',
  headline: 'Average top-1 out-of-distribution superclass classification accuracy (%) on LAION-C from the official repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = parseMdTables(md).find(
      (t) => /Model Name/i.test(t[0]?.[1] ?? '') && /Avg\. Accuracy/i.test(t[0]?.[2] ?? ''),
    );
    if (!tbl) throw new Error('laion-c: leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const raw = (r[1] ?? '').trim();
      const score = num(r[2]);
      if (!raw || score === undefined || /human/i.test(raw)) continue;
      rows.push({ model: guardUndated(raw), score });
    }
    if (rows.length < 8) throw new Error(`laion-c: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
