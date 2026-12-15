import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2612.06015';

export default {
  benchmark: 'cadagentbench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CADAgentBench (arXiv:${ARXIV}) HTML Table 2.`,
  headline: 'CADAgentBench overall end-to-end mechanical engineering workflow success rate (%) across 200 public tasks from Table 2.',
  parts: {
    reconSolved: 'Reconstruction solved',
    designFeasible: 'Design feasible',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Reconstruction/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('cadagentbench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let curHarness = '';
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const hm = raw.match(/Harness:\s*(.+)$/i);
      if (hm) {
        curHarness = hm[1].trim();
        continue;
      }
      if (!raw || isRefRow(raw)) continue;
      const succ = firstNum(r[1]);
      if (succ === undefined) continue;
      const metrics: Record<string, number> = {};
      const solved = firstNum(r[4]); if (solved !== undefined) metrics.reconSolved = round(solved, 1);
      const feas = firstNum(r[5]); if (feas !== undefined) metrics.designFeasible = round(feas, 1);
      rows.push({
        model: guardSnapshot(raw),
        score: round(succ, 1),
        ...(curHarness ? { harness: curHarness } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 6) throw new Error(`cadagentbench: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
