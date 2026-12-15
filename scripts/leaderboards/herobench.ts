import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, fetchFirstOk, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/stefanrer/HeroBench';
const FEED = 'https://raw.githubusercontent.com/stefanrer/HeroBench/master/README.md';

export default {
  benchmark: 'herobench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the HeroBench repository README (arXiv:2508.12782).',
  headline: 'HeroBench RPG quest-planning task success rate (%) across 24 models from the repository README.',
  stats: {
    meanScore: { name: 'Mean quest score', unit: 'score', better: 'higher' },
    totalTokens: { name: 'Mean tokens', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { text: md } = await fetchFirstOk([
      FEED,
      'https://raw.githubusercontent.com/stefanrer/HeroBench/main/README.md',
    ]);
    const t = parseMdTables(md).find(
      (g) => /^model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /success\s*%/i.test(cleanCell(g[0]?.[1] ?? '')),
    );
    if (!t) throw new Error('herobench: Success % table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      let name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const succ = firstNum(r[1]);
      if (succ === undefined) continue;
      let setting: string | undefined;
      if (/\(t\)$/i.test(name)) {
        name = name.replace(/\s*\(t\)$/i, '').trim();
        setting = 'thinking';
      }
      const metrics: Record<string, number> = {};
      const meanScore = firstNum(r[2]);
      const tokens = firstNum(r[3]);
      if (meanScore !== undefined) metrics.meanScore = round(meanScore, 1);
      if (tokens !== undefined) metrics.totalTokens = Math.round(tokens);
      rows.push({
        model: guardSnapshot(name),
        score: round(succ, 1),
        ...(setting ? { setting } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`herobench: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
