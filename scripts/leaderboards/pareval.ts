// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'CodeLlama-7B',
    score: 15.3,
    setting: 'Parallel generation, 20 samples per prompt, temperature 0.2, top-p 0.95, 1,024 new tokens',
    open: true,
    metrics: { serial: 48.4, speedupAtOne: 6.98, efficiencyAtOne: 0.07, maximumSpeedup: 5.77, maximumEfficiency: 0.4 },
    params: 7,
  },
  {
    model: 'CodeLlama-13B',
    score: 17.4,
    setting: 'Parallel generation, 20 samples per prompt, temperature 0.2, top-p 0.95, 1,024 new tokens',
    open: true,
    metrics: { serial: 52.8, speedupAtOne: 10.28, efficiencyAtOne: 0.09, maximumSpeedup: 11.05, maximumEfficiency: 0.42 },
    params: 13,
  },
  {
    model: 'StarCoderBase',
    score: 18.6,
    setting: 'Parallel generation, 20 samples per prompt, temperature 0.2, top-p 0.95, 1,024 new tokens',
    open: true,
    metrics: { serial: 51.7, speedupAtOne: 8.73, efficiencyAtOne: 0.09, maximumSpeedup: 7.64, maximumEfficiency: 0.37 },
    params: 15.5,
  },
  {
    model: 'CodeLlama-34B',
    score: 10.2,
    setting: 'Parallel generation, 20 samples per prompt, temperature 0.2, top-p 0.95, 1,024 new tokens',
    open: true,
    metrics: { serial: 54.0, speedupAtOne: 6.91, efficiencyAtOne: 0.06, maximumSpeedup: 7.53, maximumEfficiency: 0.33 },
    params: 34,
  },
  {
    model: 'Phind-CodeLlama-V2',
    score: 32.1,
    setting: 'Parallel generation, 20 samples per prompt, temperature 0.2, top-p 0.95, 1,024 new tokens',
    open: true,
    metrics: {
      serial: 65.6,
      speedupAtOne: 12.9,
      efficiencyAtOne: 0.09,
      maximumSpeedup: 13.06,
      maximumEfficiency: 0.45,
      pass20: 46,
    },
    params: 34,
  },
  {
    model: 'gpt-3.5-turbo-1106',
    score: 39.6,
    setting: 'Parallel generation, 20 samples per prompt, temperature 0.2, top-p 0.95, 1,024 new tokens',
    open: false,
    metrics: { serial: 76.0, speedupAtOne: 16.52, efficiencyAtOne: 0.11, maximumSpeedup: 16.79, maximumEfficiency: 0.45 },
  },
  {
    model: 'gpt-4-1106-preview',
    score: 37.8,
    setting: 'Parallel generation, 20 samples per prompt, temperature 0.2, top-p 0.95, 1,024 new tokens',
    open: false,
    metrics: { serial: 76.1, speedupAtOne: 20.28, efficiencyAtOne: 0.13, maximumSpeedup: 20.11, maximumEfficiency: 0.48 },
  },
];
const board: Leaderboard = {
  headline:
    'Figure 1 of the PDF reports pass@1 across all six parallel execution models. Serial generation is a comparison. Figures 6 and 8 report speedup and efficiency without Search problems. Section 6 identifies model versions.',
  stats: {
    serial: { name: 'Serial pass@1', unit: '%', better: 'higher' },
    pass20: {
      name: 'Parallel pass@20',
      unit: '%',
      better: 'higher',
      note: 'The text gives Phind-V2 to whole percent precision, with 200 samples per prompt at temperature 0.8.',
    },
    speedupAtOne: {
      name: 'Speedup at the largest resource count',
      unit: 'speedup',
      better: 'higher',
      note: 'The authors omit Search problems from parallel performance measurements.',
    },
    efficiencyAtOne: {
      name: 'Efficiency at the largest resource count',
      unit: 'score',
      better: 'higher',
      note: 'The authors omit Search problems from parallel performance measurements.',
    },
    maximumSpeedup: {
      name: 'Expected maximum speedup',
      unit: 'speedup',
      better: 'higher',
      note: 'The authors omit Search problems from parallel performance measurements.',
    },
    maximumEfficiency: {
      name: 'Expected maximum efficiency',
      unit: 'score',
      better: 'higher',
      note: 'The authors omit Search problems from parallel performance measurements.',
    },
  },
  benchmark: 'pareval',
  terms:
    'Results from Figures 1 (p. 8), 6 (p. 10) and 8 (p. 11), Section 9.1 of arXiv:2401.12554. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2401.12554',
  feed: 'https://arxiv.org/pdf/2401.12554',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '78b61898d90c9141a560767e83d770d470939ec44a0fc92790ffd0fd6ea1ca8c', rows);
  },
};
export default board;
