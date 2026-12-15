import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/zhang-xinyu-1204/PhysReason';
const FEED = 'https://raw.githubusercontent.com/zhang-xinyu-1204/PhysReason/main/README.md';

export default {
  benchmark: 'physreason',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the PhysReason repository README (arXiv:2502.12054).',
  headline: 'PhysReason average physics reasoning accuracy (%) across Knowledge, Easy, Medium, and Hard splits from the repository README.',
  parts: {
    knowledge: 'Knowledge',
    easy: 'Easy',
    medium: 'Medium',
    hard: 'Hard',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /^model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /^k\.$/i.test(cleanCell(g[0]?.[1] ?? '')) && /^avg\.$/i.test(cleanCell(g[0]?.[5] ?? '')),
    );
    if (!t) throw new Error('physreason: Avg. results table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const avg = firstNum(r[5]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const k = firstNum(r[1]); if (k !== undefined) metrics.knowledge = round(k, 2);
      const e = firstNum(r[2]); if (e !== undefined) metrics.easy = round(e, 2);
      const m = firstNum(r[3]); if (m !== undefined) metrics.medium = round(m, 2);
      const h = firstNum(r[4]); if (h !== undefined) metrics.hard = round(h, 2);
      rows.push({
        model: guardSnapshot(name),
        score: round(avg, 2),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 6) throw new Error(`physreason: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
