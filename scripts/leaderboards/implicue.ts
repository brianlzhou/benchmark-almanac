import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2612.04019';

export default {
  benchmark: 'implicue',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ImpliCue (arXiv:${ARXIV}) HTML Table 7.`,
  headline: 'ImpliCue target-aware strict value accuracy (%) across STRONG+WEAK cues under the none observer condition from Table 7.',
  stats: {
    taStrong: { name: 'Target-aware STRONG accuracy', unit: '%', better: 'higher' },
    tfRecall: { name: 'Target-free S+W recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 7\b/i.test(x.caption) && /TA accuracy/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('implicue: Table 7 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      let name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      if (/^(Opus|Sonnet|Haiku)\s+[\d.]+$/i.test(name)) name = `Claude ${name}`;
      const sw = firstNum(r[2]);
      if (sw === undefined) continue;
      const metrics: Record<string, number> = {};
      const st = firstNum(r[1]); if (st !== undefined) metrics.taStrong = round(st, 1);
      const rec = firstNum(r[5]); if (rec !== undefined) metrics.tfRecall = round(rec, 1);
      rows.push({
        model: guardSnapshot(name),
        score: round(sw, 1),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 6) throw new Error(`implicue: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
