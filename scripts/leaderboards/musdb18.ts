import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// MARBLE, PDF p. 6 Source Separation and p. 8 Table 4, MUSDB source separation columns.
const rows: PaperComponents[] = [
  {
    model: 'MARBLE · MAP-Music2Vec',
    metrics: { vocals: 5.5, drums: 5.5, bass: 4.1, other: 3.0 },
    setting: 'MUSDB18 · MDX-based separation head',
  },
  {
    model: 'MARBLE · MAP-MERT-v0-95M',
    metrics: { vocals: 5.6, drums: 5.6, bass: 4.0, other: 3.0 },
    setting: 'MUSDB18 · MDX-based separation head',
  },
  {
    model: 'MARBLE · MAP-MERT-v0-95M-public',
    metrics: { vocals: 5.5, drums: 5.5, bass: 3.7, other: 3.0 },
    setting: 'MUSDB18 · MDX-based separation head',
  },
  {
    model: 'MARBLE · MAP-MERT-v1-95M',
    metrics: { vocals: 5.5, drums: 5.5, bass: 3.8, other: 3.1 },
    setting: 'MUSDB18 · MDX-based separation head',
  },
  {
    model: 'MARBLE · MAP-MERT-v1-330M',
    metrics: { vocals: 5.3, drums: 5.6, bass: 3.6, other: 3.0 },
    setting: 'MUSDB18 · MDX-based separation head',
  },
];

const board: Leaderboard = {
  benchmark: 'musdb18',
  url: 'https://arxiv.org/abs/2306.10548',
  feed: 'https://arxiv.org/pdf/2306.10548',
  terms: 'Results from arXiv:2306.10548.',
  static: 'paper',
  headline:
    'We average MARBLE’s mean source-to-distortion ratio in dB across vocals, drums, bass and other on the 50-track MUSDB18 test set.',
  parts: {
    vocals: { name: 'Vocals (dB)', unit: 'score', better: 'higher' },
    drums: { name: 'Drums (dB)', unit: 'score', better: 'higher' },
    bass: { name: 'Bass (dB)', unit: 'score', better: 'higher' },
    other: { name: 'Other (dB)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'b89593b94aa22b490568f865244ba794169f43eb90d3f6cf415458265a225072',
      completePaperScores(rows, { kind: 'mean', keys: ['vocals', 'drums', 'bass', 'other'] }),
    );
  },
};
export default board;
