import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/Thomasyyj/LongBio-Benchmark';
const FEED = 'https://raw.githubusercontent.com/Thomasyyj/LongBio-Benchmark/main/README.md';

export default {
  benchmark: 'longbiobench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the LongBio-Benchmark repository README (arXiv:2506.02921).',
  headline: 'LongBioBench 128k-context average accuracy (%) across Understanding, Reasoning, and Trustworthy dimensions from the repository README.',
  parts: {
    understanding: 'Understanding',
    reasoning: 'Reasoning',
    trustworthy: 'Trustworthy',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /^128k$/i.test(cleanCell(g[0]?.[0] ?? '')) && /understanding/i.test(cleanCell(g[0]?.[1] ?? '')),
    );
    if (!t) throw new Error('longbiobench: 128k leaderboard table not found');
    const avgIdx = t[0].findIndex((h) => /^avg$/i.test(cleanCell(h)));
    if (avgIdx < 0) throw new Error('longbiobench: avg column not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const avg = firstNum(r[avgIdx]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const u = firstNum(r[1]); if (u !== undefined) metrics.understanding = round(u, 1);
      const re = firstNum(r[2]); if (re !== undefined) metrics.reasoning = round(re, 1);
      const tr = firstNum(r[3]); if (tr !== undefined) metrics.trustworthy = round(tr, 1);
      rows.push({
        model: guardSnapshot(name),
        score: round(avg, 2),
        setting: '128k',
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`longbiobench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
