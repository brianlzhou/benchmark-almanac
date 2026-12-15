import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// HTML §6 Table 2 (S6.T2), both SR columns. Dataset split paragraph and §6 evaluation definitions.
const rows: PaperComponents[] = [
  {
    model: 'Seq2Seq',
    metrics: {
      seen: 2.9,
      seenNE: 205,
      seenOSR: 24.3,
      seenSPL: 2.6,
      unseen: 2.1,
      unseenNE: 229,
      unseenOSR: 20.6,
      unseenSPL: 1.1,
    },
    setting: 'Retrained on OpenFly',
  },
  {
    model: 'CMA',
    metrics: {
      seen: 5.4,
      seenNE: 161,
      seenOSR: 28.1,
      seenSPL: 4.8,
      unseen: 4.6,
      unseenNE: 217,
      unseenOSR: 24.4,
      unseenSPL: 2.1,
    },
    setting: 'Retrained on OpenFly',
  },
  {
    model: 'AerialVLN',
    metrics: {
      seen: 7.5,
      seenNE: 139,
      seenOSR: 30.0,
      seenSPL: 6.8,
      unseen: 7.3,
      unseenNE: 214,
      unseenOSR: 28.1,
      unseenSPL: 4.4,
    },
    setting: 'Retrained on OpenFly',
  },
  {
    model: 'Navid',
    metrics: {
      seen: 13.0,
      seenNE: 153,
      seenOSR: 38.2,
      seenSPL: 11.6,
      unseen: 10.8,
      unseenNE: 210,
      unseenOSR: 27.2,
      unseenSPL: 5.0,
    },
    setting: 'Retrained on OpenFly',
  },
  {
    model: 'NaVila',
    metrics: {
      seen: 20.3,
      seenNE: 132,
      seenOSR: 53.5,
      seenSPL: 17.8,
      unseen: 14.7,
      unseenNE: 202,
      unseenOSR: 42.1,
      unseenSPL: 9.6,
    },
    setting: 'Retrained on OpenFly',
  },
  {
    model: 'OpenFly-Agent',
    metrics: {
      seen: 34.3,
      seenNE: 93,
      seenOSR: 64.3,
      seenSPL: 24.9,
      unseen: 22.6,
      unseenNE: 154,
      unseenOSR: 56.2,
      unseenSPL: 19.1,
    },
    setting: 'Retrained on OpenFly',
  },
];

const board: Leaderboard = {
  benchmark: 'openfly',
  url: 'https://arxiv.org/abs/2502.18041',
  feed: 'https://arxiv.org/html/2502.18041',
  terms: 'Results from arXiv:2502.18041.',
  static: 'paper',
  headline: 'We average the success rates on seen and unseen test scenes with equal weight per split.',
  parts: {
    seen: { name: 'Seen', unit: '%', better: 'higher' },
    unseen: { name: 'Unseen', unit: '%', better: 'higher' },
  },
  stats: {
    seenNE: { name: 'Navigation error · seen (m)', unit: 'score', better: 'lower' },
    seenOSR: { name: 'Oracle success · seen', unit: '%', better: 'higher' },
    seenSPL: { name: 'Success weighted by path length · seen', unit: '%', better: 'higher' },
    unseenNE: { name: 'Navigation error · unseen (m)', unit: 'score', better: 'lower' },
    unseenOSR: { name: 'Oracle success · unseen', unit: '%', better: 'higher' },
    unseenSPL: { name: 'Success weighted by path length · unseen', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '4aecf4caabb346658e4a2e8ea6296bf326b44e86d27eba8d1a72cf38ac69363f',
      completePaperScores(rows, { kind: 'mean', keys: ['seen', 'unseen'] }),
    );
  },
};
export default board;
