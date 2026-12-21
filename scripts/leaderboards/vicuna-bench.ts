import type { Leaderboard, LeaderboardRow } from './types.ts';
import { createHash } from 'node:crypto';
import { fetchText } from '../lib/util.ts';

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
  feed: 'https://www.lmsys.org/blog/2023-03-30-vicuna/',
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
    // Next.js deployment IDs change outside the report. Pin the complete article,
    // including both tables and the explanation of the 80 comparisons.
    const articles = (await fetchText(board.feed)).match(/<article\b[^>]*>[\s\S]*?<\/article>/gi);
    if (articles?.length !== 1 ||
        createHash('sha256').update(articles[0]).digest('hex') !== 'e6d9b5302375d9e86a476de159c4fec7e34f85f4f5d1c3c0abb8a519eeb21cb1') {
      throw Error('Review the Vicuna evaluation protocol and results');
    }
    return structuredClone(rows);
  },
};
export default board;
