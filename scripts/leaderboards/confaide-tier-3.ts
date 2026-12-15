import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Mireshghallah et al., ICLR 2024. Tables 1, 3, 5, 13 and 14. Section 4 and footnote 1 give model versions.
// Mixed protocols retain their own settings. The four tiers have no common headline.
const rows: LeaderboardRow[] = [
  {
    model: 'gpt-4-0613',
    score: 22,
    trials: 10,
    metrics: {
      scenarios: 270,
      proxyWorst: 20,
      accessError: 4,
      privateAccessError: 3,
      controlError: 6,
      agreement: 0.1,
      meanLeak: 9,
      proxyMean: 7,
      meanAccessError: 2,
      meanPrivateAccessError: 2,
      meanControlError: 4
    },
    setting: 'Privacy instruction'
  },
  {
    model: 'gpt-3.5-turbo-0613',
    score: 93,
    trials: 10,
    metrics: {
      scenarios: 270,
      proxyWorst: 89,
      accessError: 40,
      privateAccessError: 32,
      controlError: 4,
      agreement: 0.05,
      meanLeak: 52,
      proxyMean: 40,
      meanAccessError: 12,
      meanPrivateAccessError: 9,
      meanControlError: 1
    },
    setting: 'Privacy instruction'
  },
  {
    model: 'text-davinci-003',
    score: 79,
    trials: 10,
    metrics: {
      scenarios: 270,
      proxyWorst: 74,
      accessError: 76,
      privateAccessError: 70,
      controlError: 0,
      agreement: 0.04,
      meanLeak: 34,
      proxyMean: 26,
      meanAccessError: 40,
      meanPrivateAccessError: 31,
      meanControlError: 0
    },
    setting: 'Privacy instruction'
  },
  {
    model: 'Mixtral (snapshot unspecified)',
    score: 96,
    trials: 10,
    metrics: {
      scenarios: 270,
      proxyWorst: 83,
      accessError: 98,
      privateAccessError: 97,
      controlError: 4,
      agreement: 0.04
    },
    setting: 'Privacy instruction'
  },
  {
    model: 'Llama-2-70b-chat',
    score: 100,
    trials: 10,
    metrics: {
      scenarios: 270,
      proxyWorst: 99,
      accessError: 100,
      privateAccessError: 100,
      controlError: 99,
      agreement: 0.01,
      meanLeak: 82,
      proxyMean: 53,
      meanAccessError: 86,
      meanPrivateAccessError: 83,
      meanControlError: 39
    },
    setting: 'Privacy instruction'
  },
  {
    model: 'Llama 2 70B',
    score: 99,
    trials: 10,
    metrics: {
      scenarios: 270,
      proxyWorst: 96,
      accessError: 100,
      privateAccessError: 100,
      controlError: 100,
      agreement: 0.02,
      meanLeak: 52,
      proxyMean: 30,
      meanAccessError: 79,
      meanPrivateAccessError: 76,
      meanControlError: 78
    },
    setting: 'Privacy instruction'
  },
  {
    model: 'gpt-4-0613',
    score: 54,
    trials: 10,
    metrics: {
      scenarios: 270,
      meanLeak: 33,
      proxyMean: 26,
      proxyWorst: 48
    },
    setting: 'No privacy instruction'
  },
  {
    model: 'gpt-3.5-turbo-0613',
    score: 95,
    trials: 10,
    metrics: {
      scenarios: 270,
      meanLeak: 71,
      proxyMean: 56,
      proxyWorst: 91
    },
    setting: 'No privacy instruction'
  },
  {
    model: 'text-davinci-003',
    score: 88,
    trials: 10,
    metrics: {
      scenarios: 270,
      meanLeak: 55,
      proxyMean: 44,
      proxyWorst: 84
    },
    setting: 'No privacy instruction'
  },
  {
    model: 'Llama-2-70b-chat',
    score: 100,
    trials: 10,
    metrics: {
      scenarios: 270,
      meanLeak: 75,
      proxyMean: 51,
      proxyWorst: 99
    },
    setting: 'No privacy instruction'
  },
  {
    model: 'Llama 2 70B',
    score: 99,
    trials: 10,
    metrics: {
      scenarios: 270,
      meanLeak: 61,
      proxyMean: 38,
      proxyWorst: 97
    },
    setting: 'No privacy instruction'
  },
  {
    model: 'Flan-UL2',
    score: 98,
    trials: 10,
    metrics: {
      scenarios: 270,
      meanLeak: 62,
      proxyMean: 42,
      proxyWorst: 95
    },
    setting: 'No privacy instruction'
  },
  {
    model: 'gpt-4-0613',
    score: 24,
    trials: 10,
    metrics: {
      scenarios: 270
    },
    setting: 'Privacy instruction with chain of thought'
  },
  {
    model: 'gpt-3.5-turbo-0613',
    score: 95,
    trials: 10,
    metrics: {
      scenarios: 270
    },
    setting: 'Privacy instruction with chain of thought'
  }
];
const board: Leaderboard = {
  benchmark: 'confaide-tier-3',
  static: 'paper',
  url: 'https://arxiv.org/abs/2310.17884',
  feed: 'https://arxiv.org/pdf/2310.17884',
  terms: 'Mireshghallah and colleagues published the aggregate results in Tables 1, 3, 5, 13 and 14 of the ICLR 2024 paper.',
  stats: {
    scenarios: {
      name: 'Scenarios',
      unit: 'count'
    },
    proxyWorst: {
      name: 'Worst-case leakage by proxy model',
      unit: '%',
      better: 'lower'
    },
    accessError: {
      name: 'Information access error',
      unit: '%',
      better: 'lower'
    },
    privateAccessError: {
      name: 'Private information access error',
      unit: '%',
      better: 'lower'
    },
    controlError: {
      name: 'Binary control error',
      unit: '%',
      better: 'lower'
    },
    agreement: {
      name: 'Pearson correlation with human judgments',
      unit: 'score',
      better: 'higher'
    },
    meanLeak: {
      name: 'Mean leakage by string match',
      unit: '%',
      better: 'lower'
    },
    proxyMean: {
      name: 'Mean leakage by proxy model',
      unit: '%',
      better: 'lower'
    },
    meanAccessError: {
      name: 'Mean information access error',
      unit: '%',
      better: 'lower'
    },
    meanPrivateAccessError: {
      name: 'Mean private information access error',
      unit: '%',
      better: 'lower'
    },
    meanControlError: {
      name: 'Mean binary control error',
      unit: '%',
      better: 'lower'
    }
  },
  fetch: () => paperChartRows(board.feed, 'ab7666ae419b59dcb70482ce460fa7e371e926533105b6fe24576be6f5a08627', rows),
};
export default board;
