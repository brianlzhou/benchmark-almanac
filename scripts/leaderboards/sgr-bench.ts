import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.22219';

const board: Leaderboard = {
  benchmark: 'sgr-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 2 overall Item-F1 (%) across 100 SGR-Bench state-gated web retrieval tasks spanning constraint-guided and goal-oriented queries, paired with Table 3 overall Row-F1 and pairwise order accuracy (P.O.A.).',
  parts: {
    constraintGuided: { name: 'Constraint-Guided Item-F1', unit: '%', better: 'higher' },
    goalOriented: { name: 'Goal-Oriented Item-F1', unit: '%', better: 'higher' },
  },
  stats: {
    rowF1: { name: 'Overall Row-F1', unit: '%', better: 'higher' },
    poa: { name: 'Pairwise Order Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /^Table\s*2\b/i.test(t.caption.trim()));
    if (!t2) throw new Error('sgr-bench: Table 2 not found');
    const t3 = tables.find((t) => /^Table\s*3\b/i.test(t.caption.trim()));

    const t3ByModel = new Map<string, { rowF1?: number; poa?: number }>();
    if (t3) {
      for (const r of t3.rows.slice(1)) {
        const key = (r[0] ?? '').trim().toLowerCase();
        if (!key) continue;
        t3ByModel.set(key, { rowF1: firstNum(r[2]), poa: firstNum(r[3]) });
      }
    }

    const out: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(3)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Systems$/i.test(raw)) continue;
      const score = firstNum(r[7]);
      if (score === undefined) continue;

      const key = raw.toLowerCase();
      const model = guardSnapshot(raw);
      const metrics: Record<string, number> = {};
      const cg = firstNum(r[2]);
      const go = firstNum(r[5]);
      const agg = t3ByModel.get(key);
      if (cg !== undefined) metrics.constraintGuided = cg;
      if (go !== undefined) metrics.goalOriented = go;
      if (agg?.rowF1 !== undefined) metrics.rowF1 = agg.rowF1;
      if (agg?.poa !== undefined) metrics.poa = agg.poa;

      out.push({
        model,
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
