import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/workerred/EEmo-Bench';
const FEED = 'https://raw.githubusercontent.com/workerred/EEmo-Bench/main/README.md';

export default {
  benchmark: 'eemo-bench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the EEmo-Bench repository README (arXiv:2504.16405).',
  headline: 'EEmo-Bench overall emotion assessment accuracy (%) across perception, ranking, and description tasks from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /perception/i.test((g[0] ?? []).join(' ')) && /ranking/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('eemo-bench: main results table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name) || /^(?:sub-categories|model|medium-scale|large-scale|small-scale|proprietary|commercial|open-source)/i.test(name)) continue;
      const score = firstNum(r[r.length - 1]);
      if (score === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(score, 2) });
    }
    if (rows.length < 12) throw new Error(`eemo-bench: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
