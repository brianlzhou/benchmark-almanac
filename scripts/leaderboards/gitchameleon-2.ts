import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const URL = 'https://gitchameleon-2-0.github.io/';

export default {
  benchmark: 'gitchameleon-2',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper results published on the GitChameleon 2.0 project page (arXiv:2507.12367).',
  headline: 'GitChameleon 2.0 hidden-test version-conditioned code generation success rate (%) from the project page.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const t = parseHtmlTables(html).find(
      (g) => /^model$/i.test(cleanCell(g[0]?.[1] ?? '')) && /success rate/i.test(cleanCell(g[0]?.[2] ?? '')) && g.length >= 7,
    );
    if (!t) throw new Error('gitchameleon-2: main Success Rate table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[1] ?? '');
      if (!name || isRefRow(name) || /open-weights/i.test(name)) continue;
      const score = firstNum(r[2]);
      if (score === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(score, 1) });
    }
    if (rows.length < 6) throw new Error(`gitchameleon-2: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
