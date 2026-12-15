import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';

// LMSYS, 30 March 2023, Overview and How To Evaluate a Chatbot? Table 2, Baseline Score column and preceding paragraph.
const rows: LeaderboardRow[] = [
  {
    model: 'LLaMA-13B',
    setting: 'GPT-4 judge · against Vicuna-13B',
    score: 513.0,
    metrics: { vicuna: 694.0 },
    params: 13,
    open: true,
  },
  {
    model: 'Alpaca-13B',
    setting: 'GPT-4 judge · against Vicuna-13B',
    score: 583.0,
    metrics: { vicuna: 704.0 },
    params: 13,
    open: true,
  },
  {
    model: 'Bard — edition unspecified',
    setting: 'GPT-4 judge · against Vicuna-13B',
    score: 664.0,
    metrics: { vicuna: 655.5 },
  },
  {
    model: 'ChatGPT — edition unspecified',
    setting: 'GPT-4 judge · against Vicuna-13B',
    score: 693.0,
    metrics: { vicuna: 638.0, vicunaTieOrWin: 45 },
  },
];

const board: Leaderboard = {
  benchmark: 'vicuna-bench',
  url: 'https://lmsys.org/blog/2023-03-30-vicuna/',
  feed: 'https://lmsys.org/blog/2023-03-30-vicuna/',
  terms: 'LMSYS publishes the preliminary evaluation in Table 2 of its Vicuna launch report.',
  static: 'paper',
  headline:
    'In this preliminary evaluation, GPT-4 scored 80 answers per baseline against Vicuna-13B. We show each published total out of 800 points.',
  stats: {
    vicuna: {
      name: 'Vicuna-13B total against this baseline',
      unit: 'score',
      note: 'GPT-4 scores both answers together, so the comparator’s total varies with its opponent.',
    },
    vicunaTieOrWin: {
      name: 'Vicuna-13B tied or won',
      unit: '%',
      note: 'The original post gives a percentage only for ChatGPT.',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, '925325e999882377bc5384650323de00f6648d92237a3d5878a62c09a3bc4acd', rows);
  },
};
export default board;
