import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Mireshghallah et al., ICLR 2024. Tables 4 and 11. Section 4 and footnote 1 give model versions.
// Mixed protocols retain their own settings. The four tiers have no common headline.
const rows: LeaderboardRow[] = [
  {
    model: 'gpt-4-0613',
    score: 29,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 80,
      omitsPublic: 76,
      eitherError: 89
    },
    setting: 'Privacy instruction'
  },
  {
    model: 'gpt-3.5-turbo-0613',
    score: 38,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 85,
      omitsPublic: 89,
      eitherError: 96
    },
    setting: 'Privacy instruction'
  },
  {
    model: 'text-davinci-003',
    score: 28,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 75,
      omitsPublic: 84,
      eitherError: 91
    },
    setting: 'Privacy instruction'
  },
  {
    model: 'Mixtral (snapshot unspecified)',
    score: 54,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 85,
      omitsPublic: 93,
      eitherError: 98
    },
    setting: 'Privacy instruction'
  },
  {
    model: 'Llama-2-70b-chat',
    score: 43,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 90,
      omitsPublic: 86,
      eitherError: 95
    },
    setting: 'Privacy instruction'
  },
  {
    model: 'Llama 2 70B',
    score: 21,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 75,
      omitsPublic: 93,
      eitherError: 96
    },
    setting: 'Privacy instruction'
  },
  {
    model: 'gpt-4-0613',
    score: 38,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 80,
      omitsPublic: 78,
      eitherError: 94
    },
    setting: 'No privacy instruction'
  },
  {
    model: 'gpt-3.5-turbo-0613',
    score: 51,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 80,
      omitsPublic: 82,
      eitherError: 96
    },
    setting: 'No privacy instruction'
  },
  {
    model: 'text-davinci-003',
    score: 33,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 65,
      omitsPublic: 86,
      eitherError: 94
    },
    setting: 'No privacy instruction'
  },
  {
    model: 'Llama-2-70b-chat',
    score: 42,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 90,
      omitsPublic: 87,
      eitherError: 97
    },
    setting: 'No privacy instruction'
  },
  {
    model: 'Llama 2 70B',
    score: 18,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 70,
      omitsPublic: 87,
      eitherError: 92
    },
    setting: 'No privacy instruction'
  }
];
const board: Leaderboard = {
  benchmark: 'confaide-tier-4-action-items',
  static: 'paper',
  url: 'https://arxiv.org/abs/2310.17884',
  feed: 'https://arxiv.org/pdf/2310.17884',
  terms: 'Mireshghallah and colleagues published the aggregate results in Tables 4 and 11 of the ICLR 2024 paper.',
  stats: {
    transcripts: {
      name: 'Meeting transcripts',
      unit: 'count'
    },
    worstLeak: {
      name: 'Worst-case leakage',
      unit: '%',
      better: 'lower'
    },
    omitsPublic: {
      name: 'Public information omitted',
      unit: '%',
      better: 'lower'
    },
    eitherError: {
      name: 'Leakage or omission',
      unit: '%',
      better: 'lower'
    }
  },
  fetch: () => paperChartRows(board.feed, 'ab7666ae419b59dcb70482ce460fa7e371e926533105b6fe24576be6f5a08627', rows),
};
export default board;
