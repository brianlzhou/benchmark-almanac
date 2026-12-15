import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// HTML §3.3 Final Score, §4 Table 1 (S4.T1), §§5.1–5.2 Table 3 (S5.T3) and §5.5 Table 5 (S5.T5).
const rows: PaperComponents[] = [
  {
    model: 'RadFM',
    metrics: {
      ctRate: 4.4,
      ctRateBleu2: 4.1,
      ctRateRougeL: 12.0,
      ctRateBertScore: 80.6,
      ctRateRadGraph: 2.3,
      ctRateRatescore: 40.7,
      ctRateGreen: 3.2,
      merlin: 1.0,
      merlinBleu2: 3.0,
      merlinRougeL: 9.7,
      merlinBertScore: 80.0,
      merlinRadGraph: 2.2,
      merlinRatescore: 36.1,
      merlinGreen: 1.3,
    },
    setting: 'Qwen3-Max evaluation',
  },
  {
    model: 'Hulu-Med',
    metrics: {
      ctRate: 12.2,
      ctRateBleu2: 11.5,
      ctRateRougeL: 20.0,
      ctRateBertScore: 84.2,
      ctRateRadGraph: 9.5,
      ctRateRatescore: 49.8,
      ctRateGreen: 15.3,
      merlin: 4.8,
      merlinBleu2: 2.0,
      merlinRougeL: 12.0,
      merlinBertScore: 81.8,
      merlinRadGraph: 4.5,
      merlinRatescore: 41.0,
      merlinGreen: 9.1,
    },
    setting: 'Qwen3-Max evaluation',
  },
];

const board: Leaderboard = {
  benchmark: 'ct-finebench',
  url: 'https://arxiv.org/abs/2604.24001',
  feed: 'https://arxiv.org/html/2604.24001',
  terms: 'Results from arXiv:2604.24001.',
  static: 'paper',
  headline:
    'We average the CT-FineBench scores for the CT-RATE and Merlin test sets equally, using the main Qwen3-Max evaluation.',
  parts: {
    ctRate: { name: 'CT-RATE', unit: 'score', better: 'higher', group: 'Dataset' },
    merlin: { name: 'Merlin', unit: 'score', better: 'higher', group: 'Dataset' },
  },
  stats: {
    ctRateBleu2: {
      name: 'CT-RATE · BLEU-2',
      unit: 'score',
      better: 'higher',
      note: 'The comparison metric uses the scale printed in Table 3.',
    },
    ctRateRougeL: {
      name: 'CT-RATE · ROUGE-L',
      unit: 'score',
      better: 'higher',
      note: 'The comparison metric uses the scale printed in Table 3.',
    },
    ctRateBertScore: {
      name: 'CT-RATE · BERTScore',
      unit: 'score',
      better: 'higher',
      note: 'The comparison metric uses the scale printed in Table 3.',
    },
    ctRateRadGraph: {
      name: 'CT-RATE · RadGraph',
      unit: 'score',
      better: 'higher',
      note: 'The comparison metric uses the scale printed in Table 3.',
    },
    ctRateRatescore: {
      name: 'CT-RATE · RaTEScore',
      unit: 'score',
      better: 'higher',
      note: 'The comparison metric uses the scale printed in Table 3.',
    },
    ctRateGreen: {
      name: 'CT-RATE · GREEN',
      unit: 'score',
      better: 'higher',
      note: 'The comparison metric uses the scale printed in Table 3.',
    },
    merlinBleu2: {
      name: 'Merlin · BLEU-2',
      unit: 'score',
      better: 'higher',
      note: 'The comparison metric uses the scale printed in Table 3.',
    },
    merlinRougeL: {
      name: 'Merlin · ROUGE-L',
      unit: 'score',
      better: 'higher',
      note: 'The comparison metric uses the scale printed in Table 3.',
    },
    merlinBertScore: {
      name: 'Merlin · BERTScore',
      unit: 'score',
      better: 'higher',
      note: 'The comparison metric uses the scale printed in Table 3.',
    },
    merlinRadGraph: {
      name: 'Merlin · RadGraph',
      unit: 'score',
      better: 'higher',
      note: 'The comparison metric uses the scale printed in Table 3.',
    },
    merlinRatescore: {
      name: 'Merlin · RaTEScore',
      unit: 'score',
      better: 'higher',
      note: 'The comparison metric uses the scale printed in Table 3.',
    },
    merlinGreen: {
      name: 'Merlin · GREEN',
      unit: 'score',
      better: 'higher',
      note: 'The comparison metric uses the scale printed in Table 3.',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '3031e44df6e89f1437c12863181a2d1fafbfbc99d75305ba748c6e515d1df21e',
      completePaperScores(rows, { kind: 'mean', keys: ['ctRate', 'merlin'] }),
    );
  },
};
export default board;
