import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 2, page 7. Evaluation splits and Table 1, page 4. The authors define success rate and SPL separately.
const rows: PaperComponents[] = [
  {
    model: 'Modular GOAT',
    metrics: { seen: 26.3, seenSpl: 17.5, synonyms: 33.8, synonymsSpl: 24.4, unseen: 24.9, unseenSpl: 17.2 },
    setting: 'HM3D · three validation splits',
    link: 'https://arxiv.org/html/2404.06609#S6.T2',
  },
  {
    model: 'Modular CLIP on Wheels',
    metrics: { seen: 14.8, seenSpl: 8.71, synonyms: 18.5, synonymsSpl: 11.5, unseen: 16.1, unseenSpl: 10.4 },
    setting: 'HM3D · three validation splits',
    link: 'https://arxiv.org/html/2404.06609#S6.T2',
  },
  {
    model: 'SenseAct-NN Skill Chain',
    metrics: { seen: 29.2, seenSpl: 12.8, synonyms: 38.2, synonymsSpl: 15.2, unseen: 29.5, unseenSpl: 11.3 },
    setting: 'HM3D · three validation splits',
    link: 'https://arxiv.org/html/2404.06609#S6.T2',
  },
  {
    model: 'SenseAct-NN Monolithic',
    metrics: { seen: 16.8, seenSpl: 9.4, synonyms: 18.5, synonymsSpl: 10.1, unseen: 12.3, unseenSpl: 6.8 },
    setting: 'HM3D · three validation splits',
    link: 'https://arxiv.org/html/2404.06609#S6.T2',
  },
];

const board: Leaderboard = {
  benchmark: 'goat-bench-navigation',
  url: 'https://arxiv.org/abs/2404.06609',
  feed: 'https://arxiv.org/html/2404.06609',
  terms: 'Results from arXiv:2404.06609.',
  static: 'paper',
  headline:
    'Mean navigation success rate across the Seen, Seen Synonyms and Unseen validation splits. Each split counts equally. SPL measures path efficiency separately.',
  parts: {
    seen: { name: 'Validation · Seen', unit: '%', better: 'higher', group: 'Success rate' },
    synonyms: { name: 'Validation · Seen synonyms', unit: '%', better: 'higher', group: 'Success rate' },
    unseen: { name: 'Validation · Unseen', unit: '%', better: 'higher', group: 'Success rate' },
  },
  stats: {
    seenSpl: { name: 'Seen · SPL', unit: '%', better: 'higher' },
    synonymsSpl: { name: 'Seen synonyms · SPL', unit: '%', better: 'higher' },
    unseenSpl: { name: 'Unseen · SPL', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '069a0472feaec3a1fecdd02ee42c5c757d86f803a04eb39e10f9b218726ad345',
      completePaperScores(rows, { kind: 'mean', keys: ['seen', 'synonyms', 'unseen'] }),
    );
  },
};
export default board;
