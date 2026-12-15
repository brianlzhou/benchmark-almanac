import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/lililibaohang/TandemBench';
const FEED = 'https://raw.githubusercontent.com/lililibaohang/TandemBench/main/README.md';

export default {
  benchmark: 'tandembench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official TandemBench repository README (arXiv:2611.05827).',
  headline: 'Decision Accuracy (DA, %) across all evaluated Decision Models and General Models from the official TandemBench README, with Verification Accuracy (VA, %) in stats.',
  stats: {
    paramsFirst: { name: 'Parameters (first figure)', unit: 'billions' },
    paramsSecond: { name: 'Parameters (second figure)', unit: 'billions' },
    va: { name: 'Verification Accuracy (VA)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const decision = tables.find(
      (g) => g.length >= 25 && /^Model$/i.test(cleanCell(g[0]?.[1] ?? '')) && /^DA/i.test(cleanCell(g[0]?.[3] ?? '')) && /^VA/i.test(cleanCell(g[0]?.[4] ?? '')),
    );
    const general = tables.find(
      (g) => g.length >= 8 && /^Model$/i.test(cleanCell(g[0]?.[1] ?? '')) && /^DA/i.test(cleanCell(g[0]?.[4] ?? '')) && /^VA/i.test(cleanCell(g[0]?.[5] ?? '')),
    );
    if (!decision || !general) throw new Error('tandembench: Decision or General table not found');
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const [tbl, daCol, vaCol] of [[decision, 3, 4], [general, 4, 5]] as const) {
      for (const r of tbl.slice(1)) {
        const model = guardSnapshot(r[1] ?? '');
        if (!model || isRefRow(model) || seen.has(model.toLowerCase())) continue;
        const da = firstNum(r[daCol]);
        if (da === undefined) continue;
        const metrics: Record<string, number> = {};
        const va = firstNum(r[vaCol]); if (va !== undefined) metrics.va = va;
        seen.add(model.toLowerCase());
        const size = cleanCell(r[2]).match(/^(\d+(?:\.\d+)?)(?:\/(\d+(?:\.\d+)?))?$/);
        if (size?.[2]) {
          metrics.paramsFirst = Number(size[1]);
          metrics.paramsSecond = Number(size[2]);
        }
        const tokens = tbl === general && cleanCell(tbl[0][3]) === 'Avg. output tokens' ? firstNum(r[3]) : undefined;
        rows.push({ model, score: da, metrics, ...(size && !size[2] ? { params: Number(size[1]) } : {}), tokens });
      }
    }
    if (rows.length < 40) throw new Error(`tandembench: expected >=40 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
