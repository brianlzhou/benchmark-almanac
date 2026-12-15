import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Section 4, Figure 7(a) and 7(b), PDF p. 10, layout lines 15–33. Short-Horizon and Long-Horizon Tasks on the synthetic sandbox shops.
const rows: PaperComponents[] = [
  {
    model: 'GPT-5-mini',
    metrics: { short: 76.1, long: 47.9 },
    harness: 'BrowserGym',
    setting: 'Accessibility tree, 30 steps, GPT-5 judge',
  },
  {
    model: 'Gemini 3 Flash',
    metrics: { short: 77.2, long: 59.0 },
    harness: 'BrowserGym',
    setting: 'Accessibility tree, 30 steps, GPT-5 judge',
  },
  {
    model: 'GPT-5',
    metrics: { short: 86.1, long: 62.5 },
    harness: 'BrowserGym',
    setting: 'Accessibility tree, 30 steps, GPT-5 judge',
  },
  {
    model: 'GPT-5-mini',
    metrics: { short: 72.7, long: 54.0 },
    harness: 'Internal Harness',
    trials: 3,
    setting: 'Accessibility tree and screenshot, 40 steps, 850 s, medium reasoning where supported, GPT-5 judge',
  },
  {
    model: 'Gemini 3 Flash',
    metrics: { short: 70.9, long: 52.5 },
    harness: 'Internal Harness',
    trials: 3,
    setting: 'Accessibility tree and screenshot, 40 steps, 850 s, medium reasoning where supported, GPT-5 judge',
  },
  {
    model: 'GPT-5',
    metrics: { short: 76.7, long: 57.5 },
    harness: 'Internal Harness',
    trials: 3,
    setting: 'Accessibility tree and screenshot, 40 steps, 850 s, medium reasoning where supported, GPT-5 judge',
  },
];

const board: Leaderboard = {
  benchmark: 'shopgym',
  url: 'https://arxiv.org/abs/2605.16116',
  feed: 'https://arxiv.org/pdf/2605.16116',
  terms: 'Results from arXiv:2605.16116.',
  static: 'paper',
  headline:
    'For each ShopGym system, we average the published short-horizon and long-horizon completion percentages on the three synthetic sandbox shops, giving both bundles equal weight.',
  harnesses: 'system',
  aliases: { 'GPT-5-mini': 'gpt-5-mini', 'Gemini 3 Flash': 'gemini-3-flash', 'GPT-5': 'gpt-5' },
  parts: {
    short: { name: 'Short-horizon tasks', unit: '%', better: 'higher', group: 'ShopGuru bundle' },
    long: { name: 'Long-horizon tasks', unit: '%', better: 'higher', group: 'ShopGuru bundle' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '2eb44764bb70a6afaa9fcb3dbf8118a29e6de95b8f88140c325a28a8345f7749',
      completePaperScores(rows, { kind: 'mean', keys: ['short', 'long'] }),
    );
  },
};
export default board;
