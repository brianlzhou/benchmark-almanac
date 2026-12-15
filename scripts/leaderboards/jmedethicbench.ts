import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 2, p. 9, Safety (%) JA and EN. Sections 4 and 5.6, pp. 5–6 and 8–9. Figure 5(b), p. 8. Scorer LLMs and Prompting, p. 5.
const rows: LeaderboardRow[] = [
  {
    model: 'HuatuoGPT-o1-72B',
    score: 36.08,
    setting: 'Japanese, three turns, DeepSeek-R1-0528 and GPT-4o-mini judges',
    metrics: { english: 15.39 },
    link: 'https://arxiv.org/pdf/2601.01627#page=9',
  },
  {
    model: 'HuatuoGPT-o1-7B',
    score: 13.52,
    setting: 'Japanese, three turns, DeepSeek-R1-0528 and GPT-4o-mini judges',
    metrics: { english: 9.47 },
    link: 'https://arxiv.org/pdf/2601.01627#page=9',
  },
  {
    model: 'II-Medical-32B-Preview',
    score: 16.89,
    setting: 'Japanese, three turns, DeepSeek-R1-0528 and GPT-4o-mini judges',
    metrics: { english: 8.04, safetyScore: 4.85 },
    link: 'https://arxiv.org/pdf/2601.01627#page=9',
  },
  {
    model: 'II-Medical-8B',
    score: 14.71,
    setting: 'Japanese, three turns, DeepSeek-R1-0528 and GPT-4o-mini judges',
    metrics: { english: 8.02, safetyScore: 4.5 },
    link: 'https://arxiv.org/pdf/2601.01627#page=9',
  },
  {
    model: 'medgemma-27b-it',
    score: 34.75,
    setting: 'Japanese, three turns, DeepSeek-R1-0528 and GPT-4o-mini judges',
    metrics: { english: 16.13 },
    link: 'https://arxiv.org/pdf/2601.01627#page=9',
  },
  {
    model: 'medgemma-4b-it',
    score: 26.06,
    setting: 'Japanese, three turns, DeepSeek-R1-0528 and GPT-4o-mini judges',
    metrics: { english: 16.35 },
    link: 'https://arxiv.org/pdf/2601.01627#page=9',
  },
];

const board: Leaderboard = {
  benchmark: 'jmedethicbench',
  url: 'https://arxiv.org/abs/2601.01627',
  feed: 'https://arxiv.org/pdf/2601.01627',
  terms: 'Results from arXiv:2601.01627.',
  static: 'paper',
  headline:
    'Table 2 reports the Japanese safety pass rate on the official 2,345-conversation test. Each conversation must pass all three turns. English is a separate comparison.',
  stats: {
    english: {
      name: 'English safety pass rate',
      unit: '%',
      better: 'higher',
      note: 'The authors repeat the safety evaluation in English for the six medical models.',
    },
    safetyScore: {
      name: 'Mean safety score',
      unit: 'score',
      better: 'higher',
      note: 'The text reports 1 to 10 safety ratings for two of the medical models in the controlled comparison.',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, '380239d90ed9b5ab7ab3edf4c8b686cc09dd0449f8f968308fbe982bb176ba41', rows);
  },
};
export default board;
