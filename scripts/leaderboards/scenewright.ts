import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.40692';

export default {
  benchmark: 'scenewright',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SceneWright (arXiv:${ARXIV}) HTML Table 1.`,
  headline: 'SceneWright overall 3D scene reconstruction score J (%) across sparse-view (T1) and dense-view (T2) tracks from Table 1 (reported 0 to 1 values scaled to percent).',
  parts: {
    sparseT1: 'T1 sparse views',
    denseT2: 'T2 dense views',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /SceneWright/i.test(x.caption));
    if (!t) throw new Error('scenewright: Table 1 not found');

    const toPct = (x: number) => round(x <= 1 ? x * 100 : x, 1);
    const rows: LeaderboardRow[] = [];
    let curHarness = '';
    for (const r of t.rows.slice(2)) {
      const c0 = (r[0] ?? '').trim();
      if (/^(?:Vendor CLI|OpenCode)/i.test(c0) && firstNum(r[11]) === undefined) {
        curHarness = c0;
        continue;
      }
      if (!c0 || isRefRow(c0)) continue;
      const overall = firstNum(r[11]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      const t1 = firstNum(r[5]); if (t1 !== undefined) metrics.sparseT1 = toPct(t1);
      const t2 = firstNum(r[10]); if (t2 !== undefined) metrics.denseT2 = toPct(t2);
      rows.push({
        model: guardSnapshot(c0),
        score: toPct(overall),
        ...(curHarness ? { harness: curHarness } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`scenewright: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
