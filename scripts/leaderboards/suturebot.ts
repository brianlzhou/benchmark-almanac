import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.20965';

// Table 6 specifies GR00T N1; π 0 maps to Physical Intelligence pi0; OpenVLA maps to OpenVLA.
const MODEL_MAP: Record<string, string> = {
  'π 0': 'pi0',
  'GR00T': 'GR00T N1',
};

function fracToPct(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const m = raw.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  if (!m) return undefined;
  const num = Number(m[1]);
  const den = Number(m[2]);
  if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 0) return undefined;
  return round((num / den) * 100, 1);
}

export default {
  benchmark: 'suturebot',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SutureBot (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  headline: 'End-to-end autonomous surgical suturing success rate (%) over 10 trials on SutureBot from Table 2, with per-stage success rates (Pickup, Throw, Pull Through, Knot Tie) in parts and insertion error, exit error, and completion time in stats.',
  parts: {
    pickup: { name: 'Needle Pickup', group: 'Suturing Stage' },
    throwStage: { name: 'Needle Throw', group: 'Suturing Stage' },
    pullThrough: { name: 'Pull Through', group: 'Suturing Stage' },
    knotTie: { name: 'Knot Tie', group: 'Suturing Stage' },
  },
  stats: {
    insertionError: { name: 'Insertion Error (mm)', unit: 'score', better: 'lower' },
    exitError: { name: 'Exit Error (mm)', unit: 'score', better: 'lower' },
    timeSec: { name: 'Completion Time', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2:/i.test(x.caption) && /evaluated models on the suturing procedure/i.test(x.caption));
    if (!t) throw new Error('suturebot: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      const e2e = fracToPct(r[8]);
      if (e2e === undefined) continue;
      const metrics: Record<string, number> = {};
      const pCols: [string, number][] = [
        ['pickup', 1], ['throwStage', 2], ['pullThrough', 3], ['knotTie', 4],
      ];
      for (const [k, idx] of pCols) {
        const v = fracToPct(r[idx]);
        if (v !== undefined) metrics[k] = v;
      }
      const ins = firstNum(r[5]);
      const ex = firstNum(r[6]);
      const tm = firstNum(r[7]);
      if (ins !== undefined) metrics.insertionError = round(ins, 1);
      if (ex !== undefined) metrics.exitError = round(ex, 1);
      if (tm !== undefined) metrics.timeSec = round(tm, 0);

      rows.push({
        model: MODEL_MAP[raw] ?? raw,
        trials: 10,
        score: e2e,
        metrics,
      });
    }
    if (rows.length !== 4) throw new Error(`suturebot: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
