import type { Leaderboard } from './types.ts';
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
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

// arXiv changed the navigation outside the article. The complete v7 article, including the
// split definitions and Table 2, is byte-identical to the original transcription source.
export function openFlyScores(html: string) {
  const article = html.match(/<article\b[^>]*>[\s\S]*?<\/article>/g);
  if (article?.length !== 1 || createHash('sha256').update(article[0]).digest('hex') !==
      '20391c5d0ab22769c6b376c3e63f84efea6415dbdc8ae1ec93f19dc45ff7d66e') {
    throw new Error('Review OpenFly article, splits and scores');
  }
  return completePaperScores(rows, { kind: 'mean', keys: ['seen', 'unseen'] });
}

const board: Leaderboard = {
  benchmark: 'openfly',
  url: 'https://arxiv.org/abs/2502.18041v7',
  feed: 'https://arxiv.org/html/2502.18041v7',
  terms: 'OpenFly authors, arXiv:2502.18041v7, section 6 and Table 2.',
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
    return openFlyScores(await paperHtml(board.feed));
  },
};
export default board;
