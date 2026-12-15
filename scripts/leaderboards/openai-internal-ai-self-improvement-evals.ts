import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// OpenAI, GPT-6.3 Astra system card, Table 5, PDF p. 31, initial-stage rows.
const rows: PaperComponents[] = [
  { model: 'GPT-5.6 Sol', metrics: { debug: 68.32, kernel: 61.08 }, setting: 'Initial stage' },
  { model: 'GPT-6 Astra', metrics: { debug: 78.05, kernel: 66.72 }, setting: 'Initial stage' },
  { model: 'GPT-6.1 Terra', metrics: { debug: 76.39, kernel: 45.34 }, setting: 'Initial stage' },
  { model: 'GPT-6.2 Sol', metrics: { debug: 74.66, kernel: 74.71 }, setting: 'Initial stage' },
  { model: 'GPT-6.2 Astra', metrics: { debug: 81.85, kernel: 76.92 }, setting: 'Initial stage' },
  { model: 'GPT-6.3 Astra', metrics: { debug: 82.58, kernel: 90.04 }, setting: 'Initial stage' },
];

const board: Leaderboard = {
  host: 'OpenAI',
  benchmark: 'openai-internal-ai-self-improvement-evals',
  url: 'https://deploymentsafety.openai.com/gpt-6-3-astra/gpt-6-3-astra.pdf',
  feed: 'https://deploymentsafety.openai.com/gpt-6-3-astra/gpt-6-3-astra.pdf',
  terms: 'The result source is OpenAI, GPT-6.3 Astra system card, Table 5, page 31, initial-stage rows.',
  static: 'paper',
  headline:
    'We average the two initial-stage mean rubric scores for Internal Research Debugging and KernelGen 1P. Each evaluation has equal weight.',
  aliases: {
    'GPT-5.6 Sol': 'gpt-5-6-sol',
    'GPT-6 Astra': 'gpt-6-astra',
    'GPT-6.1 Terra': 'gpt-6-1-terra',
    'GPT-6.2 Astra': 'gpt-6-2-astra',
    'GPT-6.2 Sol': 'gpt-6-2-sol',
  },
  parts: {
    debug: { name: 'Internal Research Debugging', unit: '%', better: 'higher' },
    kernel: { name: 'KernelGen 1P', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '42562edbe2cb3a90550ac051fdf20c9e5c63d50d01b350b315efe836b2a42136',
      completePaperScores(rows, { kind: 'mean', keys: ['debug', 'kernel'] }),
    );
  },
};
export default board;
