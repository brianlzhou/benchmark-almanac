import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/mbzuai-oryx/ALM-Bench';
const FEED = 'https://raw.githubusercontent.com/mbzuai-oryx/ALM-Bench/main/README.md';

export default {
  benchmark: 'alm-bench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the ALM-Bench repository README (arXiv:2411.16508).',
  headline: 'ALM-Bench multimodal cultural QA accuracy (%) without country metadata hints across 100 languages from the repository README.',
  stats: {
    withCountry: { name: 'Accuracy with country info', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /with country info/i.test((g[0] ?? []).join(' ')) && /without country info/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('alm-bench: results table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const withC = firstNum(r[1]);
      const withoutC = firstNum(r[2]);
      if (withoutC === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round(withoutC, 2),
        ...(withC !== undefined ? { metrics: { withCountry: round(withC, 2) } } : {}),
      });
    }
    if (rows.length < 3) throw new Error(`alm-bench: expected >=3 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
