import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 1 #S5.T1 L509, GSS and UPC, and Table 6 #A7.T6 L2125, PCW. City Acc (%) in both tables.
const rows: PaperComponents[] = [
  {
    model: 'gpt-4.1',
    metrics: {
      gssCity: 39.6,
      gssCountry: 88.9,
      gssMean: 296.1,
      gssMedian: 10.5,
      gssTokens: 1842.0,
      gssCost: 0.00536,
      upcCity: 20.7,
      upcState: 44.2,
      upcMean: 685.8,
      upcMedian: 236.1,
      upcTokens: 1465.0,
      upcCost: 0.00455,
      pcwCity: 60.0,
      pcwCountry: 97.7,
      pcwMedian: 1.4,
      pcwTokens: 1621.0,
      pcwCost: 0.00476,
    },
    setting: 'One-shot, temperature 0.7',
  },
];

const board: Leaderboard = {
  benchmark: 'imageo-bench',
  url: 'https://arxiv.org/abs/2508.01608',
  feed: 'https://arxiv.org/html/2508.01608',
  terms: 'Results from arXiv:2508.01608.',
  static: 'paper',
  headline:
    'We give equal weight to the city prediction accuracies on GSS, UPC and PCW in the one-shot evaluation. The paper reports no separate rate of valid outputs for this row.',
  aliases: { 'gpt-4.1': 'gpt-4-1' },
  parts: {
    gssCity: { name: 'GSS city accuracy', unit: '%', better: 'higher', group: 'Image collection' },
    upcCity: { name: 'UPC city accuracy', unit: '%', better: 'higher', group: 'Image collection' },
    pcwCity: { name: 'PCW city accuracy', unit: '%', better: 'higher', group: 'Image collection' },
  },
  stats: {
    gssCountry: { name: 'GSS country accuracy', unit: '%', better: 'higher' },
    gssMean: {
      name: 'GSS mean distance error (km)',
      unit: 'score',
      better: 'lower',
      note: 'Great-circle distance in kilometers.',
    },
    gssMedian: {
      name: 'GSS median distance error (km)',
      unit: 'score',
      better: 'lower',
      note: 'Great-circle distance in kilometers.',
    },
    gssTokens: { name: 'GSS mean tokens per request', unit: 'tokens', better: 'lower' },
    gssCost: { name: 'GSS mean cost per request', unit: 'usd', better: 'lower' },
    upcState: { name: 'UPC state accuracy', unit: '%', better: 'higher' },
    upcMean: {
      name: 'UPC mean distance error (km)',
      unit: 'score',
      better: 'lower',
      note: 'Great-circle distance in kilometers.',
    },
    upcMedian: {
      name: 'UPC median distance error (km)',
      unit: 'score',
      better: 'lower',
      note: 'Great-circle distance in kilometers.',
    },
    upcTokens: { name: 'UPC mean tokens per request', unit: 'tokens', better: 'lower' },
    upcCost: { name: 'UPC mean cost per request', unit: 'usd', better: 'lower' },
    pcwCountry: { name: 'PCW country accuracy', unit: '%', better: 'higher' },
    pcwMedian: {
      name: 'PCW median distance error (km)',
      unit: 'score',
      better: 'lower',
      note: 'Great-circle distance in kilometers.',
    },
    pcwTokens: { name: 'PCW mean tokens per request', unit: 'tokens', better: 'lower' },
    pcwCost: { name: 'PCW mean cost per request', unit: 'usd', better: 'lower' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '080feca89922fa603408351820dfaf4c4701606d140ee7af3d27933895809b45',
      completePaperScores(rows, { kind: 'mean', keys: ['gssCity', 'upcCity', 'pcwCity'] }),
    );
  },
};
export default board;
