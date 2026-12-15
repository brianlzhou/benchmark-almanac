import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/HKUSTDial/VisJudgeBench';
const FEED = 'https://raw.githubusercontent.com/HKUSTDial/VisJudgeBench/main/README.md';

export default {
  benchmark: 'visjudge-bench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the VisJudgeBench repository README (arXiv:2510.22373).',
  headline: 'VisJudge-Bench mean absolute error (MAE, lower is better) against human visualization quality judgments from the repository README.',
  stats: {
    mse: { name: 'Mean squared error (MSE)', unit: 'score', better: 'lower' },
    correlation: { name: 'Human correlation', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /\bmae\b/i.test((g[0] ?? []).join(' ')) && /\bmse\b/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('visjudge-bench: MAE table not found');
    const maeIdx = t[0].findIndex((h) => /^mae\b/i.test(cleanCell(h)));
    const mseIdx = t[0].findIndex((h) => /^mse\b/i.test(cleanCell(h)));
    const corrIdx = t[0].findIndex((h) => /correlation/i.test(cleanCell(h)));
    if (maeIdx < 0) throw new Error('visjudge-bench: MAE column not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const mae = firstNum(r[maeIdx]);
      if (mae === undefined) continue;
      const metrics: Record<string, number> = {};
      const mse = mseIdx >= 0 ? firstNum(r[mseIdx]) : undefined;
      const corr = corrIdx >= 0 ? firstNum(r[corrIdx]) : undefined;
      if (mse !== undefined) metrics.mse = round(mse, 3);
      if (corr !== undefined) metrics.correlation = round(corr, 3);
      rows.push({
        model: guardSnapshot(name),
        score: round(mae, 3),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`visjudge-bench: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
