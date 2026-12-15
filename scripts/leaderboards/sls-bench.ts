import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.16412';

export default {
  benchmark: 'sls-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SLS-Bench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: 'SLS-Bench mean incident summarization score (0 to 1, higher is better) across 90 IT incident log streams from Table 1.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /Score\/\$/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('sls-bench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      let name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      let setting: string | undefined;
      const m = name.match(/^(.+?)\s*\((low|medium|high|max|minimal|none|default)\)\s*$/i);
      if (m) {
        name = m[1].trim();
        setting = m[2].toLowerCase();
      }
      const cost = firstNum(r[2]);
      rows.push({
        model: guardSnapshot(name),
        score: round(score, 2),
        ...(setting ? { setting } : {}),
        ...(cost !== undefined ? { cost: round(cost, 2) } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`sls-bench: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
