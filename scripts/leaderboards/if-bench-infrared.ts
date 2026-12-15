import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.09663';

const PARTS_SPEC: [number, string, string, string][] = [
  [2, 'su', 'Scene Understanding', 'Coarse-Grained Perception'],
  [3, 'it', 'Image Theme', 'Coarse-Grained Perception'],
  [4, 'vc', 'Viewpoint of Capture', 'Coarse-Grained Perception'],
  [5, 'tl', 'Target Localization', 'Fine-Grained Perception'],
  [6, 'sru', 'Spatial Relationship Understanding', 'Fine-Grained Perception'],
  [7, 'oc', 'Object Counting', 'Fine-Grained Perception'],
  [8, 'tfu', 'Thermal Feature Understanding', 'Fine-Grained Perception'],
  [9, 'ar', 'Action Recognition', 'Fine-Grained Perception'],
  [10, 'tfr', 'Thermal Feature Reasoning', 'Image Reasoning'],
  [11, 'cr', 'Commonsense Reasoning', 'Image Reasoning'],
];

export default {
  benchmark: 'if-bench-infrared',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from IF-Bench (Infrared) (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  headline: 'IF-Bench overall cyclic-evaluation accuracy (%) across 10 infrared image understanding dimensions from Table 2.',
  parts: Object.fromEntries(PARTS_SPEC.map(([, key, name, group]) => [key, { name, group }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /IF-Bench/i.test(x.caption));
    if (!t) throw new Error('if-bench-infrared: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const avg = firstNum(r[1]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [col, key] of PARTS_SPEC) {
        const v = firstNum(r[col]);
        if (v !== undefined) metrics[key] = round(v, 1);
      }
      let model = raw;
      let setting: string | undefined;
      if (/^Keye-VL-1\.5-8B-Auto-Thinking$/i.test(raw)) {
        model = 'Keye-VL-1.5-8B';
        setting = 'auto-thinking';
      }
      rows.push({
        model: guardSnapshot(model),
        ...(setting ? { setting } : {}),
        score: round(avg, 1),
        metrics,
      });
    }
    if (rows.length < 40) throw new Error(`if-bench-infrared: expected >=40 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
