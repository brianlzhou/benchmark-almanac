import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 5, "Baseline system results on the 1,398-record stratified test subset", Section 5.2 Results, page 9 of the arXiv PDF
const rows: LeaderboardRow[] = [
  { model: 'Microsoft Presidio', score: 13.85, metrics: { precision: 15.22, recall: 12.71 } },
  { model: 'spaCy en_core_web_lg', score: 8.73, metrics: { precision: 6.36, recall: 13.95 } },
  { model: 'SpanMarker mBERT', score: 8.23, metrics: { precision: 14.77, recall: 5.7 } },
  { model: 'SpanMarker BERT', score: 8.77, metrics: { precision: 17.23, recall: 5.88 } },
  { model: 'BERT-base NER', score: 6.57, metrics: { precision: 7.91, recall: 5.62 } },
  { model: 'XLM-RoBERTa NER', score: 4.94, metrics: { precision: 5.08, recall: 4.82 } },
  { model: 'Piiranha DeBERTa', score: 4.63, metrics: { precision: 6.04, recall: 3.75 } },
  { model: 'XtremeDistil FiNER', score: 4.13, metrics: { precision: 69.9, recall: 2.13 } },
];

const board: Leaderboard = {
  benchmark: 'piibench',
  url: 'https://arxiv.org/abs/2604.15776',
  feed: 'https://arxiv.org/pdf/2604.15776',
  terms: 'Results from arXiv:2604.15776.',
  static: 'paper',
  headline:
    'The authors evaluate eight systems on the same stratified sample of 1,398 records with 3,383 entity mentions. The table shows percentages.',
  stats: {
    precision: {
      name: 'Precision',
      unit: '%',
      better: 'higher',
      note: 'Span-level seqeval precision, exact span and type match.',
    },
    recall: {
      name: 'Recall',
      unit: '%',
      better: 'higher',
      note: 'Span-level seqeval recall, exact span and type match.',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, '4ec4b4c9c99d06e49a3c548021cfab0ac629f4861d4229b051aae4707f739279', rows);
  },
};
export default board;
