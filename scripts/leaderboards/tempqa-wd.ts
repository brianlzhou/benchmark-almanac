// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'SYGMA',
    score: 32,
    metrics: {
      precision: 32,
      recall: 34,
      simpleP: 39,
      simpleR: 37,
      simpleF: 38,
      mediumP: 16,
      mediumR: 13,
      mediumF: 13,
      complexP: 38,
      complexR: 38,
      complexF: 38,
    },
  },
];
const board: Leaderboard = {
  headline:
    'Table 5 reports F1 on the TempQA-WD test set. The scores are shown as percentages. Table 6 separates three complexity levels.',
  parts: {
    simpleP: { name: 'Precision', unit: '%', better: 'higher', group: 'Simple' },
    simpleR: { name: 'Recall', unit: '%', better: 'higher', group: 'Simple' },
    simpleF: { name: 'F1', unit: '%', better: 'higher', group: 'Simple' },
    mediumP: { name: 'Precision', unit: '%', better: 'higher', group: 'Medium' },
    mediumR: { name: 'Recall', unit: '%', better: 'higher', group: 'Medium' },
    mediumF: { name: 'F1', unit: '%', better: 'higher', group: 'Medium' },
    complexP: { name: 'Precision', unit: '%', better: 'higher', group: 'Complex' },
    complexR: { name: 'Recall', unit: '%', better: 'higher', group: 'Complex' },
    complexF: { name: 'F1', unit: '%', better: 'higher', group: 'Complex' },
  },
  stats: {
    precision: { name: 'Macro precision', unit: '%', better: 'higher' },
    recall: { name: 'Macro recall', unit: '%', better: 'higher' },
  },
  benchmark: 'tempqa-wd',
  terms: 'Results from Tables 5 and 6 (p. 6) of arXiv:2201.05793.',
  url: 'https://arxiv.org/abs/2201.05793',
  feed: 'https://arxiv.org/pdf/2201.05793',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'd5dff88ef520ee5749d13bfc874e41f1526f4183eed95abf48738fecf3c7c854', rows);
  },
};
export default board;
