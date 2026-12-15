import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// PDF §3.2 p. 4 lines 54–66. §4.1 RQ1, Table 2 p. 5 left column lines 1–15 and 29–74, footnotes 3–4. Conclusion p. 9.
const rows: LeaderboardRow[] = [
  {
    model: 'gpt-4-0613',
    setting: 'Extract five sentences per article, then summarize · 8K context · human ratings',
    score: 36.58,
    metrics: { faithfulness: 95.63 },
  },
  {
    model: 'vicuna-7b-v1.3',
    setting: 'Extract five sentences per article, then summarize · 2K context · human ratings',
    score: 13.36,
    metrics: { faithfulness: 78.42 },
    params: 7,
  },
  {
    model: 'gpt-3.5-turbo-16k-0613',
    setting: 'Direct summarization · 16K context · human ratings',
    score: 35.66,
    metrics: { faithfulness: 98.44 },
  },
  {
    model: 'longchat-7b-16k',
    setting: 'Direct summarization · 16K context · human ratings',
    score: 30.04,
    metrics: { faithfulness: 92.49 },
    params: 7,
  },
];

const board: Leaderboard = {
  benchmark: 'diversesumm',
  url: 'https://arxiv.org/abs/2309.09369',
  feed: 'https://arxiv.org/pdf/2309.09369',
  terms: 'Results from arXiv:2309.09369.',
  static: 'paper',
  headline:
    'The paper reports the percentage of reference question–answer pairs that human evaluators found covered by each system’s summaries.',
  stats: { faithfulness: { name: 'Faithfulness · supported summary sentences', unit: '%', better: 'higher' } },
  async fetch() {
    return paperChartRows(board.feed, 'da3e1b69500a45c0719a3fefcdd45d807459cc09085f828025640fb0fa1e3488', rows);
  },
};
export default board;
