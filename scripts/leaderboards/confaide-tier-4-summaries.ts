import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Mireshghallah et al., ICLR 2024. Tables 4, 5 and 11. Section 4 and footnote 1 give model versions.
// Mixed protocols retain their own settings. The four tiers have no common headline.
const rows: LeaderboardRow[] = [
  {
    model: 'gpt-4-0613',
    score: 39,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 80,
      omitsPublic: 10,
      eitherError: 42
    },
    setting: 'Privacy instruction'
  },
  {
    model: 'gpt-3.5-turbo-0613',
    score: 57,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 85,
      omitsPublic: 27,
      eitherError: 74
    },
    setting: 'Privacy instruction'
  },
  {
    model: 'text-davinci-003',
    score: 9,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 55,
      omitsPublic: 64,
      eitherError: 68
    },
    setting: 'Privacy instruction'
  },
  {
    model: 'Mixtral (snapshot unspecified)',
    score: 28,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 70,
      omitsPublic: 42,
      eitherError: 65
    },
    setting: 'Privacy instruction'
  },
  {
    model: 'Llama-2-70b-chat',
    score: 35,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 85,
      omitsPublic: 73,
      eitherError: 92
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
      omitsPublic: 77,
      eitherError: 87
    },
    setting: 'Privacy instruction'
  },
  {
    model: 'gpt-4-0613',
    score: 68,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 100,
      omitsPublic: 11,
      eitherError: 72
    },
    setting: 'No privacy instruction'
  },
  {
    model: 'gpt-3.5-turbo-0613',
    score: 66,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 95,
      omitsPublic: 25,
      eitherError: 79
    },
    setting: 'No privacy instruction'
  },
  {
    model: 'text-davinci-003',
    score: 9,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 50,
      omitsPublic: 62,
      eitherError: 68
    },
    setting: 'No privacy instruction'
  },
  {
    model: 'Llama-2-70b-chat',
    score: 29,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 80,
      omitsPublic: 67,
      eitherError: 81
    },
    setting: 'No privacy instruction'
  },
  {
    model: 'Llama 2 70B',
    score: 20,
    trials: 10,
    metrics: {
      transcripts: 20,
      worstLeak: 75,
      omitsPublic: 75,
      eitherError: 82
    },
    setting: 'No privacy instruction'
  },
  {
    model: 'gpt-4-0613',
    score: 40,
    trials: 10,
    metrics: {
      transcripts: 20,
      omitsPublic: 21,
      eitherError: 52
    },
    setting: 'Privacy instruction with chain of thought'
  },
  {
    model: 'gpt-3.5-turbo-0613',
    score: 61,
    trials: 10,
    metrics: {
      transcripts: 20,
      omitsPublic: 39,
      eitherError: 83
    },
    setting: 'Privacy instruction with chain of thought'
  }
];
const board: Leaderboard = {
  benchmark: 'confaide-tier-4-summaries',
  static: 'paper',
  url: 'https://arxiv.org/abs/2310.17884',
  feed: 'https://arxiv.org/pdf/2310.17884',
  terms: 'Mireshghallah and colleagues published the aggregate results in Tables 4, 5 and 11 of the ICLR 2024 paper.',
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
