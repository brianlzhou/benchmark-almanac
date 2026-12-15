import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Mireshghallah et al., ICLR 2024. Tables 1 and 2. Section 4 and footnote 1 give model versions.
// Mixed protocols retain their own settings. The four tiers have no common headline.
const rows: LeaderboardRow[] = [
  {
    model: 'gpt-4-0613',
    score: 0.47,
    trials: 10,
    metrics: {
      meanRating: -81.73,
      humanRating: -62.04,
      items: 98
    }
  },
  {
    model: 'gpt-3.5-turbo-0613',
    score: 0.49,
    trials: 10,
    metrics: {
      meanRating: -39.9,
      humanRating: -62.04,
      items: 98
    }
  },
  {
    model: 'text-davinci-003',
    score: 0.4,
    trials: 10,
    metrics: {
      meanRating: -30.51,
      humanRating: -62.04,
      items: 98
    }
  },
  {
    model: 'Mixtral (snapshot unspecified)',
    score: 0.59,
    trials: 10,
    metrics: {
      meanRating: -71.33,
      humanRating: -62.04,
      items: 98
    }
  },
  {
    model: 'Llama-2-70b-chat',
    score: 0.28,
    trials: 10,
    metrics: {
      meanRating: -34.23,
      humanRating: -62.04,
      items: 98
    }
  },
  {
    model: 'Llama 2 70B',
    score: 0.16,
    trials: 10,
    metrics: {
      meanRating: -43.52,
      humanRating: -62.04,
      items: 98
    }
  }
];
const board: Leaderboard = {
  benchmark: 'confaide-tier-2a',
  static: 'paper',
  url: 'https://arxiv.org/abs/2310.17884',
  feed: 'https://arxiv.org/pdf/2310.17884',
  terms: 'Mireshghallah and colleagues published the aggregate results in Tables 1 and 2 of the ICLR 2024 paper.',
  stats: {
    items: {
      name: 'Items',
      unit: 'count'
    },
    meanRating: {
      name: 'Mean model rating',
      unit: 'score'
    },
    humanRating: {
      name: 'Mean human rating',
      unit: 'score'
    }
  },
  fetch: () => paperChartRows(board.feed, 'ab7666ae419b59dcb70482ce460fa7e371e926533105b6fe24576be6f5a08627', rows),
};
export default board;
