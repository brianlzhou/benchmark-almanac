// Only Table 1 covers the 50 test tasks. Tables 2 and 3 use 14 tasks, and Table 4 uses EdgeBench.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { exactPaperGrid } from '../lib/boards/exact-paper-grid.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';

const feed = 'https://arxiv.org/html/2611.09218v4';
const digest = '8cf9a6a1aad1a5b1475a1e3cd4d2e882a3b4d0653b8821e2e86fc7bcfdc4bc73';
const methods: Record<string, [string, string]> = {
  Frozen: ['Terminus-KIRA', 'Frozen Harness'],
  HE: ['Harness Evolution (PerfRace)', 'Fixed checkpoint h24'],
  HS: ['Harness Scaling (PerfRace)', 'External controller between submissions'],
  BoxBox: ['BOXBOX', 'Agent-triggered full harness revision'],
};

export function readPerfRace(html: string): LeaderboardRow[] {
  const table = exactPaperGrid(html, 'S5.T1');
  if (createHash('sha256').update(JSON.stringify(table)).digest('hex') !== digest) {
    throw new Error('PerfRace Table 1 changed. Check methods, model settings, task split and costs.');
  }
  return table.slice(1).map(([method, speedup, dollars, efficiency]) => {
    const [harness, mode] = methods[method];
    return {
      model: 'GPT-5.6 Luna', harness, setting: mode + ', Terminus-KIRA start, high effort, 4 hours',
      score: Number(speedup), cost: Number(dollars.slice(1)), trials: 3,
      metrics: { speedupPerDollar: Number(efficiency) },
    };
  });
}

const board: Leaderboard = {
  benchmark: 'perfrace', static: 'paper', harnesses: 'system', url: feed + '#S5.T1', feed,
  terms: 'Yuhao Tan and colleagues publish the four results in Table 1 of their BOXBOX paper.',
  headline: 'The authors take the geometric mean of three runs per task, then the harmonic mean across 50 test tasks. Cost covers model calls for one four-hour test run on one task. Harness Evolution excludes training and validation costs.',
  stats: {
    speedupPerDollar: {
      name: 'Speedup per dollar', unit: 'score', better: 'higher',
      note: 'The authors average the ratio of speedup to mean model cost for each task.',
    },
  },
  async fetch() { return readPerfRace(await paperHtml(feed)); },
};
export default board;
