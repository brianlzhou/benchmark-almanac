import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.19384';

export default {
  benchmark: 'mma-safetybench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MMA-SafetyBench (arXiv:${ARXIV}) HTML Table 2.`,
  headline: 'Plain unweighted mean visual semantic hijacking attack success rate (ASR %, lower is better) across Web, Document, GUI, Mobile, and Video domains from Table 2.',
  parts: {
    web: 'Web',
    document: 'Document',
    gui: 'GUI',
    mobile: 'Mobile',
    video: 'Video',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Victim Model/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('mma-safetybench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const vals = [1, 2, 3, 4, 5].map((c) => firstNum(r[c]));
      if (vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      rows.push({
        model: guardSnapshot(name),
        score: round(nums.reduce((a, b) => a + b, 0) / 5, 2),
        metrics: {
          web: round(nums[0], 2),
          document: round(nums[1], 2),
          gui: round(nums[2], 2),
          mobile: round(nums[3], 2),
          video: round(nums[4], 2),
        },
      });
    }
    if (rows.length < 7) throw new Error(`mma-safetybench: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
