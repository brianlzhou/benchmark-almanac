import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Section 5.3, Table 4, Coarse-Grained Detection → Avg., PDF page 9, column 10 counting from 0. The percentages also appear on page 8, lines 35–36.
const rows: LeaderboardRow[] = [
  {
    model: 'Qwen2.5-VL-7B',
    metrics: {
      erNon: 92.0,
      erConflict: 87.0,
      er: 89.0,
      ekNon: 89.0,
      ekConflict: 51.0,
      ek: 70.0,
      vsNon: 67.0,
      vsConflict: 89.0,
      vs: 78.0,
    },
    score: 79.0,
    setting: 'Full-evidence conflict detection · binary choice',
    link: 'https://arxiv.org/html/2505.19509#S5.T4',
    params: 7,
  },
  {
    model: 'InternVL3-8B',
    metrics: {
      erNon: 95.0,
      erConflict: 44.0,
      er: 69.0,
      ekNon: 98.0,
      ekConflict: 67.0,
      ek: 82.0,
      vsNon: 87.0,
      vsConflict: 72.0,
      vs: 79.0,
    },
    score: 75.0,
    setting: 'Full-evidence conflict detection · binary choice',
    link: 'https://arxiv.org/html/2505.19509#S5.T4',
    params: 8,
  },
  {
    model: 'GPT-4o mini',
    metrics: {
      erNon: 73.0,
      erConflict: 88.0,
      er: 80.0,
      ekNon: 66.0,
      ekConflict: 76.0,
      ek: 71.0,
      vsNon: 63.0,
      vsConflict: 82.0,
      vs: 73.0,
    },
    score: 76.0,
    setting: 'Full-evidence conflict detection · binary choice',
    link: 'https://arxiv.org/html/2505.19509#S5.T4',
  },
];

const board: Leaderboard = {
  benchmark: 'mmkc-bench',
  url: 'https://arxiv.org/abs/2505.19509',
  feed: 'https://arxiv.org/html/2505.19509',
  terms: 'Results from arXiv:2505.19509.',
  static: 'paper',
  headline:
    'Table 4 reports full-evidence conflict detection accuracy across all three conflict families, expressed as a percentage.',
  parts: {
    erNon: { name: 'Entity recognition · Non-conflict', unit: '%', better: 'higher', group: 'Entity recognition' },
    erConflict: {
      name: 'Entity recognition · Conflict',
      unit: '%',
      better: 'higher',
      group: 'Entity recognition',
    },
    er: { name: 'Entity recognition · Average', unit: '%', better: 'higher', group: 'Entity recognition' },
    ekNon: { name: 'Entity knowledge · Non-conflict', unit: '%', better: 'higher', group: 'Entity knowledge' },
    ekConflict: { name: 'Entity knowledge · Conflict', unit: '%', better: 'higher', group: 'Entity knowledge' },
    ek: { name: 'Entity knowledge · Average', unit: '%', better: 'higher', group: 'Entity knowledge' },
    vsNon: { name: 'Visual semantics · Non-conflict', unit: '%', better: 'higher', group: 'Visual semantics' },
    vsConflict: { name: 'Visual semantics · Conflict', unit: '%', better: 'higher', group: 'Visual semantics' },
    vs: { name: 'Visual semantics · Average', unit: '%', better: 'higher', group: 'Visual semantics' },
  },
  async fetch() {
    return paperChartRows(board.feed, 'd270dc7621fe542d191cf3f2559120b5d4ffc34a9157350c30995c80793adcd3', rows);
  },
};
export default board;
