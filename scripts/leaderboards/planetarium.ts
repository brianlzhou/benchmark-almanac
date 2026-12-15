import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Figure 3, p. 8, Correct, Parseable and Solvable (≥) bars. Figure 4, p. 8, labeled domain bars. Table 1, p. 6. Evaluation, pp. 7–8. Appendix F, Table 3, p. 17.
const rows: LeaderboardRow[] = [
  {
    model: 'Gemma 2 2B IT',
    setting: 'Zero-shot',
    score: 0,
    metrics: { parseable: 0.43, solvable: 0.43 },
    link: 'https://arxiv.org/pdf/2407.03321#page=8',
  },
  {
    model: 'Gemma 2 2B IT (Planetarium QLoRA)',
    setting: 'Planetarium fine-tuning, QLoRA rank 16, 4-bit NF4, one epoch',
    score: 21.26,
    metrics: { parseable: 63.81, solvable: 56.24 },
    link: 'https://arxiv.org/pdf/2407.03321#page=8',
  },
  {
    model: 'Gemma 2 9B IT',
    setting: 'Zero-shot',
    score: 0.52,
    metrics: { parseable: 15.99, solvable: 15.94 },
    link: 'https://arxiv.org/pdf/2407.03321#page=8',
  },
  {
    model: 'Gemma 2 9B IT (Planetarium QLoRA)',
    setting: 'Planetarium fine-tuning, QLoRA rank 16, 4-bit NF4, one epoch',
    score: 32.2,
    metrics: { parseable: 65.53, solvable: 61.61 },
    link: 'https://arxiv.org/pdf/2407.03321#page=8',
  },
  {
    model: 'Gemma 2 27B IT',
    setting: 'Zero-shot',
    score: 16.84,
    metrics: { parseable: 62.46, solvable: 62.42, blocks: 43.6, gripper: 0.08, floor: 6.84 },
    link: 'https://arxiv.org/pdf/2407.03321#page=8',
  },
  {
    model: 'Gemma 2 27B IT (Planetarium QLoRA)',
    setting: 'Planetarium fine-tuning, QLoRA rank 16, 4-bit NF4, one epoch',
    score: 34.18,
    metrics: { parseable: 66.7, solvable: 66.25 },
    link: 'https://arxiv.org/pdf/2407.03321#page=8',
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    setting: 'Zero-shot',
    score: 24.78,
    metrics: { parseable: 96.08, solvable: 94.4, blocks: 65.51, gripper: 0.0, floor: 8.81 },
    link: 'https://arxiv.org/pdf/2407.03321#page=8',
  },
];

const board: Leaderboard = {
  benchmark: 'planetarium',
  url: 'https://arxiv.org/abs/2407.03321',
  feed: 'https://arxiv.org/pdf/2407.03321',
  terms: 'Results from arXiv:2407.03321.',
  static: 'paper',
  headline:
    'Figure 3 reports semantic correctness as a percentage averaged across all three test domains in the 145,918-pair Planetarium release.',
  parts: {
    blocks: {
      name: 'Blocks World',
      unit: '%',
      better: 'higher',
      group: 'Domain',
      note: 'Figure 4 prints the zero-shot rate with the original type requirements.',
    },
    gripper: {
      name: 'Gripper',
      unit: '%',
      better: 'higher',
      group: 'Domain',
      note: 'Figure 4 prints the zero-shot rate with the original type requirements.',
    },
    floor: {
      name: 'Floor Tile',
      unit: '%',
      better: 'higher',
      group: 'Domain',
      note: 'Figure 4 prints the zero-shot rate with the original type requirements.',
    },
  },
  stats: {
    parseable: { name: 'Parseable', unit: '%', better: 'higher' },
    solvable: {
      name: 'Solvable (lower bound)',
      unit: '%',
      better: 'higher',
      note: 'The figure marks this percentage as a lower bound.',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, '9adf53e978c87769bc66c4290946bc21a2e584cec4a820d5563683af474f9261', rows);
  },
};
export default board;
