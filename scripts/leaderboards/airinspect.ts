import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Zhao et al., arXiv:2612.22279v1, Table 2, p. 5.
const rows: LeaderboardRow[] = [
  {
    model: 'VLM-E2E',
    score: 1.88,
    setting: 'Zero-shot',
    link: 'https://arxiv.org/pdf/2612.22279#page=5',
    metrics: {
      navigation: 10.38,
      alignment: 18.07,
      collision: 54.38,
      v0: 4.14,
      v1: 0.0,
      c0: 2.11,
      c1: 1.53,
      r0: 2.86,
      r1: 0.58,
      duration: 237.72,
    },
  },
  {
    model: 'YOLO-Nav',
    score: 3.75,
    setting: 'Zero-shot',
    link: 'https://arxiv.org/pdf/2612.22279#page=5',
    metrics: {
      navigation: 16.5,
      alignment: 22.73,
      collision: 42.13,
      v0: 4.97,
      v1: 2.74,
      c0: 6.34,
      c1: 0.0,
      r0: 1.76,
      r1: 6.36,
      duration: 197.21,
    },
  },
  {
    model: 'HierarchicalNav',
    score: 5.75,
    setting: 'Zero-shot',
    link: 'https://arxiv.org/pdf/2612.22279#page=5',
    metrics: {
      navigation: 18.75,
      alignment: 30.67,
      collision: 34.13,
      v0: 10.77,
      v1: 1.6,
      c0: 9.09,
      c1: 0.92,
      r0: 7.49,
      r1: 3.47,
      duration: 162.64,
    },
  },
  {
    model: 'Active-NBV',
    score: 9.63,
    setting: 'Zero-shot',
    link: 'https://arxiv.org/pdf/2612.22279#page=5',
    metrics: {
      navigation: 21.75,
      alignment: 44.25,
      collision: 28.38,
      v0: 14.09,
      v1: 5.94,
      c0: 14.59,
      c1: 2.45,
      r0: 7.27,
      r1: 12.72,
      duration: 183.72,
    },
  },
  {
    model: 'ActUAV',
    score: 20.88,
    setting: 'Zero-shot',
    link: 'https://arxiv.org/pdf/2612.22279#page=5',
    metrics: {
      navigation: 26.75,
      alignment: 78.04,
      collision: 2.5,
      v0: 35.64,
      v1: 8.68,
      c0: 32.98,
      c1: 3.36,
      r0: 19.16,
      r1: 23.12,
      duration: 166.93,
    },
  },
];

const board: Leaderboard = {
  benchmark: 'airinspect',
  url: 'https://arxiv.org/abs/2612.22279',
  feed: 'https://arxiv.org/pdf/2612.22279',
  terms: 'Zhao et al., arXiv:2612.22279v1, Table 2, p. 5.',
  headline:
    'Task success requires successful navigation and valid evidence on the same episode. The paper reports each agent as a system.',
  static: 'paper',
  parts: {
    v0: {
      name: 'Starting visibility, standard',
      unit: '%',
      better: 'higher',
      group: 'Difficulty',
    },
    v1: {
      name: 'Starting visibility, challenging',
      unit: '%',
      better: 'higher',
      group: 'Difficulty',
    },
    c0: {
      name: 'Evidence clarity, standard',
      unit: '%',
      better: 'higher',
      group: 'Difficulty',
    },
    c1: {
      name: 'Evidence clarity, challenging',
      unit: '%',
      better: 'higher',
      group: 'Difficulty',
    },
    r0: {
      name: 'Reasoning, standard',
      unit: '%',
      better: 'higher',
      group: 'Difficulty',
    },
    r1: {
      name: 'Reasoning, challenging',
      unit: '%',
      better: 'higher',
      group: 'Difficulty',
    },
  },
  stats: {
    navigation: {
      name: 'Navigation success',
      unit: '%',
      better: 'higher',
    },
    alignment: {
      name: 'Evidence acquired after successful navigation',
      unit: '%',
      better: 'higher',
    },
    collision: {
      name: 'Collision rate',
      unit: '%',
      better: 'lower',
    },
    duration: {
      name: 'Mean execution time',
      better: 'lower',
      note: 'Table 2 reports mean time over completed episodes without giving a unit.',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, '0ef028220d4627adf1a948dc746c542c117d54ec69279d277ef0af0dfa1c2ae6', rows);
  },
};
export default board;
