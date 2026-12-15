import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.35723';

export default {
  benchmark: 'gestaltbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from GestaltBench (arXiv:${ARXIV}) HTML Table 4.`,
  headline: 'GestaltBench mean binary target-recognition accuracy (%) across all 12 perceptual organization tasks from Table 4.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 4\b/i.test(x.caption) && /Reification/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('gestaltbench: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name) || /API-Based|Open-Weight|Open-Source/i.test(name)) continue;
      const vals: number[] = [];
      for (let c = 1; c <= 12; c++) {
        const v = firstNum(r[c]);
        if (v !== undefined) vals.push(v);
      }
      if (vals.length !== 12) continue;
      const mean12 = vals.reduce((a, b) => a + b, 0) / 12;
      rows.push({ model: guardSnapshot(name), score: round(mean12, 2) });
    }
    if (rows.length < 8) throw new Error(`gestaltbench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
