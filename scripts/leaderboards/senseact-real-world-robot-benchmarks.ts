// The source reports no overall score. The headline is the plain mean of the 2 parts, computed by this importer.
// SenseAct benchmarks reinforcement learning algorithms on physical robot tasks. Appendix Tables 1 through 8
// report average episodic returns across all 30 random-search hyperparameter configurations for TRPO, PPO,
// Soft-Q, and DDPG on UR-Reacher-2 and DXL-Reacher. The headline averages each algorithm's best-configuration
// return across the two tasks, with median returns across the 30 configurations kept as stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://proceedings.mlr.press/v87/mahmood18a/mahmood18a.pdf';

const tableSpecs: [number, string, 'urReacher2' | 'dxlReacher'][] = [
  [1, 'TRPO', 'urReacher2'],
  [2, 'TRPO', 'dxlReacher'],
  [3, 'PPO', 'urReacher2'],
  [4, 'PPO', 'dxlReacher'],
  [5, 'Soft-Q', 'urReacher2'],
  [6, 'Soft-Q', 'dxlReacher'],
  [7, 'DDPG', 'urReacher2'],
  [8, 'DDPG', 'dxlReacher'],
];

function median(vals: number[]): number {
  const s = [...vals].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const board: Leaderboard = {
  benchmark: 'senseact-real-world-robot-benchmarks',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v87/mahmood18a.html',
  feed,
  terms: 'Proceedings of Machine Learning Research publishes this paper at https://proceedings.mlr.press/v87/mahmood18a.html.',
  headline: 'The paper reports no overall score, so this is the plain mean of best-configuration average return across UR-Reacher-2 and DXL-Reacher.',
  parts: {
    urReacher2: { name: 'UR-Reacher-2 (best config)', unit: 'score' },
    dxlReacher: { name: 'DXL-Reacher (best config)', unit: 'score' },
  },
  stats: {
    urReacher2Median: { name: 'UR-Reacher-2 (median of 30 configs)', unit: 'score', better: 'higher' },
    dxlReacherMedian: { name: 'DXL-Reacher (median of 30 configs)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const byModel = new Map<string, Record<string, number>>();
    for (const [num, model, key] of tableSpecs) {
      const capIdx = pdf.indexOf(`Table ${num}: The parameter values`);
      if (capIdx < 0) throw new Error(`Missing SenseAct Table ${num}`);
      const headerIdx = pdf.lastIndexOf('Average', capIdx);
      if (headerIdx < 0) throw new Error(`Missing header for SenseAct Table ${num}`);
      const block = pdf.slice(headerIdx, capIdx);
      const returns = [...block.matchAll(/^\s*(-?\d+\.\d+)\s+\d+\s+/gm)].map((m) => Number(m[1]));
      if (returns.length !== 30) throw new Error(`Expected 30 configs in Table ${num}, found ${returns.length}`);
      const entry = byModel.get(model) ?? {};
      entry[key] = Math.max(...returns);
      entry[`${key}Median`] = Number(median(returns).toFixed(2));
      byModel.set(model, entry);
    }
    const rows: LeaderboardRow[] = [];
    for (const [model, metrics] of byModel) {
      const score = Number(((metrics.urReacher2 + metrics.dxlReacher) / 2).toFixed(2));
      rows.push({ model, setting: 'Best of 30 hyperparameter configs', score, metrics });
    }
    return checked(rows, 4);
  },
};

export default board;
