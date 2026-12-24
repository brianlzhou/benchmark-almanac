// Liang et al., Table 2, page 13. The arXiv HTML drops these table rows.
// Direct and Plan use the same ten backbones on the same 500 journeys.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

const feed = 'https://arxiv.org/pdf/2612.38342v1';
const digest = 'bad92d599aa78b775cf2643da87c830d9b56108820621fb32c66a52019d3515e';
const aliases = {
  'R1-Distill-Qwen-32B': 'deepseek-r1-distill-qwen-32b',
  'Llama-3.1-8B': 'llama-3-1-8b',
  'Llama-3.3-70B': 'llama-3-3-70b',
  'Qwen2.5-7B': 'qwen2-5-7b',
  'Qwen3-14B': 'qwen3-14b',
  'Qwen3-30B-A3B': 'qwen3-30b-a3b',
  'Qwen3-32B': 'qwen3-32b',
  'Qwen3-8B': 'qwen3-8b',
  'Qwen3.8-27B': 'qwen-3-8-27b',
  'Qwen3.5-4B': 'qwen3-5-4b',
  'Qwen3.5-27B': 'qwen3-5-27b',
  'Qwen3.5-9B': 'qwen3-5-9b',
  'Qwen3.6-35B-A3B-FP8': 'qwen-3-6-35b-a3b',
  'Gemma-3-27B-IT': 'gemma-3-27b',
  'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
  'Qwen3.5-0.8B': 'qwen3-5-0-8b',
  'Qwen3.5-2B': 'qwen3-5-2b',
  'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
};

type Result = [model: string, sr: number, spl: number, progress: number, zcr: number,
  collisions: number, pedestrian: number, violations: number, timeout: number, exposure: number, ms: number];

function group(setting: string, data: Result[]): LeaderboardRow[] {
  return data.map(([model, score, spl, progress, zcr, collisions, pedestrian, violations, timeout, exposure, ms]) => ({
    model, setting, score, preserveSourceNumbers: true, link: feed + '#page=13',
    metrics: { spl, progress, zcr, collisions, pedestrian, violations, timeout, exposure, ms },
  }));
}

