import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/qhjqhj00/OpticsLab';
const FEED = 'https://raw.githubusercontent.com/qhjqhj00/OpticsLab/main/README.md';

export default {
  benchmark: 'opticslab',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official OpticsLab repository README (arXiv:2612.13082).',
  headline: 'Overall strict-200 pass rate (%) across 200 optical-engineering tasks from the official OpticsLab eval200 leaderboard, with Hard/Easy pass rates, Pass@75%B, Mean Proc, Norm, and Cal in stats.',
  parts: {
    hard: 'Hard pass rate',
    easy: 'Easy pass rate',
  },
  stats: {
    pass75B: { name: 'Pass@75%B', unit: '%', better: 'higher' },
    meanProc: { name: 'Mean procedural score', unit: 'score', better: 'higher' },
    norm: { name: 'Normalized score', unit: 'score', better: 'higher' },
    cal: { name: 'Calibration score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 15 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /Pass Rate:\s*All/i.test(cleanCell(g[0]?.[1] ?? '')),
    );
    if (!t) throw new Error('opticslab: eval200 leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const hard = firstNum(r[2]); if (hard !== undefined) metrics.hard = hard;
      const easy = firstNum(r[3]); if (easy !== undefined) metrics.easy = easy;
      const p75 = firstNum(r[4]); if (p75 !== undefined) metrics.pass75B = p75;
      const mp = firstNum(r[5]); if (mp !== undefined) metrics.meanProc = mp;
      const norm = firstNum(r[6]); if (norm !== undefined) metrics.norm = norm;
      const cal = firstNum(r[7]); if (cal !== undefined) metrics.cal = cal;
      rows.push({ model, score, metrics });
    }
    if (rows.length < 15) throw new Error(`opticslab: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
