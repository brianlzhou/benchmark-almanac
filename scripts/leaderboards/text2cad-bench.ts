import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, isRefRow, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.18430';

const MODEL_MAP: Record<string, string> = {
  'claude-4.5-sonnet': 'Claude Sonnet 4.5',
  'qwen3-max': 'Qwen3-Max',
  'glm 4.7': 'GLM-4.7',
  'gemini3-flash': 'Gemini 3 Flash',
};

const board: Leaderboard = {
  benchmark: 'text2cad-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 1 parametric CAD generation IoU (scaled to 0-100%) across Geometric and Sequence prompts on L1 through L3 complexity tiers, paired with mean invalidity rate, Chamfer Distance, and Table 2 L4 overall judge scores.',
  headline: 'Unweighted mean of the six Table 1 L1-L3 Geometric and Sequence prompt IoU scores (scaled to percentages).',
  parts: {
    geoL1: { name: 'Geometric L1 IoU', group: 'Geometric', unit: '%', better: 'higher' },
    geoL2: { name: 'Geometric L2 IoU', group: 'Geometric', unit: '%', better: 'higher' },
    geoL3: { name: 'Geometric L3 IoU', group: 'Geometric', unit: '%', better: 'higher' },
    seqL1: { name: 'Sequence L1 IoU', group: 'Sequence', unit: '%', better: 'higher' },
    seqL2: { name: 'Sequence L2 IoU', group: 'Sequence', unit: '%', better: 'higher' },
    seqL3: { name: 'Sequence L3 IoU', group: 'Sequence', unit: '%', better: 'higher' },
  },
  stats: {
    meanIr: { name: 'Mean Invalidity Rate', unit: '%', better: 'lower' },
    meanCd: { name: 'Mean Chamfer Distance (x1e3)', unit: 'score', better: 'lower' },
    l4Overall: { name: 'L4 Overall Score (0-10)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /^Table\s*1\b/i.test(t.caption.trim()));
    if (!t1) throw new Error('text2cad-bench: Table 1 not found');
    const t2 = tables.find((t) => /^Table\s*2\b/i.test(t.caption.trim()));

    const l4ByModel = new Map<string, number>();
    if (t2) {
      for (const r of t2.rows.slice(1)) {
        const key = (r[0] ?? '').trim().toLowerCase();
        const ov = firstNum(r[7]);
        if (key && ov !== undefined) l4ByModel.set(key, ov);
      }
    }

    const out: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(3)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(?:General-purpose|Domain-specific)/i.test(raw)) continue;
      const iouCols = [3, 6, 9, 12, 15, 18];
      const ious = iouCols.map((ci) => firstNum(r[ci]));
      if (ious.some((v) => v === undefined)) continue;

      const iouPcts = (ious as number[]).map((v) => round(v * 100, 2));
      const score = round(iouPcts.reduce((a, b) => a + b, 0) / iouPcts.length, 2);

      const cds = [1, 4, 7, 10, 13, 16].map((ci) => firstNum(r[ci])).filter((v): v is number => v !== undefined);
      const irs = [2, 5, 8, 11, 14, 17].map((ci) => firstNum(r[ci])).filter((v): v is number => v !== undefined);

      const key = raw.toLowerCase();
      const model = MODEL_MAP[key] ?? raw;
      const metrics: Record<string, number> = {
        geoL1: iouPcts[0],
        geoL2: iouPcts[1],
        geoL3: iouPcts[2],
        seqL1: iouPcts[3],
        seqL2: iouPcts[4],
        seqL3: iouPcts[5],
      };
      if (irs.length) metrics.meanIr = round(irs.reduce((a, b) => a + b, 0) / irs.length, 2);
      if (cds.length) metrics.meanCd = round(cds.reduce((a, b) => a + b, 0) / cds.length, 2);
      const l4 = l4ByModel.get(key);
      if (l4 !== undefined) metrics.l4Overall = l4;

      out.push({ model, score, metrics });
    }
    return out;
  },
};

export default board;
