// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'gpt-4o-2024-11-20',
    harness: 'VIRSCI',
    score: 23787,
    metrics: {
      rank: 7211,
      motivation: 24.873,
      plan: 24.654,
      fa: 0.133,
      fps: 0.00829,
      motivationI2T: 4.974,
      planI2T: 4.983,
      motivationI2I: 2.937,
      planI2I: 2.123,
      motivationIMCQ: 0.509,
      planIMCQ: 0.461,
    },
  },
  {
    model: 'gpt-4o-2024-11-20',
    harness: 'AI-Researcher',
    score: 29345,
    metrics: {
      rank: 4475,
      motivation: 24.917,
      plan: 24.692,
      fa: 0.168,
      fps: 0.009728,
      motivationI2T: 4.994,
      planI2T: 4.995,
      motivationI2I: 2.807,
      planI2I: 2.024,
      motivationIMCQ: 0.566,
      planIMCQ: 0.446,
    },
  },
  {
    model: 'gpt-4o-2024-11-20',
    harness: 'AI-Scientist',
    score: 19195,
    metrics: {
      rank: 9537,
      motivation: 25.03,
      plan: 26.08,
      fa: 0.121,
      fps: 0.017003,
      motivationI2T: 5.0,
      planI2T: 5.0,
      motivationI2I: 3.591,
      planI2I: 2.734,
      motivationIMCQ: 0.611,
      planIMCQ: 0.378,
    },
  },
];
const board: Leaderboard = {
  headline:
    'The Ideas Competition totals compare research idea systems using GPT-4o from November 20, 2024. Table 1 evaluates motivation and experiment plans against the target paper. Table 2 gives competition totals, novelty and feasibility.',
  harnesses: 'system',
  parts: {
    motivationI2T: { name: 'Motivation I2T', unit: 'score', better: 'higher' },
    planI2T: { name: 'Plan I2T', unit: 'score', better: 'higher' },
    motivationI2I: { name: 'Motivation I2I', unit: 'score', better: 'higher' },
    planI2I: { name: 'Plan I2I', unit: 'score', better: 'higher' },
    motivationIMCQ: { name: 'Motivation IMCQ', unit: 'score', better: 'higher' },
    planIMCQ: { name: 'Plan IMCQ', unit: 'score', better: 'higher' },
  },
  stats: {
    rank: { name: 'Total rank', unit: 'count', better: 'lower' },
    motivation: { name: 'Motivation novelty', unit: 'score', better: 'higher' },
    plan: { name: 'Experiment plan novelty', unit: 'score', better: 'higher' },
    fa: { name: 'Feasibility', unit: 'score', better: 'higher' },
    fps: { name: 'Feasibility per step', unit: 'score', better: 'higher' },
  },
  benchmark: 'ai-idea-bench-2025',
  terms:
    'Results from Tables 1 and 2 on pages 7 and 8 of arXiv:2504.14191. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2504.14191',
  feed: 'https://arxiv.org/pdf/2504.14191',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '0f1a0c13f4ebac8be264b02d441517cf80e8c6ca73bcd2ce08c6b2ff42a9d778', rows);
  },
};
export default board;
