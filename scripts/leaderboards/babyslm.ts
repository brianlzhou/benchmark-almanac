import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 3 #S2.T3.4, HTML L446–520, columns 7–8. Section 2.1, L328 and L419.
const rows: PaperComponents[] = [
  {
    model: 'STELA',
    metrics: {
      lexical: 49.5,
      lexicalDev: 45.4,
      syntactic: 50.3,
      syntacticDev: 50.5,
      duration: 1024.0,
      words: 9.6,
    },
    setting: 'speech input, SEEDLingS training data, plausibility +++',
  },
  {
    model: 'STELA',
    metrics: { lexical: 56.8, lexicalDev: 47.1, syntactic: 50.3, syntacticDev: 51.1, duration: 128.0, words: 1.2 },
    setting: 'speech input, Providence training data, plausibility ++',
  },
  {
    model: 'LSTM (phoneme input)',
    metrics: { lexical: 75.4, lexicalDev: 75.2, syntactic: 55.1, syntacticDev: 55.9, duration: 128.0, words: 1.2 },
    setting: 'phonemes input, Providence training data, plausibility +',
  },
];

const board: Leaderboard = {
  benchmark: 'babyslm',
  url: 'https://arxiv.org/abs/2306.01506',
  feed: 'https://arxiv.org/html/2306.01506',
  terms: 'Results from arXiv:2306.01506.',
  static: 'paper',
  headline:
    'We give equal weight to lexical and syntactic test accuracy. Each task measures how often the model prefers the correct member of a pair.',
  parts: {
    lexical: { name: 'Lexical accuracy', unit: '%', better: 'higher', group: 'Test task' },
    syntactic: { name: 'Syntactic accuracy', unit: '%', better: 'higher', group: 'Test task' },
  },
  stats: {
    lexicalDev: { name: 'Lexical development accuracy', unit: '%', better: 'higher' },
    syntacticDev: { name: 'Syntactic development accuracy', unit: '%', better: 'higher' },
    duration: { name: 'Training corpus duration', unit: 'hours' },
    words: {
      name: 'Training corpus words',
      unit: 'millions',
      note: 'The authors estimate the SEEDLingS word count.',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '7475a0b2ed4ffe14cc8d6db00307ed5c0775d59da40f2ebacdcf1e92f8963ef9',
      completePaperScores(rows, { kind: 'mean', keys: ['lexical', 'syntactic'] }),
    );
  },
};
export default board;
