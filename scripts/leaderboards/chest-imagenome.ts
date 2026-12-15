import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2108.00316';
const pct = (v: number) => Math.round(v * 1000) / 10;

const PARTS: [string, string, number][] = [
  ['l1', 'Lung Opacity (L1)', 1],
  ['l2', 'Pleural Effusion (L2)', 2],
  ['l3', 'Atelectasis (L3)', 3],
  ['l4', 'Enlarged Cardiac Silhouette (L4)', 4],
  ['l5', 'Pulmonary Edema / Hazy Opacity (L5)', 5],
  ['l6', 'Pneumothorax (L6)', 6],
  ['l7', 'Consolidation (L7)', 7],
  ['l8', 'Fluid Overload / Heart Failure (L8)', 8],
  ['l9', 'Pneumonia (L9)', 9],
];

export default {
  benchmark: 'chest-imagenome',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 5 of arXiv:2108.00316 (Wu et al., NeurIPS 2021 Datasets and Benchmarks).',
  headline: 'Average anatomically localized chest X-ray attribute detection AUC (%) across nine clinical findings from Table 5 of arXiv:2108.00316.',
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => g.length >= 4 && /^Method$/i.test(g[0]?.[0] ?? '') && /^L1$/i.test(g[0]?.[1] ?? '') && /^AVG$/i.test(g[0]?.[10] ?? ''),
    );
    if (!t) throw new Error('chest-imagenome: Table 5 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = (r[0] ?? '').replace(/\s+/g, ' ').trim();
      const avg = num(r[10]);
      if (!model || avg === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [k, , col] of PARTS) {
        const v = num(r[col]);
        if (v !== undefined) metrics[k] = pct(v);
      }
      rows.push({ model, score: pct(avg), metrics });
    }
    if (rows.length !== 3) throw new Error(`chest-imagenome: expected 3 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
