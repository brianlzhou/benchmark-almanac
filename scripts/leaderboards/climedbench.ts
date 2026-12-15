import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// HTML §4 Main Results #S4.p2.1. Table 2 #S4.T2, both scenario panels. §§2.2 and 3.
const rows: LeaderboardRow[] = [
  {
    model: 'ERNIE-Bot 4.0',
    setting: 'Main automatic evaluation · default or publisher-recommended settings',
    score: 69.2,
    metrics: {
      id3: 78.3,
      id1: 87.4,
      id2: 98.7,
      cpr: 79.5,
      id4: 83.3,
      ds: 94.2,
      sso: 67.13,
      cs: 99.7,
      fit: 13.5,
      ftt: 10.7,
      bkt: 79.8,
      ke: 42.0,
      mc: 53.3,
      wtd: 81.9,
    },
    link: 'https://arxiv.org/html/2410.03502#S4.p2.1',
  },
  {
    model: 'MedicalGPT',
    setting: 'Main automatic evaluation · default or publisher-recommended settings',
    score: 38.7,
    metrics: {
      id3: 41.3,
      id1: 43.7,
      id2: 81.4,
      cpr: 39.5,
      id4: 31.0,
      ds: 20.4,
      sso: 21.7,
      cs: 67.2,
      fit: 1.9,
      ftt: 7.1,
      bkt: 35.0,
      ke: 33.3,
      mc: 41.7,
      wtd: 77.1,
    },
    link: 'https://arxiv.org/html/2410.03502#S4.p2.1',
  },
];

const board: Leaderboard = {
  benchmark: 'climedbench',
  url: 'https://arxiv.org/abs/2410.03502',
  feed: 'https://arxiv.org/html/2410.03502',
  terms: 'Results from arXiv:2410.03502.',
  static: 'paper',
  headline:
    'We use the authors’ reported average over all 14 clinical scenarios in points, keeping results that agree with both Table 2 panels.',
  parts: {
    id3: { name: 'ID#3 · accuracy', unit: '%', better: 'higher', group: 'Clinical scenario' },
    id1: { name: 'ID#1 · accuracy', unit: '%', better: 'higher', group: 'Clinical scenario' },
    id2: { name: 'ID#2 · accuracy', unit: '%', better: 'higher', group: 'Clinical scenario' },
    cpr: { name: 'CPR · Kendall’s τ', unit: 'score', better: 'higher', group: 'Clinical scenario' },
    id4: { name: 'ID#4 · accuracy', unit: '%', better: 'higher', group: 'Clinical scenario' },
    ds: { name: 'DS · accuracy', unit: '%', better: 'higher', group: 'Clinical scenario' },
    sso: { name: 'SSO · Kendall’s τ', unit: 'score', better: 'higher', group: 'Clinical scenario' },
    cs: { name: 'CS · accuracy', unit: '%', better: 'higher', group: 'Clinical scenario' },
    fit: { name: 'FIT · accuracy', unit: '%', better: 'higher', group: 'Clinical scenario' },
    ftt: { name: 'FTT · accuracy', unit: '%', better: 'higher', group: 'Clinical scenario' },
    bkt: { name: 'BKT · accuracy', unit: '%', better: 'higher', group: 'Clinical scenario' },
    ke: { name: 'KE · ROUGE-1', unit: 'score', better: 'higher', group: 'Clinical scenario' },
    mc: { name: 'MC · accuracy', unit: '%', better: 'higher', group: 'Clinical scenario' },
    wtd: { name: 'WTD · Similarity', unit: 'score', better: 'higher', group: 'Clinical scenario' },
  },
  async fetch() {
    return paperChartRows(board.feed, '5c402b20ae513a7af2bf1f11157fd0018eacfa03fd8cca54079ff63094e4186b', rows);
  },
};
export default board;
