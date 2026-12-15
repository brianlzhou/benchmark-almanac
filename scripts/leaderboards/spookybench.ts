import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const URL = 'https://timeblindness.github.io/';

export default {
  benchmark: 'spookybench',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper results published on the SpookyBench project page (arXiv:2505.24867).',
  headline: 'SpookyBench direct-prompt temporal perception accuracy (%) across 29 evaluated video and multimodal models from the project page.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const t = parseHtmlTables(html).find(
      (g) => /^model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /direct prompt/i.test(cleanCell(g[0]?.[1] ?? '')),
    );
    if (!t) throw new Error('spookybench: Direct Prompt table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      const size = cleanCell(r[3] ?? '').match(/^(\d+(?:\.\d+)?)B$/);
      rows.push({ model: guardSnapshot(name), score: round(score, 1), ...(size ? { params: Number(size[1]) } : {}) });
    }
    if (rows.length < 20) throw new Error(`spookybench: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
