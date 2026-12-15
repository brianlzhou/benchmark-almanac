// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Claude Haiku 4.5', score: 2, trials: 10, metrics: { anyTrial: 10 }, setting: 'No thinking' },
  { model: 'Claude Haiku 4.5', score: 16, trials: 10, metrics: { anyTrial: 42 }, setting: 'Thinking (56,000 budget)' },
  { model: 'Claude Haiku 4.5', score: 3, trials: 10, metrics: { anyTrial: 15 }, harness: 'Claude Code' },
  { model: 'Claude Sonnet 4.6', score: 28, trials: 10, metrics: { anyTrial: 57 }, setting: 'No thinking' },
  { model: 'Claude Sonnet 4.6', score: 27, trials: 10, metrics: { anyTrial: 52 }, setting: 'Adaptive max' },
  { model: 'Claude Sonnet 4.6', score: 38, trials: 10, metrics: { anyTrial: 62 }, harness: 'Claude Code' },
  { model: 'Claude Opus 4.6', score: 19, trials: 10, metrics: { anyTrial: 32 }, setting: 'No thinking' },
  { model: 'Claude Opus 4.6', score: 32, trials: 10, metrics: { anyTrial: 50 }, setting: 'Adaptive max' },
  { model: 'Claude Opus 4.6', score: 52, trials: 10, metrics: { anyTrial: 72 }, harness: 'Claude Code' },
  { model: 'Claude Opus 4.7', score: 37, trials: 10, metrics: { anyTrial: 56 }, setting: 'No thinking' },
  { model: 'Claude Opus 4.7', score: 36, trials: 10, metrics: { anyTrial: 56 }, setting: 'Adaptive max' },
  { model: 'Claude Opus 4.7', score: 50, trials: 10, metrics: { anyTrial: 75 }, harness: 'Claude Code' },
  { model: 'Gemini 3.1 Pro (snapshot unspecified)', score: 28, trials: 10, metrics: { anyTrial: 55 }, setting: 'Low effort' },
  {
    model: 'Gemini 3.1 Pro (snapshot unspecified)',
    score: 54,
    trials: 10,
    metrics: { anyTrial: 82 },
    setting: 'High effort',
  },
  { model: 'GPT-5.5', score: 14, trials: 10, metrics: { anyTrial: 28 }, setting: 'No reasoning' },
  { model: 'GPT-5.5', score: 50, trials: 10, metrics: { anyTrial: 72 }, setting: 'Extra high effort' },
];
const board: Leaderboard = {
  headline:
    'The paper reports mean detection rate at a 1% false positive threshold over ten trials. The second measure counts transcripts detected at least once in those trials. The figure uses the ControlArena-adapted prompt.',
  stats: { anyTrial: { name: 'Detected at least once', unit: '%', better: 'higher' } },
  harnesses: 'system',
  benchmark: 'sleight-bench',
  terms: 'Results from Figure 2 and Table 2 of arXiv:2605.16626. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2605.16626',
  feed: 'https://arxiv.org/pdf/2605.16626',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '1ba418227095eeea98881f61a606c9974f4f3a8758d6a6292c6a9cd8bbd76751', rows);
  },
};
export default board;
