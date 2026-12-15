import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Tables 2 and 3 on page 6. Three dataset rows and nine model columns.
const rows: PaperComponents[] = [
  { model: 'o3', metrics: { math: 49.1, cs: 44.1, mse: 70.7 }, setting: 'Original paper evaluation' },
  { model: 'o4-mini', metrics: { math: 43.4, cs: 42.3, mse: 70.8 }, setting: 'Original paper evaluation' },
  {
    model: 'Gemini 2.5 Pro (snapshot unspecified)',
    metrics: { math: 32.5, cs: 25.2, mse: 60.9 },
    setting: 'Original paper evaluation',
  },
  {
    model: 'DeepSeek-R1 (edition unspecified)',
    metrics: { math: 30.5, cs: 31.5, mse: 62.2 },
    setting: 'Original paper evaluation',
  },
  { model: 'Grok 3', metrics: { math: 29.5, cs: 25.2, mse: 54.8 }, setting: 'Original paper evaluation' },
  {
    model: 'Claude 3.7 Sonnet',
    metrics: { math: 34.1, cs: 31.5, mse: 61.1 },
    setting: 'Original paper evaluation',
  },
  {
    model: 'Claude 3.5 Sonnet (snapshot unspecified)',
    metrics: { math: 18.3, cs: 16.2, mse: 37.6 },
    setting: 'Original paper evaluation',
  },
  {
    model: 'Llama 3.1 405B (edition unspecified)',
    metrics: { math: 16.4, cs: 15.3, mse: 32.1 },
    setting: 'Original paper evaluation',
  },
  {
    model: 'GPT-4o mini (snapshot unspecified)',
    metrics: { math: 12.5, cs: 7.2, mse: 40.8 },
    setting: 'Original paper evaluation',
  },
];

const board: Leaderboard = {
  benchmark: 'realmath',
  url: 'https://arxiv.org/abs/2505.12575',
  feed: 'https://arxiv.org/pdf/2505.12575',
  terms: 'Results from arXiv:2505.12575.',
  static: 'paper',
  headline:
    'Mean answer accuracy across Math.arXiv, CS.arXiv and Math.StackExchange in the paper’s original evaluation. Each dataset counts equally.',
  parts: {
    math: { name: 'Math.arXiv', unit: '%', better: 'higher' },
    cs: { name: 'CS.arXiv', unit: '%', better: 'higher' },
    mse: { name: 'Math.StackExchange', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '337547f84fbaeb94d54381af19ab9160ecc6d297ea2782a75d4be0f16b2c0352',
      completePaperScores(rows, { kind: 'mean', keys: ['math', 'cs', 'mse'] }),
    );
  },
};
export default board;
