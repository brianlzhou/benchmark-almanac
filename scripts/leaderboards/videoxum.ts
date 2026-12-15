import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table III p. 7, final V2VT-SUM column, with Table VI p. 8. Task definition p. 1, metric pp. 2 and 7 and system descriptions pp. 6–7.
const rows: LeaderboardRow[] = [
  {
    model: 'Frozen-BLIP',
    setting: 'Frozen, zero-shot',
    metrics: { f1: 16.1, kendall: 0.008, spearman: 0.011, bleu4: 0.0, meteor: 0.4, rougeL: 1.4, cider: 0.0 },
    score: 19.5,
  },
  {
    model: 'VideoXum Two-stage Manner',
    setting: 'Video-to-video then video-to-text',
    metrics: { f1: 19.4, kendall: 0.107, spearman: 0.143, bleu4: 5.1, meteor: 11.2, rougeL: 24.0, cider: 15.6 },
    score: 28.2,
  },
  {
    model: 'VTSUM-BLIP',
    setting: 'Base',
    metrics: {
      f1: 21.7,
      kendall: 0.131,
      spearman: 0.207,
      bleu4: 5.5,
      meteor: 11.7,
      rougeL: 24.9,
      cider: 18.6,
      humanVideo: 3.1,
      humanText: 4.1,
      humanFluency: 4.3,
      humanConsistency: 3.2,
    },
    score: 28.4,
  },
  {
    model: 'VTSUM-BLIP',
    setting: 'Temporal Transformer',
    metrics: {
      f1: 22.4,
      kendall: 0.176,
      spearman: 0.233,
      bleu4: 5.7,
      meteor: 12.0,
      rougeL: 24.9,
      cider: 22.4,
      humanVideo: 3.5,
      humanText: 4.2,
      humanFluency: 4.2,
      humanConsistency: 3.2,
    },
    score: 28.9,
  },
  {
    model: 'VTSUM-BLIP',
    setting: 'Context Aggregation',
    metrics: {
      f1: 22.2,
      kendall: 0.172,
      spearman: 0.228,
      bleu4: 5.5,
      meteor: 11.7,
      rougeL: 24.9,
      cider: 18.6,
      humanVideo: 3.2,
      humanText: 4.1,
      humanFluency: 4.3,
      humanConsistency: 3.1,
    },
    score: 28.6,
  },
  {
    model: 'VTSUM-BLIP',
    setting: 'Temporal Transformer + Context Aggregation',
    metrics: {
      f1: 23.5,
      kendall: 0.196,
      spearman: 0.258,
      bleu4: 5.8,
      meteor: 12.2,
      rougeL: 25.1,
      cider: 23.1,
      humanVideo: 3.8,
      humanText: 4.4,
      humanFluency: 4.4,
      humanConsistency: 3.4,
    },
    score: 29.4,
  },
];

const board: Leaderboard = {
  benchmark: 'videoxum',
  url: 'https://arxiv.org/abs/2303.12060',
  feed: 'https://arxiv.org/pdf/2303.12060',
  terms: 'Results from arXiv:2303.12060.',
  static: 'paper',
  headline:
    'We use the paper’s joint video-and-text VT-CLIPScore on the VideoXum test set, in the percentage points printed in Table III.',
  stats: {
    f1: { name: 'Video F1', unit: '%', better: 'higher' },
    kendall: { name: 'Video Kendall correlation', unit: 'score', better: 'higher' },
    spearman: { name: 'Video Spearman correlation', unit: 'score', better: 'higher' },
    bleu4: { name: 'Text BLEU@4', unit: '%', better: 'higher' },
    meteor: { name: 'Text METEOR', unit: '%', better: 'higher' },
    rougeL: { name: 'Text ROUGE-L', unit: '%', better: 'higher' },
    cider: { name: 'Text CIDEr', unit: '%', better: 'higher' },
    humanVideo: {
      name: 'Human · video accuracy',
      unit: 'rating',
      better: 'higher',
      note: 'Table VI uses ratings from 1 to 5 on 50 random samples.',
    },
    humanText: {
      name: 'Human · text accuracy',
      unit: 'rating',
      better: 'higher',
      note: 'Table VI uses ratings from 1 to 5 on 50 random samples.',
    },
    humanFluency: {
      name: 'Human · text fluency',
      unit: 'rating',
      better: 'higher',
      note: 'Table VI uses ratings from 1 to 5 on 50 random samples.',
    },
    humanConsistency: {
      name: 'Human · cross-modal consistency',
      unit: 'rating',
      better: 'higher',
      note: 'Table VI uses ratings from 1 to 5 on 50 random samples.',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, 'cfd16fbee030b5ac237f2cf812d11d0c7dccf1345f55823771dbc3630f44eb97', rows);
  },
};
export default board;
