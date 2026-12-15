import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.26659';

export default {
  benchmark: 'spatialscout',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SpatialScout (arXiv:${ARXIV}) HTML Table 3.`,
  headline: 'SpatialScout all-targets object-micro mean IoU (%) across 80 indoor scenes and 3,140 objects from Table 3.',
  stats: {
    submittedIou0: { name: 'Submitted targets IoU > 0%', unit: '%', better: 'higher' },
    submittedIou50: { name: 'Submitted targets IoU > 50%', unit: '%', better: 'higher' },
    submittedIou90: { name: 'Submitted targets IoU > 90%', unit: '%', better: 'higher' },
    submittedIou: { name: 'Submitted targets mean IoU', unit: '%', better: 'higher' },
    iou50: { name: 'All targets IoU > 50%', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /All targets/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('spatialscout: Table 3 not found');

    if (t.rows[0][6] !== 'Submitted targets' || t.rows[1].slice(7).join('|') !== '> 0 %|> 50 %|> 90 %') {
      throw new Error('spatialscout: submitted target thresholds changed');
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const miou = firstNum(r[2]);
      if (miou === undefined) continue;
      const effort = (r[1] ?? '').trim() || undefined;
      const metrics: Record<string, number> = {};
      for (const [j, threshold] of [0, 50, 90].entries()) {
        const rate = firstNum(r[j + 7]);
        if (rate !== undefined) metrics['submittedIou' + threshold] = rate;
      }
      const i50 = firstNum(r[4]); if (i50 !== undefined) metrics.iou50 = round(i50, 2);
      const sub = firstNum(r[6]); if (sub !== undefined) metrics.submittedIou = round(sub, 2);
      rows.push({
        model: guardSnapshot(name),
        score: round(miou, 2),
        ...(effort ? { setting: effort } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 6) throw new Error(`spatialscout: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
