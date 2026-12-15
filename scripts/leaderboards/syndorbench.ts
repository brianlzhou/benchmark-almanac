import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax3-tables.ts';

const board: Leaderboard = {
  benchmark: 'syndorbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.31823',
  feed: 'https://arxiv.org/html/2609.31823',
  terms: 'Table 3 from the SynDORBench paper (arXiv:2609.31823, CC BY 4.0).',
  headline: 'Unweighted mean presence classification accuracy across the 5.4 m, 10.8 m, and 23.0 m DORI-calibrated distances.',
  parts: {
    dist5m: '5.4 m',
    dist11m: '10.8 m',
    dist23m: '23.0 m',
  },
  stats: {
    meanF1: { name: 'Mean Macro-F1', unit: '%', better: 'higher' },
    f1At5m: { name: '5.4 m Macro-F1', unit: '%', better: 'higher' },
    f1At11m: { name: '10.8 m Macro-F1', unit: '%', better: 'higher' },
    f1At23m: { name: '23.0 m Macro-F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.31823');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /DORI-calibrated distances/i.test(t.caption));
    if (!tbl) throw new Error('SynDORBench Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0]?.trim() ?? '').replace(/-\s+/g, '-');
      if (!raw || /^Model$/i.test(raw) || /\(mean\)$/i.test(raw) || isRefRow(raw)) continue;
      const a1 = firstNum(r[1]);
      const f1 = firstNum(r[2]);
      const a2 = firstNum(r[3]);
      const f2 = firstNum(r[4]);
      const a3 = firstNum(r[5]);
      const f3 = firstNum(r[6]);
      if (a1 === undefined || a2 === undefined || a3 === undefined) continue;
      const name = raw.replace(/-hf$/i, '');
      const metrics: Record<string, number> = {
        dist5m: a1,
        dist11m: a2,
        dist23m: a3,
      };
      if (f1 !== undefined && f2 !== undefined && f3 !== undefined) {
        metrics.meanF1 = round((f1 + f2 + f3) / 3, 2);
        metrics.f1At5m = f1;
        metrics.f1At11m = f2;
        metrics.f1At23m = f3;
      }
      rows.push({
        model: guardSnapshot(name),
        score: round((a1 + a2 + a3) / 3, 2),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