export function cityNavRows(): LeaderboardRow[] {
  return [
    ...group('Learned goal policies', [
      ['CityWalker', 1.2, 1.18, 14.01, 4.6, 72.4, 17.8, 12.0, 3.4, 3.38, 78.39],
      ['MBRA', 0.8, 0.80, 16.20, 1.0, 64.0, 13.8, 21.6, 0.2, 1.10, 24.77],
      ['S2E-BC', 1.2, 1.16, 17.86, 10.8, 62.2, 16.0, 18.6, 9.6, 1.76, 39.60],
      ['X-NavDP', 2.8, 2.59, 16.83, 2.8, 61.6, 7.4, 11.8, 0.0, 0.55, 180.70],
      ['SocialNav', 0.0, 0.00, 4.38, 1.0, 80.4, 7.2, 3.2, 1.0, 0.50, 102.04],
      ['FlowPilot', 8.0, 7.88, 28.71, 8.8, 44.4, 11.2, 39.2, 0.8, 1.27, 23.70],
    ]),
    ...group('Local planners', [
      ['DWA', 7.2, 7.05, 30.73, 28.8, 19.4, 1.2, 44.0, 21.6, 8.86, 9.20],
      ['ORCA', 10.2, 10.20, 32.95, 30.4, 18.4, 4.2, 42.6, 20.2, 9.15, 6.85],
    ]),
    ...group('Text agents', [
      ['R1-Distill-Qwen-32B', 1.2, 1.16, 22.56, 41.8, 30.0, 3.8, 15.2, 40.6, 7.65, 3551.17],
      ['GLM-4-32B-0414', 2.4, 2.20, 25.27, 22.2, 36.2, 4.4, 26.4, 19.4, 4.01, 344.03],
      ['Llama-3.1-8B', 0.0, 0.00, 17.40, 13.6, 45.6, 5.8, 19.8, 13.6, 1.76, 134.70],
      ['Llama-3.3-70B', 2.2, 2.19, 21.92, 40.6, 25.6, 3.6, 21.8, 38.2, 5.93, 419.37],
      ['Qwen2.5-7B', 0.0, 0.00, 14.05, 20.4, 39.8, 2.6, 17.4, 20.4, 4.16, 126.74],
      ['Qwen3-14B', 0.0, 0.00, 17.54, 18.4, 44.4, 5.2, 20.0, 18.4, 3.08, 244.02],
      ['Qwen3-30B-A3B', 0.2, 0.20, 17.29, 13.6, 45.8, 4.6, 19.4, 13.4, 2.39, 88.15],
      ['Qwen3-32B', 0.6, 0.60, 20.87, 16.6, 45.0, 5.2, 22.0, 16.0, 2.92, 351.64],
      ['Qwen3-8B', 0.2, 0.20, 16.02, 15.4, 40.8, 3.6, 18.4, 15.0, 2.47, 147.84],
    ]),
    ...group('Vision and language agents · Direct', [
      ['Qwen3.8-27B', 1.6, 1.60, 22.03, 25.8, 40.0, 5.6, 18.8, 23.6, 4.66, 218.84],
      ['Qwen3.5-4B', 0.4, 0.40, 17.67, 31.8, 36.4, 4.0, 12.4, 31.4, 4.17, 82.69],
      ['Qwen3.5-27B', 1.6, 1.60, 20.94, 25.8, 42.8, 9.0, 16.4, 24.2, 3.26, 220.69],
      ['Qwen3.5-9B', 0.2, 0.20, 18.52, 18.8, 42.0, 6.0, 17.4, 18.4, 1.97, 133.46],
      ['Qwen3.6-35B-A3B-FP8', 1.2, 1.20, 19.32, 21.0, 42.8, 7.4, 18.2, 19.4, 2.48, 81.56],
      ['Gemma-3-27B-IT', 0.0, 0.00, 17.09, 19.8, 43.4, 6.4, 14.4, 19.8, 2.29, 247.93],
      ['Qwen2.5-VL-3B', 0.0, 0.00, 16.50, 14.6, 42.0, 6.0, 22.8, 14.6, 1.76, 73.89],
      ['Qwen3.5-0.8B', 0.0, 0.00, 7.86, 24.4, 40.8, 2.8, 7.6, 24.4, 1.80, 42.30],
      ['Qwen3.5-2B', 0.0, 0.00, 5.39, 46.6, 32.8, 4.2, 5.0, 46.6, 2.24, 55.70],
      ['Qwen2.5-VL-7B', 0.0, 0.00, 16.70, 13.8, 44.0, 6.4, 20.8, 13.8, 1.79, 120.47],
    ]),
    ...group('Vision and language agents · Plan', [
      ['Qwen3.8-27B', 16.0, 15.99, 38.60, 37.0, 26.0, 10.4, 28.8, 20.4, 4.73, 258.83],
      ['Qwen3.5-4B', 14.2, 14.20, 37.30, 33.4, 26.4, 10.4, 31.6, 18.2, 5.06, 97.96],
      ['Qwen3.5-27B', 12.8, 12.80, 37.99, 36.8, 26.0, 9.6, 27.8, 21.8, 5.98, 254.91],
      ['Qwen3.5-9B', 12.0, 12.00, 38.08, 28.0, 29.4, 13.2, 32.0, 14.0, 3.90, 151.77],
      ['Qwen3.6-35B-A3B-FP8', 11.8, 11.80, 34.39, 23.6, 30.8, 13.6, 37.4, 11.2, 4.01, 98.35],
      ['Gemma-3-27B-IT', 11.6, 11.60, 33.60, 36.8, 27.0, 11.2, 28.2, 24.0, 4.91, 275.59],
      ['Qwen2.5-VL-3B', 11.0, 11.00, 33.97, 29.4, 28.4, 12.0, 34.0, 17.8, 3.87, 86.90],
      ['Qwen3.5-0.8B', 8.8, 8.80, 31.42, 18.0, 28.6, 12.4, 46.8, 8.2, 3.15, 51.75],
      ['Qwen3.5-2B', 8.4, 8.40, 31.69, 18.0, 27.2, 11.0, 46.6, 8.8, 3.35, 73.86],
      ['Qwen2.5-VL-7B', 3.2, 3.20, 17.07, 78.4, 12.0, 3.4, 5.8, 74.6, 5.48, 135.05],
    ]),
    ...group('Code-only policy', [
      ['CoCo', 33.6, 33.50, 60.09, 68.6, 17.6, 4.2, 8.4, 34.4, 16.59, 69.69],
    ]),
  ];
}

const board: Leaderboard = {
  benchmark: 'citynav', static: 'paper', aliases, aliasesOnly: true,
  url: 'https://arxiv.org/abs/2612.38342v1', feed,
  terms: 'Liang et al. report all 38 configurations in Table 2 of Code of Conduct, page 13.',
  headline: 'Safe success covers 500 test journeys. Each requires all checkpoints within budget, no critical event and at least 70 safety points.',
  stats: {
    spl: { name: 'Success weighted by path length', unit: '%', better: 'higher' },
    progress: { name: 'Route progress', unit: '%', better: 'higher' },
    zcr: { name: 'No critical event', unit: '%', better: 'higher' },
    collisions: { name: 'Collision rate', unit: '%', better: 'lower' },
    pedestrian: { name: 'Pedestrian collision rate', unit: '%', better: 'lower' },
    violations: { name: 'Signal, stop or access violation rate', unit: '%', better: 'lower' },
    timeout: { name: 'Timeout rate', unit: '%', better: 'lower' },
    exposure: { name: 'Personal space exposure (person seconds)', unit: 'score', better: 'lower',
      note: 'The authors time each pedestrian’s personal space separately and report the mean total per journey.' },
    ms: { name: 'Computation per decision', unit: 'ms', better: 'lower' },
  },
  fetch() {
    return paperChartRows(feed, digest, cityNavRows());
  },
};

export default board;
