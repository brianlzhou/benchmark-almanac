import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/wwn1233/sedareval';
const FEED = 'https://raw.githubusercontent.com/wwn1233/sedareval/main/README.md';

export default {
  benchmark: 'sedareval',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the SedarEval repository README (arXiv:2501.15595).',
  headline: 'SedarEval normalized overall score (0 to 100, higher is better) across eight Chinese evaluation categories from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find((g) => /总分/.test((g[0] ?? []).join(' ')) && /理解/.test((g[0] ?? []).join(' ')));
    if (!t) throw new Error('sedareval: leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      let name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      if (/^gpt4o-eval$/i.test(name)) name = 'GPT-4o';
      else if (/^gpt4-turbo-0125$/i.test(name)) name = 'gpt-4-0125-preview';
      rows.push({ model: guardSnapshot(name), score: round(score, 2) });
    }
    if (rows.length < 20) throw new Error(`sedareval: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
