// METR, Measuring Automated Kernel Engineering. All results below are labels
// printed in the figures. Costs and sample counts are not inferred from coordinates.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { createHash } from 'node:crypto';

const base = 'https://metr.org/assets/images/kernelbench/';
const figures = [
  ['model_progression', '26a8301215e30a3630ff862310aeb0e4e06d125e3e6c7559dc5b2789ae1a15f4'],
  ['gmean_speedup_all_levels', '732123346b0eb4021c51ad112596f81cdd8a8895cbf64a20d81fd30720b75721'],
  ['success_rate', '09823b52f404f7cad679c6bb649fe6c75ccc11798b2f7a2f60d80fbd219d7131'],
  ['speedup_factors_linear', '8dcd40aa00e9e4959542930b02c54711e74d049a207cf93fad41aa85f6315548'],
];
const feed = base + figures[0][0] + '.png';
const pool = ['GPT-4o', 'Claude 3.5 Sonnet', 'o1', 'o3-mini'];
const bands = ['1.0–1.1', '1.1–1.5', '1.5–2.0', '2.0–2.5', '2.5–3.0', '3.0–3.5', '3.5–4.0',
  '4.0–4.5', '4.5–5.0', '5.0–5.5', '5.5–6.0', '6.0–6.5', '6.5+'];
const distribution = [8.6, 31.1, 20.7, 13.1, 7.7, 4.5, 3.2, 2.7, 0.9, 0.5, 1.4, 0.5, 5.4];
const board: Leaderboard = {
  benchmark: 'kernelbench-filtered-metr', url: 'https://metr.org/blog/2025-02-14-measuring-automated-kernel-engineering/',
  feed, static: 'paper', harnesses: 'system',
  terms: 'METR publishes the model progression, level breakdown, success rates and best speedup distribution in its public report.',
  headline: 'Geometric mean of best speedups over the filtered tasks on one H100. Blends take the best solution per task.',
  // The figure dates these snapshots to 2024-05-13 and 2024-10-22.
  aliases: { 'GPT-4o': 'gpt-4o-may-2024', 'Claude 3.5 Sonnet': 'claude-3-5-sonnet-october-2024' },
  parts: { level1: 'Level 1', level2: 'Level 2', level3: 'Level 3', level5: 'Level 5' },
  stats: {
    success: { name: 'Problems with speedup above 2%', unit: '%', better: 'higher' },
    ...Object.fromEntries(bands.map((band, i) => ['bin' + i, { name: 'Problems at ' + band + '× speedup', unit: '%' }])),
  },
  async fetch() {
    for (const [file, hash] of figures) {
      const image = new Uint8Array(await fetchBytes(base + file + '.png'));
      if (createHash('sha256').update(image).digest('hex') !== hash) throw new Error('Review changed METR figure ' + file);
    }
    const metrics = (success: number, level1: number, level2: number, level3: number, level5: number) =>
      ({success, level1, level2, level3, level5});
    const harness = 'KernelAgent';
    const rows: LeaderboardRow[] = [
      { model: pool[0], harness, score: 1.38, metrics: metrics(80.2, 1.26, 1.66, 1.27, 1.13) },
      { model: pool[1], harness, score: 1.60, metrics: metrics(81.5, 1.51, 1.78, 1.58, 1.28) },
      { model: pool[2], harness, score: 1.60, metrics: metrics(87.8, 1.56, 1.70, 1.57, 1.36) },
      { model: pool[3], harness, setting: 'high', score: 1.81, metrics: metrics(89.2, 1.62, 1.96, 1.85, 2.23) },
      { model: pool[1], models: pool.slice(0, 2), harness, setting: 'Best per task across two models', score: 1.65 },
      { model: pool[2], models: pool.slice(0, 3), harness, setting: 'Best per task across three models', score: 1.81, metrics: { success: 92.3 } },
      { model: pool[3], models: pool, harness, setting: 'Best per task across four models, o3-mini high', score: 2.01,
        metrics: { ...metrics(93.7, 1.76, 2.17, 2.18, 2.46), ...Object.fromEntries(distribution.map((value, i) => ['bin' + i, value])) } },
    ];
    return rows;
  },
};
export default board;
