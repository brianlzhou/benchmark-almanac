import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.41460';

export default {
  benchmark: 'vrbench-robotic-manipulation',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VRBench Robotic Manipulation (arXiv:${ARXIV}) HTML Table 2.`,
  headline: 'VRBench offline composite manipulation trajectory score S (0 to 100, higher is better) across 50 RoboCasa tasks from Table 2.',
  parts: {
    taskR: 'Task completion (R)',
    trackingW: 'Tracking (W)',
    collisionC: 'Collision avoidance (C)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Composite/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('vrbench-robotic-manipulation: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const comp = firstNum(r[5]);
      if (comp === undefined) continue;
      const eff = (r[1] ?? '').trim();
      const setting = eff ? `${eff.toLowerCase()} reasoning` : undefined;
      const metrics: Record<string, number> = {};
      const tr = firstNum(r[2]); if (tr !== undefined) metrics.taskR = round(tr, 2);
      const tw = firstNum(r[3]); if (tw !== undefined) metrics.trackingW = round(tw, 2);
      const cc = firstNum(r[4]); if (cc !== undefined) metrics.collisionC = round(cc, 2);
      rows.push({
        model: guardSnapshot(name),
        score: round(comp, 2),
        ...(setting ? { setting } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 7) throw new Error(`vrbench-robotic-manipulation: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
