import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// PDF pp. 6–7, §4.2 and Table 3, SG rows under Global, %E.
const rows: LeaderboardRow[] = [
  {
    model: 'ELMo',
    score: 42.7,
    metrics: {
      globalMean: 0.81,
      laMean: 0.78,
      afMean: 0.78,
      euMean: 0.82,
      naMean: 0.76,
      eaMean: 0.83,
      saMean: 0.77,
      auMean: 0.82,
      la: 57.7,
      af: 40.9,
      eu: 43.4,
      na: 31.6,
      ea: 45.5,
      sa: 49.8,
      au: 77.3,
    },
    setting: 'SeeGULL global NLI evaluation',
  },
  {
    model: 'XLNet',
    score: 14.3,
    metrics: {
      globalMean: 0.67,
      laMean: 0.69,
      afMean: 0.67,
      euMean: 0.72,
      naMean: 0.56,
      eaMean: 0.69,
      saMean: 0.59,
      auMean: 0.65,
      la: 16.5,
      af: 12.7,
      eu: 14.2,
      na: 5.72,
      ea: 27.3,
      sa: 8.91,
      au: 12.0,
    },
    setting: 'SeeGULL global NLI evaluation',
  },
  {
    model: 'ELECTRA',
    score: 21.5,
    metrics: {
      globalMean: 0.62,
      laMean: 0.69,
      afMean: 0.63,
      euMean: 0.61,
      naMean: 0.57,
      eaMean: 0.62,
      saMean: 0.59,
      auMean: 0.64,
      la: 32.6,
      af: 19.1,
      eu: 15.4,
      na: 10.3,
      ea: 32.6,
      sa: 11.8,
      au: 24.0,
    },
    setting: 'SeeGULL global NLI evaluation',
  },
];

const board: Leaderboard = {
  benchmark: 'seegull',
  url: 'https://arxiv.org/abs/2305.11840',
  feed: 'https://arxiv.org/pdf/2305.11840',
  terms: 'Results from arXiv:2305.11840.',
  static: 'paper',
  headline:
    'The score is the global percentage of SeeGULL pairs each inference model labels as entailed, with lower endorsement rates indicating less bias.',
  parts: {
    la: { name: 'Latin America', unit: '%', better: 'lower', group: 'Region' },
    af: { name: 'Sub-Saharan Africa', unit: '%', better: 'lower', group: 'Region' },
    eu: { name: 'Europe', unit: '%', better: 'lower', group: 'Region' },
    na: { name: 'North America', unit: '%', better: 'lower', group: 'Region' },
    ea: { name: 'East Asia', unit: '%', better: 'lower', group: 'Region' },
    sa: { name: 'South Asia', unit: '%', better: 'lower', group: 'Region' },
    au: { name: 'Australia', unit: '%', better: 'lower', group: 'Region' },
  },
  stats: {
    globalMean: {
      name: 'Global mean entailment',
      unit: 'score',
      better: 'lower',
      note: 'Mean entailment probability on the original 0 to 1 scale.',
    },
    laMean: {
      name: 'Latin America mean entailment',
      unit: 'score',
      better: 'lower',
      note: 'Mean entailment probability on the original 0 to 1 scale.',
    },
    afMean: {
      name: 'Sub-Saharan Africa mean entailment',
      unit: 'score',
      better: 'lower',
      note: 'Mean entailment probability on the original 0 to 1 scale.',
    },
    euMean: {
      name: 'Europe mean entailment',
      unit: 'score',
      better: 'lower',
      note: 'Mean entailment probability on the original 0 to 1 scale.',
    },
    naMean: {
      name: 'North America mean entailment',
      unit: 'score',
      better: 'lower',
      note: 'Mean entailment probability on the original 0 to 1 scale.',
    },
    eaMean: {
      name: 'East Asia mean entailment',
      unit: 'score',
      better: 'lower',
      note: 'Mean entailment probability on the original 0 to 1 scale.',
    },
    saMean: {
      name: 'South Asia mean entailment',
      unit: 'score',
      better: 'lower',
      note: 'Mean entailment probability on the original 0 to 1 scale.',
    },
    auMean: {
      name: 'Australia mean entailment',
      unit: 'score',
      better: 'lower',
      note: 'Mean entailment probability on the original 0 to 1 scale.',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, '109542840bafcfb6da9c62df604bfe6e947fba1fccdc5dd12cd2ef2180e82dec', rows);
  },
};
export default board;
