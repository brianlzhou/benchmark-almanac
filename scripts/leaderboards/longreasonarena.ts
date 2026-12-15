import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/LongReasonArena/LongReasonArena';
const FEED = 'https://raw.githubusercontent.com/LongReasonArena/LongReasonArena/main/README.md';

export default {
  benchmark: 'longreasonarena',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the LongReasonArena repository README (arXiv:2508.19363).',
  headline: 'Plain unweighted mean accuracy (%) across LongReasonArena difficulty levels 1, 2, and 3 from the repository README.',
  parts: {
    level1: 'Level 1',
    level2: 'Level 2',
    level3: 'Level 3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /level 1/i.test((g[0] ?? []).join(' ')) && /level 2/i.test((g[0] ?? []).join(' ')) && /level 3/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('longreasonarena: Level 1-3 results table not found');
    const l1Idx = t[0].findIndex((h) => /^level 1$/i.test(cleanCell(h)));
    const l2Idx = t[0].findIndex((h) => /^level 2$/i.test(cleanCell(h)));
    const l3Idx = t[0].findIndex((h) => /^level 3$/i.test(cleanCell(h)));
    if (l1Idx < 0 || l2Idx < 0 || l3Idx < 0) throw new Error('longreasonarena: Level columns not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const l1 = firstNum(r[l1Idx]);
      const l2 = firstNum(r[l2Idx]);
      const l3 = firstNum(r[l3Idx]);
      if (l1 === undefined || l2 === undefined || l3 === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round((l1 + l2 + l3) / 3, 2),
        metrics: { level1: round(l1, 1), level2: round(l2, 1), level3: round(l3, 1) },
      });
    }
    if (rows.length < 8) throw new Error(`longreasonarena: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
