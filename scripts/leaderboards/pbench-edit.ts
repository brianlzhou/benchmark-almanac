import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.04290';

export default {
  benchmark: 'pbench-edit',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PBench-Edit (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  headline: 'Overall physical consistency and plausibility score (1 to 5 scale, GPT-4.1 judge) on PBench-Edit from Table 2, with Action Fidelity, Identity Preservation, and Visual Coherence in parts.',
  parts: {
    actionFidelity: { name: 'Action Fidelity', group: 'Dimension' },
    identityPreservation: { name: 'Identity Preservation', group: 'Dimension' },
    visualCoherence: { name: 'Visual Coherence', group: 'Dimension' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2:/i.test(x.caption) && /PBench-Edit/i.test(x.caption));
    if (!t) throw new Error('pbench-edit: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      const overall = firstNum(r[4]);
      if (overall === undefined) continue;
      let modelRaw = raw;
      let setting: string | undefined;
      const nrM = raw.match(/^(.+?)\s*\(\s*N\s*r\s*=\s*(\d+)\s*\)$/i);
      if (nrM) {
        modelRaw = nrM[1].trim();
        setting = `Nr=${nrM[2]}`;
      }
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [['actionFidelity', 1], ['identityPreservation', 2], ['visualCoherence', 3]];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }
      rows.push({
        model: guardSnapshot(modelRaw),
        ...(setting ? { setting } : {}),
        score: round(overall, 2),
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`pbench-edit: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
