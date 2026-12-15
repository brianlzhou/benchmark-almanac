import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2609.04384';

export default {
  benchmark: 'chinese-social-pragmatic-inference-benchmark',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Chinese Social Pragmatic Inference Benchmark (arXiv:${ARXIV}) HTML Table 4.`,
  headline: 'Full-context literal-word-override (LWO) pragmatic inference accuracy (%) across 4,735 Chinese social media items from Table 4, with comment-only accuracy in stats.',
  stats: {
    commentOnly: { name: 'Comment-only accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 4\b/i.test(x.caption) && /Full context/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('chinese-social-pragmatic-inference-benchmark: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const full = firstNum(r[1]);
      if (full === undefined) continue;
      const co = firstNum(r[2]);
      rows.push({
        model: guardSnapshot(name),
        score: round(full, 2),
        ...(co !== undefined ? { metrics: { commentOnly: round(co, 2) } } : {}),
      });
    }
    if (rows.length < 6) throw new Error(`chinese-social-pragmatic-inference-benchmark: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
