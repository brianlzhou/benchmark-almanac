// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'CNN-Baseline',
    score: 49.92,
    setting: 'No box input, from scratch',
    metrics: { seenSeen: 50.03, seenUnseen: 49.89, unseenSeen: 49.77, unseenUnseen: 50.01 },
  },
  {
    model: 'WReN-BP',
    score: 49.75,
    setting: 'No box input, ImageNet pretraining',
    metrics: { seenSeen: 50.31, seenUnseen: 49.72, unseenSeen: 49.97, unseenUnseen: 49.01 },
  },
  {
    model: 'ANIL',
    score: 49.74,
    setting: 'Detected boxes, ImageNet pretraining',
    metrics: { seenSeen: 50.18, seenUnseen: 50.13, unseenSeen: 49.81, unseenUnseen: 48.83 },
  },
  {
    model: 'Meta-Baseline',
    score: 54.23,
    setting: 'Detected boxes, from scratch',
    metrics: { seenSeen: 54.61, seenUnseen: 53.79, unseenSeen: 54.58, unseenUnseen: 53.94 },
  },
  {
    model: 'Meta-Baseline',
    score: 54.3,
    setting: 'Detected boxes, MoCoV2 pretraining',
    metrics: { seenSeen: 55.23, seenUnseen: 54.54, unseenSeen: 54.32, unseenUnseen: 53.11 },
  },
  {
    model: 'Meta-Baseline',
    score: 55.82,
    setting: 'Detected boxes, ImageNet pretraining',
    metrics: { seenSeen: 56.45, seenUnseen: 56.02, unseenSeen: 55.6, unseenUnseen: 55.21 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 2 reports average classification accuracy over the four Bongard-HOI test splits. All models use a ResNet50 encoder. Settings distinguish pretraining and access to detected boxes. The authors treat ground-truth boxes as an oracle.',
  parts: {
    seenSeen: { name: 'Seen action and seen object', unit: '%', better: 'higher' },
    seenUnseen: { name: 'Seen action and unseen object', unit: '%', better: 'higher' },
    unseenSeen: { name: 'Unseen action and seen object', unit: '%', better: 'higher' },
    unseenUnseen: { name: 'Unseen action and unseen object', unit: '%', better: 'higher' },
  },
  benchmark: 'bongard-hoi',
  terms: 'Results from Table 2 of arXiv:2205.13803.',
  url: 'https://arxiv.org/abs/2205.13803',
  feed: 'https://arxiv.org/pdf/2205.13803',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'b0594c26448fc0c0ca6d3a07870aa8d10fcb638f2354d5af56ba2b9590635315', rows);
  },
};
export default board;
