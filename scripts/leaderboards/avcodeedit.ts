import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.41298';

export default {
  benchmark: 'avcodeedit',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AVCodeEdit (arXiv:${ARXIV}) HTML Table 2.`,
  headline: 'AVCodeEdit task completion instruction-following rate (IF %) across 1,026 audio-video editing tasks from Table 2, with full pass rate (FP) in stats.',
  stats: {
    fp: { name: 'Full pass rate (FP)', unit: '%', better: 'higher' },
    vor: { name: 'Valid output rate (VOR)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /AVCodeEdit/i.test(x.caption));
    if (!t) throw new Error('avcodeedit: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const ifRate = firstNum(r[11]);
      if (ifRate === undefined) continue;
      const metrics: Record<string, number> = {};
      const fp = firstNum(r[12]); if (fp !== undefined) metrics.fp = round(fp, 2);
      const vor = firstNum(r[1]); if (vor !== undefined) metrics.vor = round(vor <= 1 ? vor * 100 : vor, 1);
      rows.push({
        model: guardSnapshot(name),
        score: round(ifRate, 2),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`avcodeedit: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
