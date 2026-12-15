import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.19639';

// Appendix D.1 explicitly identifies Qwen2.5-VL-7B-Instruct and Qwen3-VL-8B-Instruct
// as the base policy models. Banana is left verbatim (specific Gemini image snapshot unstated).
const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'GPT-4o',
  Banana: 'Banana',
  'GPT-Image-1': 'GPT-Image-1',
  'Gemini-3-Pro': 'Gemini 3 Pro',
  'GPT-5.2': 'GPT-5.2',
  Bagel: 'BAGEL',
  'Qwen2.5-VL-7B': 'Qwen2.5-VL-7B',
  'Qwen3-VL-8B': 'Qwen3-VL-8B-Instruct',
};

export default {
  benchmark: 'r3-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from R3-Bench (arXiv:${ARXIV}) HTML Tables 1 and 10, licensed under CC BY 4.0.`,
  headline:
    'Average Rectification Score (S_rect, higher is better) across eight visual reasoning categories from Table 1, with per-category S_rect scores in parts and average Reflective Verdict Score (S_ref) in stats.',
  parts: {
    color: { name: 'Color', group: 'Category', unit: 'score', better: 'higher' },
    complex: { name: 'Complex', group: 'Category', unit: 'score', better: 'higher' },
    nonSpatial: { name: 'Non-Spatial', group: 'Category', unit: 'score', better: 'higher' },
    numeracy: { name: 'Numeracy', group: 'Category', unit: 'score', better: 'higher' },
    object: { name: 'Object', group: 'Category', unit: 'score', better: 'higher' },
    shape: { name: 'Shape', group: 'Category', unit: 'score', better: 'higher' },
    spatial: { name: 'Spatial', group: 'Category', unit: 'score', better: 'higher' },
    texture: { name: 'Texture', group: 'Category', unit: 'score', better: 'higher' },
  },
  stats: {
    pairedSrect: { name: 'Rectification score in the paired comparison', unit: 'score', note: 'Table 10(a) gives this comparison score to three decimals. The paired interval describes R3-Refiner-BG minus this model.' },
    avgSref: { name: 'Average Reflective Verdict Score (S_ref)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTablesRaw(html);
    const paired = tables.find(t => /^Table 10\s*:/.test(t.caption) && t.rows[1]?.[2] === 'CI Low');
    if (!paired) throw new Error('r3-bench: Table 10(a) missing');
    const differences = new Map(paired.rows.slice(2).map(r => [r[0], r]));
    const t = tables.find(
      (x) => /Table 1\b/i.test(x.caption) && /R.*-Bench/i.test(x.caption),
    );
    if (!t) throw new Error('r3-bench: Table 1 not found');

    const catKeys = [
      'color',
      'complex',
      'nonSpatial',
      'numeracy',
      'object',
      'shape',
      'spatial',
      'texture',
    ] as const;

    const rows: LeaderboardRow[] = [];
    let prevBase = '';

    for (const r of t.rows.slice(2)) {
      const rawCell = (r[0] ?? '').trim();
      if (!rawCell) continue;

      const avgSref = firstNum(r[17]);
      const avgSrect = firstNum(r[18]);
      if (avgSrect === undefined) continue;

      const isNativeEditor = /†/.test(rawCell);
      const cleaned = rawCell.replace(/[†‡*]/g, '').replace(/\s+/g, ' ').trim();

      let model: string;
      if (/^\+\s*R.*Refiner/i.test(cleaned)) {
        model = `${prevBase} + R3-Refiner`;
      } else {
        const mapped = MODEL_MAP[cleaned] ?? cleaned;
        model = guardSnapshot(mapped);
        prevBase = model;
      }

      const metrics: Record<string, number> = {};
      const pair = differences.get(cleaned);
      if (pair) {
        const cells = pair.slice(1, 4).map(v => v.replace(/\s+/g, ''));
        if (!cells.every(v => /^[+-]?\d+(?:\.\d+)?$/.test(v))) throw new Error('r3-bench: invalid paired comparison');
        const [point, low, high] = cells.map(Number);
        if (low > high || round(point, 2) !== avgSrect) throw new Error('r3-bench: inconsistent paired comparison');
        metrics.pairedSrect = point;
        metrics.refinerBgMinusModelLow = low;
        metrics.refinerBgMinusModelHigh = high;
      }
      for (let i = 0; i < catKeys.length; i++) {
        const v = firstNum(r[2 + i * 2]);
        if (v !== undefined) metrics[catKeys[i]] = round(v, 4);
      }
      if (avgSref !== undefined) metrics.avgSref = round(avgSref, 4);

      rows.push({
        model,
        ...(isNativeEditor ? { setting: 'native editor' } : {}),
        score: round(avgSrect, 4),
        metrics,
      });
    }

    if (rows.length < 18) throw new Error(`r3-bench: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
