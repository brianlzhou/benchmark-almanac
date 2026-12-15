import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/teal024/WorldCast';
const FEED = 'https://raw.githubusercontent.com/teal024/WorldCast/main/README.md';

export default {
  benchmark: 'worldcast',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official WorldCast repository README (arXiv:2610.20731).',
  headline: 'Overall accuracy (%) across L3 and L4 visual world-forecasting levels from the official WorldCast README leaderboard.',
  parts: {
    l3: 'Level 3 (L3)',
    l4: 'Level 4 (L4)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 10 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /^L3$/i.test(cleanCell(g[0]?.[3] ?? '')) && /^Overall$/i.test(cleanCell(g[0]?.[5] ?? '')),
    );
    if (!t) throw new Error('worldcast: Leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[5]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const l3 = firstNum(r[3]); if (l3 !== undefined) metrics.l3 = l3;
      const l4 = firstNum(r[4]); if (l4 !== undefined) metrics.l4 = l4;
      rows.push({ model, score, metrics });
    }
    if (rows.length < 10) throw new Error(`worldcast: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
