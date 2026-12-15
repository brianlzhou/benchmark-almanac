import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 6, best prompt on HumanGold-190. Figure 4 and Section 4 on primary reasonableness.
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-5.2',
    setting: 'Structured',
    metrics: { hungarian: 0.3276, drop: 0.0573, spearman: 0.896, pearson: 0.92 },
    score: 0.3849,
  },
  {
    model: 'GPT-5.1',
    setting: 'Structured',
    metrics: { hungarian: 0.2985, drop: 0.0822, spearman: 0.663, pearson: 0.724 },
    score: 0.3807,
  },
  {
    model: 'Gemini 3 Flash',
    setting: 'Structured',
    metrics: { hungarian: 0.2787, drop: 0.0804, spearman: 0.761, pearson: 0.79 },
    score: 0.3591,
  },
  {
    model: 'Qwen3-VL 30B',
    setting: 'Structured',
    metrics: { hungarian: 0.221, drop: 0.1191, spearman: 0.862, pearson: 0.873 },
    score: 0.3402,
  },
  {
    model: 'Qwen3-VL 8B',
    setting: 'Deliberate',
    metrics: { hungarian: 0.2819, drop: 0.057, spearman: 0.901, pearson: 0.904 },
    score: 0.3389,
  },
  {
    model: 'Grok 4',
    setting: 'Structured',
    metrics: { hungarian: 0.2679, drop: 0.0691, spearman: 0.914, pearson: 0.929 },
    score: 0.337,
  },
  {
    model: 'Gemini 2.5 Flash (snapshot unspecified)',
    setting: 'Deliberate',
    metrics: { hungarian: 0.2898, drop: 0.0461, spearman: 0.938, pearson: 0.953 },
    score: 0.3359,
  },
  {
    model: 'Grok 4 Fast',
    setting: 'Structured',
    metrics: { hungarian: 0.2693, drop: 0.0658, spearman: 0.836, pearson: 0.84 },
    score: 0.3351,
  },
  {
    model: 'Gemma 4 31B',
    setting: 'Deliberate',
    metrics: { hungarian: 0.2784, drop: 0.0551, spearman: 0.873, pearson: 0.886 },
    score: 0.3335,
  },
  {
    model: 'Kimi K2.5',
    setting: 'Deliberate',
    metrics: { hungarian: 0.2783, drop: 0.0488, spearman: 0.906, pearson: 0.918 },
    score: 0.3272,
  },
  {
    model: 'GLM 4.5V',
    setting: 'Deliberate',
    metrics: { hungarian: 0.2726, drop: 0.0507, spearman: 0.923, pearson: 0.93 },
    score: 0.3233,
  },
  {
    model: 'Gemma 4 26B',
    setting: 'Deliberate',
    metrics: { hungarian: 0.254, drop: 0.0629, spearman: 0.842, pearson: 0.87 },
    score: 0.3169,
  },
];

const board: Leaderboard = {
  benchmark: 'nora-normative',
  url: 'https://arxiv.org/abs/2606.04806',
  feed: 'https://arxiv.org/pdf/2606.04806',
  terms: 'Results from arXiv:2606.04806.',
  static: 'paper',
  headline:
    'Soft grounded reasonableness on HumanGold-190, using each model’s best reported prompt. The stricter Hungarian score and the agreement statistics appear separately.',
  stats: {
    hungarian: { name: 'Hungarian reasonableness', unit: 'score', better: 'higher' },
    drop: { name: 'Soft minus Hungarian', unit: 'score' },
    spearman: { name: 'Matching agreement · Spearman', unit: 'score' },
    pearson: { name: 'Matching agreement · Pearson', unit: 'score' },
  },
  async fetch() {
    return paperChartRows(board.feed, 'cbbc2d88ea5993ee6aa5da4e4689a38377f9ee9277cfbdda66deb5d667b9f0bc', rows);
  },
};
export default board;
