import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// PDF p. 5 Table 2, PC and FC column pairs. Page 4 Table 1 and metric definition, pp. 4–5 §3.2.
const rows: PaperComponents[] = [
  {
    model: 'GPT-3.5-Turbo (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 93.7, medium: 94.2, hard: 55.4, easyPartial: 97.3, mediumPartial: 97.4, hardPartial: 77.9 },
    setting: 'With knowledge, Zero-shot, temperature 0.1',
  },
  {
    model: 'GPT-3.5-Turbo (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 57.1, medium: 60.6, hard: 24.8, easyPartial: 81.3, mediumPartial: 83.3, hardPartial: 57.2 },
    setting: 'Without knowledge, Zero-shot, temperature 0.1',
  },
  {
    model: 'GPT-3.5-Turbo (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 93.2, medium: 93.5, hard: 54.0, easyPartial: 97.8, mediumPartial: 97.6, hardPartial: 78.8 },
    setting: 'With knowledge, Few-shot, 5 examples, temperature 0.1',
  },
  {
    model: 'GPT-3.5-Turbo (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 60.8, medium: 63.3, hard: 25.3, easyPartial: 83.7, mediumPartial: 84.7, hardPartial: 56.8 },
    setting: 'Without knowledge, Few-shot, 5 examples, temperature 0.1',
  },
  {
    model: 'GPT-3.5-Turbo (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 86.5, medium: 88.9, hard: 56.3, easyPartial: 94.6, mediumPartial: 95.0, hardPartial: 77.9 },
    setting: 'With knowledge, CoT, 5 examples, temperature 0.1',
  },
  {
    model: 'GPT-3.5-Turbo (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 44.0, medium: 48.5, hard: 27.0, easyPartial: 74.0, mediumPartial: 76.4, hardPartial: 55.7 },
    setting: 'Without knowledge, CoT, 5 examples, temperature 0.1',
  },
  {
    model: 'GPT-3.5-Turbo (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 89.8, medium: 91.2, hard: 57.4, easyPartial: 95.9, mediumPartial: 96.6, hardPartial: 78.7 },
    setting: 'With knowledge, CoT+SC, 5 examples, 5 samples at temperature 0.7',
  },
  {
    model: 'GPT-3.5-Turbo (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 45.8, medium: 49.1, hard: 28.4, easyPartial: 75.2, mediumPartial: 77.3, hardPartial: 56.7 },
    setting: 'Without knowledge, CoT+SC, 5 examples, 5 samples at temperature 0.7',
  },
  {
    model: 'GPT-3.5-Turbo (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 68.9, medium: 68.6, hard: 43.5, easyPartial: 86.0, mediumPartial: 86.3, hardPartial: 69.6 },
    setting: 'With knowledge, LtM, 5 examples, temperature 0.1',
  },
  {
    model: 'GPT-3.5-Turbo (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 47.3, medium: 48.2, hard: 19.2, easyPartial: 75.6, mediumPartial: 76.6, hardPartial: 51.1 },
    setting: 'Without knowledge, LtM, 5 examples, temperature 0.1',
  },
  {
    model: 'GPT-3.5-Turbo (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 81.6, medium: 80.4, hard: 44.5, easyPartial: 91.9, mediumPartial: 91.2, hardPartial: 70.5 },
    setting: 'With knowledge, Staged Prompting, temperature 0.1',
  },
  {
    model: 'GPT-3.5-Turbo (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 34.3, medium: 38.3, hard: 15.8, easyPartial: 64.3, mediumPartial: 67.4, hardPartial: 47.9 },
    setting: 'Without knowledge, Staged Prompting, temperature 0.1',
  },
  {
    model: 'GPT-3.5-Turbo (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 96.1, medium: 96.2, hard: 64.6, easyPartial: 98.6, mediumPartial: 98.7, hardPartial: 83.9 },
    setting: 'With knowledge, Verify-All, temperature 0.1',
  },
  {
    model: 'GPT-3.5-Turbo (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 62.3, medium: 66.9, hard: 29.8, easyPartial: 84.5, mediumPartial: 86.1, hardPartial: 59.7 },
    setting: 'Without knowledge, Verify-All, temperature 0.1',
  },
  {
    model: 'GPT-4 (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 98.8, medium: 95.6, hard: 94.2, easyPartial: 99.1, mediumPartial: 96.3, hardPartial: 95.4 },
    setting: 'With knowledge, Staged Prompting, temperature 0.1',
  },
  {
    model: 'GPT-4 (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 70.7, medium: 74.0, hard: 32.4, easyPartial: 75.4, mediumPartial: 78.8, hardPartial: 52.3 },
    setting: 'Without knowledge, Staged Prompting, temperature 0.1',
  },
  {
    model: 'GPT-4 (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 98.1, medium: 95.7, hard: 90.5, easyPartial: 98.1, mediumPartial: 95.7, hardPartial: 92.8 },
    setting: 'With knowledge, Verify-All, temperature 0.1',
  },
  {
    model: 'GPT-4 (Knowledge Crosswords, snapshot unspecified)',
    metrics: { easy: 83.4, medium: 85.5, hard: 38.6, easyPartial: 88.0, mediumPartial: 89.5, hardPartial: 59.5 },
    setting: 'Without knowledge, Verify-All, temperature 0.1',
  },
];

const board: Leaderboard = {
  benchmark: 'knowledge-crosswords',
  url: 'https://arxiv.org/abs/2310.01290',
  feed: 'https://arxiv.org/pdf/2310.01290',
  terms: 'Results from arXiv:2310.01290.',
  static: 'paper',
  headline:
    'We average full-credit accuracy equally across easy, medium and hard problems within each method and knowledge condition. A problem earns full credit only when every blank is correct.',
  parts: {
    easy: { name: 'Easy full credit', unit: '%', better: 'higher', group: 'Full credit' },
    medium: { name: 'Medium full credit', unit: '%', better: 'higher', group: 'Full credit' },
    hard: { name: 'Hard full credit', unit: '%', better: 'higher', group: 'Full credit' },
    easyPartial: { name: 'Easy partial credit', unit: '%', better: 'higher', group: 'Partial credit' },
    mediumPartial: { name: 'Medium partial credit', unit: '%', better: 'higher', group: 'Partial credit' },
    hardPartial: { name: 'Hard partial credit', unit: '%', better: 'higher', group: 'Partial credit' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '6175f80a8dbcf12d0e1136a2267fcc2fa54b67a7444cb3019961f35ec19e052a',
      completePaperScores(rows, { kind: 'mean', keys: ['easy', 'medium', 'hard'] }),
    );
  },
};
export default board;
