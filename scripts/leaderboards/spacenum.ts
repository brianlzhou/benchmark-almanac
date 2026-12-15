import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxSpanTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.23898';

const MODEL_MAP: Record<string, string> = {
  'Gemma-3-27B': 'Gemma 3 27B',
  'Gemma-3-12B': 'Gemma 3 12B',
  'Gemma-3-4B': 'Gemma 3 4B',
};

function mean(vals: number[]): number | undefined {
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : undefined;
}

export default {
  benchmark: 'spacenum',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SpaceNum (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline:
    'Overall macro-average accuracy (%) across all 20 spatial numerical subtasks from Table 2, with category-direction averages in parts and Dynamic Transition / Static Layout averages in stats.',
  parts: {
    dynNum2Space: { name: 'Num2Space (Move and Rotate)', group: 'Dynamic Transition' },
    dynSpace2Num: { name: 'Space2Num (Move and Rotate)', group: 'Dynamic Transition' },
    staticNum2Space: { name: 'Num2Space (1D, 2D, and 3D Map)', group: 'Static Layout' },
    staticSpace2Num: { name: 'Space2Num (1D, 2D, and 3D Map)', group: 'Static Layout' },
  },
  stats: {
    dynamicAvg: { name: 'Dynamic Transition Average', unit: '%', better: 'higher' },
    staticAvg: { name: 'Static Layout Average', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxSpanTables(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /SpaceNum/i.test(x.caption),
    );
    if (!t) throw new Error('spacenum: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(4)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^random/i.test(raw)) continue;

      const avg = firstNum(r[2]);
      if (avg === undefined) continue;

      const nums = (from: number, to: number) => {
        const out: number[] = [];
        for (let i = from; i <= to; i++) {
          const v = firstNum(r[i]);
          if (v !== undefined) out.push(v);
        }
        return out;
      };

      const dN2S = nums(3, 6);
      const dS2N = nums(7, 10);
      const sN2S = nums(11, 16);
      const sS2N = nums(17, 22);

      const metrics: Record<string, number> = {};
      const mDN2S = mean(dN2S);
      const mDS2N = mean(dS2N);
      const mSN2S = mean(sN2S);
      const mSS2N = mean(sS2N);
      const mDyn = mean([...dN2S, ...dS2N]);
      const mStat = mean([...sN2S, ...sS2N]);

      if (mDN2S !== undefined) metrics.dynNum2Space = round(mDN2S, 2);
      if (mDS2N !== undefined) metrics.dynSpace2Num = round(mDS2N, 2);
      if (mSN2S !== undefined) metrics.staticNum2Space = round(mSN2S, 2);
      if (mSS2N !== undefined) metrics.staticSpace2Num = round(mSS2N, 2);
      if (mDyn !== undefined) metrics.dynamicAvg = round(mDyn, 2);
      if (mStat !== undefined) metrics.staticAvg = round(mStat, 2);

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(avg, 2),
        metrics,
      });
    }

    if (rows.length < 18) throw new Error(`spacenum: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
