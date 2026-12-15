import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// GPLSI Aitana model cards, Evaluation, Catalan, Generation Benchmarks. Each row links to its table.
const rows: PaperComponents[] = [
  {
    model: 'Salamandra-2B-Instruct',
    metrics: { abstractive: 7.61, extractive: 38.002, extreme: 2.733 },
    link: 'https://huggingface.co/gplsi/Aitana-2B-S-Instruct',
  },
  {
    model: 'Aitana-2B-S-Instruct',
    metrics: { abstractive: 9.199, extractive: 14.869, extreme: 4.209 },
    link: 'https://huggingface.co/gplsi/Aitana-2B-S-Instruct',
  },
  {
    model: 'Aitana-2B-S-Instruct-Aligned (v0.1)',
    metrics: { abstractive: 7.703, extractive: 19.876, extreme: 3.245 },
    link: 'https://huggingface.co/gplsi/Aitana-2B-SI-Instruct-Aligned',
  },
  {
    model: 'Aitana-2B-SI-Instruct-Aligned (v0.1)',
    metrics: { abstractive: 8.837, extractive: 28.16803, extreme: 3.386 },
    link: 'https://huggingface.co/gplsi/Aitana-2B-SI-Instruct-Aligned',
  },
  {
    model: 'Salamandra-7B-Instruct',
    metrics: { abstractive: 8.6, extractive: 39.1, extreme: 3.21 },
    link: 'https://huggingface.co/gplsi/Aitana-7B-S-Instruct',
  },
  {
    model: 'Aitana-7B-S-Instruct (v0.1)',
    metrics: { abstractive: 10.1, extractive: 28.37, extreme: 3.86 },
    link: 'https://huggingface.co/gplsi/Aitana-7B-S-Instruct',
  },
  {
    model: 'Salamandra-2B',
    metrics: { abstractive: 5.78, extractive: 42.89, extreme: 3.29 },
    link: 'https://huggingface.co/gplsi/Aitana-2B-S-base',
  },
  {
    model: 'Aitana-2B-S-base (1.0)',
    metrics: { abstractive: 6.52, extractive: 41.61, extreme: 3.01 },
    link: 'https://huggingface.co/gplsi/Aitana-2B-S-base',
  },
  {
    model: 'Aitana-2B-S-base (1.1)',
    metrics: { abstractive: 6.9, extractive: 42.34, extreme: 3.01 },
    link: 'https://huggingface.co/gplsi/Aitana-2B-S-base',
  },
  {
    model: 'Salamandra-7B',
    metrics: { abstractive: 8.46, extractive: 44.62, extreme: 11.02 },
    link: 'https://huggingface.co/gplsi/Aitana-7B-S-base',
  },
  {
    model: 'Aitana-7B-S-base',
    metrics: { abstractive: 11.34, extractive: 41.73, extreme: 12.44 },
    link: 'https://huggingface.co/gplsi/Aitana-7B-S-base',
  },
];

const board: Leaderboard = {
  host: 'GPLSI',
  benchmark: 'cabreu',
  url: 'https://huggingface.co/gplsi/Aitana-2B-S-Instruct',
  feed: 'https://huggingface.co/gplsi/Aitana-2B-S-Instruct/raw/main/README.md',
  terms: 'The authors publish these results in five GPLSI model cards on Hugging Face.',
  static: 'paper',
  headline:
    'We average the three BLEU scores that GPLSI reports for abstractive, extractive and extreme summaries of the same Catalan articles. Each summary type counts equally.',
  parts: {
    abstractive: { name: 'Abstractive summary', unit: 'score', better: 'higher', group: 'BLEU' },
    extractive: { name: 'Extractive summary', unit: 'score', better: 'higher', group: 'BLEU' },
    extreme: { name: 'Extreme summary', unit: 'score', better: 'higher', group: 'BLEU' },
  },
  async fetch() {
    await paperChartRows(
      'https://huggingface.co/gplsi/Aitana-2B-SI-Instruct-Aligned/raw/main/README.md',
      'f4f0f65c85ae3f9255f442d07770065f8dddbd8c68defe44fde47513583dee87',
      [],
    );
    await paperChartRows(
      'https://huggingface.co/gplsi/Aitana-7B-S-Instruct/raw/main/README.md',
      'b89cd68b68d5a061c52bbc7503202bf115cf01b6465a60f28af6163270ecf645',
      [],
    );
    await paperChartRows(
      'https://huggingface.co/gplsi/Aitana-2B-S-base/raw/main/README.md',
      'aa759ab3cc3e533ac0e9b36173d57915c533a9515b7e58d91d449740f46603c6',
      [],
    );
    await paperChartRows(
      'https://huggingface.co/gplsi/Aitana-7B-S-base/raw/main/README.md',
      '2d1a2361b4c60dee04e8154f50489fcf4d943d19871b230d920cf481eebcb38a',
      [],
    );
    return paperChartRows(
      board.feed,
      '19d4c0024ae522a2ba7aa1f833f3e9e6e71539afd0fef929b291d3932d081691',
      completePaperScores(rows, { kind: 'mean', keys: ['abstractive', 'extractive', 'extreme'] }),
    );
  },
};
export default board;
