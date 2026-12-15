import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2612.08676';

export default {
  benchmark: 'insitu-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from InSitu-Bench (arXiv:${ARXIV}) HTML Table 2.`,
  headline: 'Plain unweighted mean accuracy (%) across InSitu-Bench Multi-frame All and Video All tracks from Table 2.',
  parts: {
    multiFrame: 'Multi-frame All',
    video: 'Video All',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Multi-frame/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('insitu-bench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const mf = firstNum(r[8]);
      const vid = firstNum(r[12]);
      if (mf === undefined || vid === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round((mf + vid) / 2, 2),
        metrics: { multiFrame: round(mf, 1), video: round(vid, 1) },
      });
    }
    if (rows.length < 10) throw new Error(`insitu-bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
