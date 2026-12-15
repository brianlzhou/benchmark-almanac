import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2612.02761';

export default {
  benchmark: 'cumath',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CUMath (arXiv:${ARXIV}) HTML Table 11.`,
  headline: 'CUMath zero-shot final-answer accuracy (%) across 2,100 undergraduate mathematics course problems from Table 11 (reported proportions scaled to percent), with CoT accuracy in stats.',
  stats: {
    cotAcc: { name: 'Chain-of-thought accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 11\b/i.test(x.caption) && /Main Results on CUMath/i.test(x.caption));
    if (!t) throw new Error('cumath: Table 11 not found');

    const toPct = (x: number) => round(x <= 1 ? x * 100 : x, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const zs = firstNum(r[1]);
      if (zs === undefined) continue;
      const cot = firstNum(r[5]);
      rows.push({
        model: guardSnapshot(name),
        score: toPct(zs),
        ...(cot !== undefined ? { metrics: { cotAcc: toPct(cot) } } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`cumath: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
