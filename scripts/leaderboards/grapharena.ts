import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, fetchFirstOk, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/squareRoot3/GraphArena';
const FEED = 'https://raw.githubusercontent.com/squareRoot3/GraphArena/master/README.md';

export default {
  benchmark: 'grapharena',
  static: 'paper',
  aliases: { 'claude-3.5-sonnet-20241022': 'claude-3-5-sonnet-october-2024' },
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the GraphArena repository README (arXiv:2407.00379).',
  headline: 'GraphArena average graph computation accuracy (%) across polynomial-time and NP-complete small and large problem splits from the repository README (reported proportions scaled to percent).',
  async fetch(): Promise<LeaderboardRow[]> {
    const { text: md } = await fetchFirstOk([
      FEED,
      'https://raw.githubusercontent.com/squareRoot3/GraphArena/main/README.md',
    ]);
    const t = parseMdTables(md).find(
      (g) => /test version/i.test((g[0] ?? []).join(' ')) && /average/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('grapharena: Average table not found');
    const avgIdx = t[0].findIndex((h) => /^average$/i.test(cleanCell(h)));
    if (avgIdx < 0) throw new Error('grapharena: Average column not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      // Parentheses give the test day. An ISO suffix inside a version identifier stays in the model.
      const date = cleanCell(r[1] ?? '').match(/\((\d{4}-\d{2}-\d{2})\)$/)?.[1];
      let name = cleanCell(r[1] ?? '').replace(/\s*\(\d{4}-\d{2}-\d{2}\)\s*$/g, '').trim();
      if (name.includes('/')) name = name.split('/').pop()!.trim();
      if (!name || isRefRow(name)) continue;
      const raw = firstNum(r[avgIdx]);
      if (raw === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        ...(date ? { date } : {}),
        score: round(raw <= 1 ? raw * 100 : raw, 1),
      });
    }
    if (rows.length < 8) throw new Error(`grapharena: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
