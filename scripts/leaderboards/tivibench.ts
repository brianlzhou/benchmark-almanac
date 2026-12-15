import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.13704';

// Exact I2V model variants explicitly listed in Section 4.1 ("Evaluated Models").
const MODEL_MAP: Record<string, string> = {
  'CVX1.5': 'CogVideoX1.5-I2V',
  'HYV': 'HunyuanVideo-I2V',
  'Wan2.1': 'Wan2.1-I2V-14B',
  'Wan2.2': 'Wan2.2-I2V-A14B',
  'Kling 2.1': 'Kling 2.1',
  'Veo 3.1': 'Veo 3.1-fast',
  'Sora 2': 'Sora 2',
};

export default {
  benchmark: 'tivibench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TiViBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 1 and 2.`,
  headline: 'TiViBench overall pass@1 score (0 to 100 scale) from Table 1, with per-dimension overall scores in parts and open-source pass@5 from Table 2 in stats.',
  parts: {
    structuralSearch: { name: 'Structural & Search', group: 'Dimension' },
    spatialVisual: { name: 'Spatial & Visual Pattern', group: 'Dimension' },
    symbolicLogical: { name: 'Symbolic & Logical', group: 'Dimension' },
    planningExecution: { name: 'Planning & Execution', group: 'Dimension' },
  },
  stats: {
    passAt5: { name: 'Pass@5 Overall', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find((x) => /Table 1\b/i.test(x.caption) && /Pass\s*@\s*1/i.test(x.caption));
    if (!t1) throw new Error('tivibench: Table 1 not found');

    const pass5Map = new Map<string, number>();
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /Pass\s*@\s*5/i.test(x.caption));
    if (t2) {
      for (const r of t2.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        const ov = firstNum(r[17]);
        if (raw && ov !== undefined) pass5Map.set(raw, round(ov, 2));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Open-Source|Commercial/i.test(raw)) continue;
      const overall = firstNum(r[17]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      const dimCols: [string, number][] = [
        ['structuralSearch', 4],
        ['spatialVisual', 8],
        ['symbolicLogical', 12],
        ['planningExecution', 16],
      ];
      for (const [k, idx] of dimCols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }
      const p5 = pass5Map.get(raw);
      if (p5 !== undefined) metrics.passAt5 = p5;

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(overall, 2),
        metrics,
      });
    }
    if (rows.length < 7) throw new Error(`tivibench: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
