import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2612.07105';

export default {
  benchmark: 'urbanagentbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from UrbanAgentBench (arXiv:${ARXIV}) HTML Table 4.`,
  headline: 'Plain unweighted mean outcome accuracy (%) across Urban-Map-Web and Urban-Satellite tracks from Table 4.',
  parts: {
    mapWeb: 'Urban-Map-Web',
    satellite: 'Urban-Satellite',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 4\b/i.test(x.caption) && /Outcome Acc/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('urbanagentbench: Table 4 not found');

    const byModel = new Map<string, { mapWeb?: number; satellite?: number }>();
    let track: 'mapWeb' | 'satellite' | '' = '';
    for (const r of t.rows.slice(1)) {
      const c0 = (r[0] ?? '').trim();
      if (/Urban-Map-Web/i.test(c0)) { track = 'mapWeb'; continue; }
      if (/Urban-Satellite/i.test(c0)) { track = 'satellite'; continue; }
      if (!track || !c0 || isRefRow(c0)) continue;
      const out = firstNum(r[3]);
      if (out === undefined) continue;
      const rec = byModel.get(c0) ?? {};
      rec[track] = round(out, 1);
      byModel.set(c0, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const [name, rec] of byModel) {
      if (rec.mapWeb === undefined || rec.satellite === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round((rec.mapWeb + rec.satellite) / 2, 2),
        metrics: { mapWeb: rec.mapWeb, satellite: rec.satellite },
      });
    }
    if (rows.length < 6) throw new Error(`urbanagentbench: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
