import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// PDF p. 5, Table 1, KAS columns under Unseen and Seen Room Layouts. Table 2 and Data statistics on p. 5. §§3.1, 3.4 and 4.1–4.3, pp. 3–6.
const rows: PaperComponents[] = [
  {
    model: 'BART-base w/table · G-PlanET',
    metrics: {
      unseen: 0.4584,
      seen: 0.4339,
      unseenCIDEr: 1.6706,
      unseenSPICE: 0.3692,
      seenCIDEr: 1.623,
      seenSPICE: 0.3595,
    },
    setting: 'Environment table · single-pass decoding',
    link: 'https://arxiv.org/pdf/2209.00465#page=5',
  },
  {
    model: 'BART-large w/table · G-PlanET',
    metrics: {
      unseen: 0.4411,
      seen: 0.4204,
      unseenCIDEr: 1.663,
      unseenSPICE: 0.3491,
      seenCIDEr: 1.5865,
      seenSPICE: 0.3393,
    },
    setting: 'Environment table · single-pass decoding',
    link: 'https://arxiv.org/pdf/2209.00465#page=5',
  },
  {
    model: 'BART-large (TAPEX) · G-PlanET',
    metrics: {
      unseen: 0.6373,
      seen: 0.6045,
      unseenCIDEr: 2.8824,
      unseenSPICE: 0.5054,
      seenCIDEr: 2.7432,
      seenSPICE: 0.4944,
    },
    setting: 'Environment table · single-pass decoding',
    link: 'https://arxiv.org/pdf/2209.00465#page=5',
  },
  {
    model: 'BART-base w/table · G-PlanET',
    metrics: {
      unseen: 0.6334,
      seen: 0.6124,
      unseenCIDEr: 2.9147,
      unseenSPICE: 0.5107,
      seenCIDEr: 2.8582,
      seenSPICE: 0.5118,
    },
    setting: 'Environment table · iterative decoding',
    link: 'https://arxiv.org/pdf/2209.00465#page=5',
  },
  {
    model: 'BART-large w/table · G-PlanET',
    metrics: {
      unseen: 0.6518,
      seen: 0.6326,
      unseenCIDEr: 2.858,
      unseenSPICE: 0.5194,
      seenCIDEr: 2.8799,
      seenSPICE: 0.5096,
    },
    setting: 'Environment table · iterative decoding',
    link: 'https://arxiv.org/pdf/2209.00465#page=5',
  },
  {
    model: 'BART-large (TAPEX) · G-PlanET',
    metrics: {
      unseen: 0.6313,
      seen: 0.6074,
      unseenCIDEr: 2.844,
      unseenSPICE: 0.521,
      seenCIDEr: 2.6959,
      seenSPICE: 0.5036,
    },
    setting: 'Environment table · iterative decoding',
    link: 'https://arxiv.org/pdf/2209.00465#page=5',
  },
];

const board: Leaderboard = {
  benchmark: 'g-planet',
  url: 'https://arxiv.org/abs/2209.00465v3',
  feed: 'https://arxiv.org/pdf/2209.00465',
  terms: 'Results from arXiv:2209.00465.',
  static: 'paper',
  headline:
    'We average the published Key Action Scores equally over unseen and seen test layouts for each table-conditioned G-PlanET model and decoding setting.',
  parts: {
    unseen: { name: 'Unseen room layouts · KAS', group: 'Test splits', unit: 'score', better: 'higher' },
    seen: { name: 'Seen room layouts · KAS', group: 'Test splits', unit: 'score', better: 'higher' },
  },
  stats: {
    unseenCIDEr: { name: 'Unseen room layouts · CIDEr', unit: 'score', better: 'higher' },
    unseenSPICE: { name: 'Unseen room layouts · SPICE', unit: 'score', better: 'higher' },
    seenCIDEr: { name: 'Seen room layouts · CIDEr', unit: 'score', better: 'higher' },
    seenSPICE: { name: 'Seen room layouts · SPICE', unit: 'score', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '1bbcb5966f65f0e1393297c7ef6fe564b6bffe70e763fe7d93ca06c46279b39a',
      completePaperScores(rows, { kind: 'mean', keys: ['unseen', 'seen'] }),
    );
  },
};
export default board;
