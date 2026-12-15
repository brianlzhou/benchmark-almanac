import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.30841';

export default {
  benchmark: 'triad-omnimodal',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Triad (arXiv:${ARXIV}) HTML Table 2.`,
  headline: 'Triad standard-prompt full omni-modal (text, vision, audio) question accuracy (Acc_q %) from Table 2.',
  parts: {
    amb1: '1-ambiguity tier',
    amb2: '2-ambiguity tier',
    amb3: '3-ambiguity tier',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Ambiguity tier/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('triad-omnimodal: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name) || /share of items/i.test(name)) continue;
      const full = firstNum(r[4]);
      if (full === undefined) continue;
      const metrics: Record<string, number> = {};
      const a1 = firstNum(r[1]); if (a1 !== undefined) metrics.amb1 = round(a1, 1);
      const a2 = firstNum(r[2]); if (a2 !== undefined) metrics.amb2 = round(a2, 1);
      const a3 = firstNum(r[3]); if (a3 !== undefined) metrics.amb3 = round(a3, 1);
      rows.push({
        model: guardSnapshot(name),
        score: round(full, 1),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 8) throw new Error(`triad-omnimodal: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
