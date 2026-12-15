import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/jie-jw-wu/human-eval-comm';
const FEED = 'https://raw.githubusercontent.com/jie-jw-wu/human-eval-comm/main/README.md';

export default {
  benchmark: 'humanevalcomm',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the HumanEvalComm repository README (arXiv:2406.00215).',
  headline: 'HumanEvalComm Pass@1 (%) on ambiguous coding specifications requiring clarification from the repository README.',
  stats: {
    testPassRate: { name: 'Test pass rate', unit: '%', better: 'higher' },
    commRate: { name: 'Communication rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /pass@1/i.test((g[0] ?? []).join(' ')) && /comm\.\s*rate/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('humanevalcomm: Pass@1 table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[2]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const testPass = firstNum(r[4]);
      const commRate = firstNum(r[5]);
      if (testPass !== undefined) metrics.testPassRate = round(testPass, 2);
      if (commRate !== undefined) metrics.commRate = round(commRate, 2);
      rows.push({
        model: guardSnapshot(name),
        score: round(score, 2),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 4) throw new Error(`humanevalcomm: expected >=4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
