import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.13169';

// Paper cites ref [28] Ministral 3 (arXiv:2601.08584) for both Ministral-8B and Ministral-14B,
// and ref [47] XiaomiMiMo/mimo-v25 for Mimo-v2.5. Qwen3-VL-8B/32B do not specify Instruct vs Thinking.
const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'GPT-4o',
  'Mimo-v2.5': 'MiMo-V2.5',
  'Ministral-8B': 'Ministral 3 8B',
  'Ministral-14B': 'Ministral 3 14B',
};

export default {
  benchmark: 'panospace-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PanoSpace-Bench / PanoWorld (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  headline:
    'Overall multiple-choice accuracy (%) on PanoSpace-Bench from Table 2, with seven spatial reasoning task accuracies in parts and BFOV mean IoU plus category averages in stats.',
  parts: {
    absDir: { name: 'Absolute Direction', group: 'Localization' },
    relDir: { name: 'Relative Direction', group: 'Spherical Relation' },
    rot: { name: 'Rotation', group: 'Spherical Relation' },
    reori: { name: 'Reorientation', group: 'Spherical Relation' },
    dist: { name: 'Distance', group: '3D Spatial' },
    rel3d: { name: 'Relative 3D', group: '3D Spatial' },
    seam: { name: 'Seam Continuity', group: 'ERP' },
  },
  stats: {
    bfovMiou: { name: 'BFOV Mean IoU', unit: '%', better: 'higher' },
    sphericalAvg: { name: 'Spherical Relation Average', unit: '%', better: 'higher' },
    spatial3dAvg: { name: '3D Spatial Average', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /PanoSpace-Bench/i.test(x.caption),
    );
    if (!t) throw new Error('panospace-bench: Table 2 not found');

    const colMap = [
      [2, 'absDir'],
      [3, 'bfovMiou'],
      [4, 'relDir'],
      [5, 'rot'],
      [6, 'reori'],
      [7, 'sphericalAvg'],
      [8, 'dist'],
      [9, 'rel3d'],
      [10, 'spatial3dAvg'],
      [11, 'seam'],
    ] as const;

    const rows: LeaderboardRow[] = [];
    let prevModel = '';

    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const overall = firstNum(r[1]);
      if (!raw || overall === undefined) continue;

      let model: string;
      let setting: string | undefined;
      if (/^\+\s*visual prompt/i.test(raw)) {
        model = prevModel;
        setting = 'visual prompt';
      } else {
        model = guardSnapshot(MODEL_MAP[raw] ?? raw);
        prevModel = model;
      }

      const metrics: Record<string, number> = {};
      for (const [idx, key] of colMap) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[key] = round(v, 2);
      }

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round(overall, 2),
        metrics,
      });
    }

    if (rows.length < 13) throw new Error(`panospace-bench: expected >=13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
