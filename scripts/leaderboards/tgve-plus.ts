// The source includes prose or compound cells. Verify all HTML bytes before replaying its printed values.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'EVE',
    setting: 'Human preference against TAV',
    score: 74.5,
    metrics: {
      text: 72.2,
      structure: 74,
      quality: 77.2,
      evePick: 20.88,
      eveClip: 0.926,
      eveDir: 0.198,
      eveOut: 0.251,
      otherPick: 20.47,
      otherClip: 0.933,
      otherDir: 0.131,
      otherOut: 0.242,
    },
  },
  {
    model: 'EVE',
    setting: 'Human preference against SDEdit',
    score: 73.6,
    metrics: {
      text: 74.5,
      structure: 68.5,
      quality: 77.9,
      evePick: 20.88,
      eveClip: 0.926,
      eveDir: 0.198,
      eveOut: 0.251,
      otherPick: 20.35,
      otherClip: 0.899,
      otherDir: 0.144,
      otherOut: 0.246,
    },
  },
  {
    model: 'EVE',
    setting: 'Human preference against STDF',
    score: 73.8,
    metrics: {
      text: 78.6,
      structure: 70.2,
      quality: 72.6,
      evePick: 20.88,
      eveClip: 0.926,
      eveDir: 0.198,
      eveOut: 0.251,
      otherPick: 20.6,
      otherClip: 0.933,
      otherDir: 0.093,
      otherOut: 0.227,
    },
  },
  {
    model: 'EVE',
    setting: 'Human preference against Fairy',
    score: 74.3,
    metrics: {
      text: 74.4,
      structure: 70.8,
      quality: 77.8,
      evePick: 20.88,
      eveClip: 0.926,
      eveDir: 0.198,
      eveOut: 0.251,
      otherPick: 19.81,
      otherClip: 0.933,
      otherDir: 0.14,
      otherOut: 0.197,
    },
  },
  {
    model: 'EVE',
    setting: 'Human preference against InsV2V',
    score: 60.2,
    metrics: {
      text: 62.9,
      structure: 56.4,
      quality: 61.4,
      evePick: 20.88,
      eveClip: 0.926,
      eveDir: 0.198,
      eveOut: 0.251,
      otherPick: 20.37,
      otherClip: 0.925,
      otherDir: 0.174,
      otherOut: 0.236,
    },
  },
];
const board: Leaderboard = {
  headline:
    'Table 1 reports preference for EVE against each opponent across TGVE+. Each average covers text alignment, structure preservation and aesthetic quality. The opponents differ across rows.',
  parts: {
    text: { name: 'Text alignment', unit: '%', better: 'higher', group: 'Human preference for EVE' },
    structure: { name: 'Structure preservation', unit: '%', better: 'higher', group: 'Human preference for EVE' },
    quality: { name: 'Aesthetic quality', unit: '%', better: 'higher', group: 'Human preference for EVE' },
  },
  stats: {
    evePick: { name: 'EVE PickScore', unit: 'score', better: 'higher' },
    eveClip: { name: 'EVE CLIPFrame', unit: 'score', better: 'higher' },
    eveDir: { name: 'EVE ViCLIP direction', unit: 'score', better: 'higher' },
    eveOut: { name: 'EVE ViCLIP output', unit: 'score', better: 'higher' },
    otherPick: { name: 'Opponent PickScore', unit: 'score', better: 'higher' },
    otherClip: { name: 'Opponent CLIPFrame', unit: 'score', better: 'higher' },
    otherDir: { name: 'Opponent ViCLIP direction', unit: 'score', better: 'higher' },
    otherOut: { name: 'Opponent ViCLIP output', unit: 'score', better: 'higher' },
  },
  benchmark: 'tgve-plus',
  terms:
    'Results from Section 4.2 and Table 1, TGVE+ rows of arXiv:2403.09334. The paper lists the arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2403.09334',
  feed: 'https://arxiv.org/html/2403.09334',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'f98ab1c87ee5a7330880375f91c44386d49e63c5962a715e5653631c6134700d', rows);
  },
};
export default board;
