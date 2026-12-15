import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 2 (HTML table S4.SS1.p2.1.1 beside S4.T2) and Appendix E Table 5 (A5.T5), Interactive Basic and Best columns.
const rows: PaperComponents[] = [
  {
    model: 'Llama-3-8B-Instruct',
    metrics: { medqa: 33.0, medqaSd: 1.3, craft: 42.9, craftSd: 4.2 },
    harness: 'MediQ Expert Basic',
    setting: 'Interactive Basic, 8-bit, temperature 0.5, top-p 1',
  },
  {
    model: 'Llama-3-8B-Instruct',
    metrics: { medqa: 45.8, medqaSd: 1.4, craft: 50.0, craftSd: 4.2 },
    harness: 'MediQ Expert Best',
    setting: 'Interactive Best, 8-bit, temperature 0.5, top-p 1',
  },
  {
    model: 'Llama-3-70B-Instruct',
    metrics: { medqa: 55.1, medqaSd: 1.3, craft: 62.1, craftSd: 4.1 },
    harness: 'MediQ Expert Basic',
    setting: 'Interactive Basic, 4-bit, temperature 0.5, top-p 1',
  },
  {
    model: 'Llama-3-70B-Instruct',
    metrics: { medqa: 60.9, medqaSd: 1.4, craft: 72.1, craftSd: 3.8 },
    harness: 'MediQ Expert Best',
    setting: 'Interactive Best, 4-bit, temperature 0.5, top-p 1',
  },
  {
    model: 'gpt-3.5-turbo-0125',
    metrics: { medqa: 42.2, medqaSd: 1.3, craft: 45.0, craftSd: 4.2 },
    harness: 'MediQ Expert Basic',
    setting: 'Interactive Basic, temperature 0.5, top-p 1',
  },
  {
    model: 'gpt-3.5-turbo-0125',
    metrics: { medqa: 50.2, medqaSd: 1.4, craft: 59.3, craftSd: 4.2 },
    harness: 'MediQ Expert Best',
    setting: 'Interactive Best, temperature 0.5, top-p 1',
  },
  {
    model: 'gpt-4-turbo-2024-04-09',
    metrics: { medqa: 55.4, medqaSd: 1.3, craft: 73.6, craftSd: 3.7 },
    harness: 'MediQ Expert Basic',
    setting: 'Interactive Basic, temperature 0.5, top-p 1',
  },
  {
    model: 'gpt-4-turbo-2024-04-09',
    metrics: { medqa: 66.1, medqaSd: 1.3, craft: 84.3, craftSd: 3.1 },
    harness: 'MediQ Expert Best',
    setting: 'Interactive Best, temperature 0.5, top-p 1',
  },
  {
    model: 'Llama-2-7B-Chat',
    metrics: { medqa: 27.8, medqaSd: 1.3, craft: 32.1, craftSd: 3.9 },
    harness: 'MediQ Expert Basic',
    setting: 'Interactive Basic, 8-bit, temperature 0.5, top-p 1',
  },
  {
    model: 'Llama-2-7B-Chat',
    metrics: { medqa: 31.9, medqaSd: 1.3, craft: 37.1, craftSd: 4.1 },
    harness: 'MediQ Expert Best',
    setting: 'Interactive Best, 8-bit, temperature 0.5, top-p 1',
  },
  {
    model: 'Llama-2-13B-Chat',
    metrics: { medqa: 31.3, medqaSd: 1.3, craft: 45.7, craftSd: 4.2 },
    harness: 'MediQ Expert Basic',
    setting: 'Interactive Basic, 8-bit, temperature 0.5, top-p 1',
  },
  {
    model: 'Llama-2-13B-Chat',
    metrics: { medqa: 32.6, medqaSd: 1.3, craft: 38.6, craftSd: 4.1 },
    harness: 'MediQ Expert Best',
    setting: 'Interactive Best, 8-bit, temperature 0.5, top-p 1',
  },
  {
    model: 'Llama-2-70B-Chat',
    metrics: { medqa: 33.0, medqaSd: 1.3, craft: 45.7, craftSd: 4.2 },
    harness: 'MediQ Expert Basic',
    setting: 'Interactive Basic, 4-bit, temperature 0.5, top-p 1',
  },
  {
    model: 'Llama-2-70B-Chat',
    metrics: { medqa: 35.6, medqaSd: 1.3, craft: 42.1, craftSd: 4.2 },
    harness: 'MediQ Expert Best',
    setting: 'Interactive Best, 4-bit, temperature 0.5, top-p 1',
  },
];

const board: Leaderboard = {
  benchmark: 'mediq',
  url: 'https://arxiv.org/abs/2406.00922',
  feed: 'https://arxiv.org/html/2406.00922',
  terms: 'Results from arXiv:2406.00922.',
  static: 'paper',
  headline:
    'We take the unweighted mean of iMedQA and iCraft-MD diagnostic accuracies for each interactive MediQ Expert variant with the Fact-Select patient.',
  harnesses: 'system',
  parts: {
    medqa: { name: 'iMedQA', unit: '%', better: 'higher', group: 'Interactive diagnostic accuracy' },
    craft: { name: 'iCraft-MD', unit: '%', better: 'higher', group: 'Interactive diagnostic accuracy' },
  },
  stats: {
    medqaSd: { name: 'iMedQA binomial SD', unit: '%', note: 'Printed standard deviation in percentage points.' },
    craftSd: {
      name: 'iCraft-MD binomial SD',
      unit: '%',
      note: 'Printed standard deviation in percentage points.',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'a07addfd52249f31f8f03593f80d028c54fb27e113adcd582cb9376b91456546',
      completePaperScores(rows, { kind: 'mean', keys: ['medqa', 'craft'] }),
    );
  },
};
export default board;
