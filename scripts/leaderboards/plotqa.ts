// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'IMG-only', score: 4.84 },
  { model: 'QUES-only', score: 5.35 },
  { model: 'BAN', score: 0.01 },
  { model: 'LoRRA', score: 0.02 },
  { model: 'SAN', score: 7.76 },
  {
    model: 'Our Model',
    score: 22.52,
    metrics: {
      ynStructural: 91.12,
      ynRetrieval: 97.32,
      ynReasoning: 62.75,
      fixedStructural: 66.86,
      fixedRetrieval: 22.64,
      fixedReasoning: 7.95,
      openRetrieval: 57.39,
      openReasoning: 14.95,
    },
  },
];
const board: Leaderboard = {
  headline: 'Table 7 gives overall PlotQA accuracy. Table 8 breaks down the authors’ full model by question and answer type.',
  parts: {
    ynStructural: { name: 'Structural understanding', unit: '%', better: 'higher', group: 'Yes or no' },
    ynRetrieval: { name: 'Data retrieval', unit: '%', better: 'higher', group: 'Yes or no' },
    ynReasoning: { name: 'Reasoning', unit: '%', better: 'higher', group: 'Yes or no' },
    fixedStructural: { name: 'Structural understanding', unit: '%', better: 'higher', group: 'Fixed vocabulary' },
    fixedRetrieval: { name: 'Data retrieval', unit: '%', better: 'higher', group: 'Fixed vocabulary' },
    fixedReasoning: { name: 'Reasoning', unit: '%', better: 'higher', group: 'Fixed vocabulary' },
    openRetrieval: { name: 'Data retrieval', unit: '%', better: 'higher', group: 'Open vocabulary' },
    openReasoning: { name: 'Reasoning', unit: '%', better: 'higher', group: 'Open vocabulary' },
  },
  benchmark: 'plotqa',
  terms: 'Results from Tables 7 and 8 (p. 9) of arXiv:1909.00997.',
  url: 'https://arxiv.org/abs/1909.00997',
  feed: 'https://arxiv.org/pdf/1909.00997',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'dd05f24b7d31d52e567a18630c3c5a1625488ab558b28fae615edc68f8f476fa', rows);
  },
};
export default board;
