import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 3, p. 5, PER in both test columns. Table 1 and §§5.1–5.3 p. 4, §6.2 p. 5.
const rows: PaperComponents[] = [
  {
    model: 'Whisper-base',
    metrics: {
      clean: 36.97,
      cleanWer: 4.5,
      cleanWerC: 6.82,
      cleanWerPC: 11.23,
      other: 40.27,
      otherWer: 11.23,
      otherWerC: 13.57,
      otherWerPC: 17.82,
    },
    params: 0.074,
  },
  {
    model: 'LibriSpeech-PC Base Cascade',
    metrics: {
      clean: 38.38,
      cleanWer: 2.6,
      cleanWerC: 4.83,
      cleanWerPC: 26.36,
      other: 38.6,
      otherWer: 5.79,
      otherWerC: 7.99,
      otherWerPC: 29.96,
    },
    setting: 'Conformer ASR + BERT punctuation and capitalization',
    params: 0.224,
  },
  {
    model: 'LibriSpeech-PC Tuned Cascade',
    metrics: {
      clean: 36.6,
      cleanWer: 2.86,
      cleanWerC: 5.09,
      cleanWerPC: 9.45,
      other: 37.42,
      otherWer: 6.26,
      otherWerC: 8.66,
      otherWerPC: 12.9,
    },
    setting: 'Conformer ASR + BERT punctuation and capitalization',
    params: 0.224,
  },
  {
    model: 'LibriSpeech-PC E2E Conformer',
    metrics: {
      clean: 29.48,
      cleanWer: 2.83,
      cleanWerC: 4.72,
      cleanWerPC: 8.11,
      other: 27.37,
      otherWer: 5.65,
      otherWerC: 7.57,
      otherWerPC: 10.48,
    },
    setting: 'No external LM',
    params: 0.115,
  },
  {
    model: 'LibriSpeech-PC E2E Conformer',
    metrics: {
      clean: 29.27,
      cleanWer: 2.22,
      cleanWerC: 4.13,
      cleanWerPC: 7.66,
      other: 28.44,
      otherWer: 4.69,
      otherWerC: 6.65,
      otherWerPC: 9.8,
    },
    setting: 'LS LM (7-gram)',
    params: 0.115,
  },
  {
    model: 'LibriSpeech-PC E2E Conformer',
    metrics: {
      clean: 32.4,
      cleanWer: 2.24,
      cleanWerC: 4.04,
      cleanWerPC: 8.0,
      other: 31.78,
      otherWer: 4.71,
      otherWerC: 6.54,
      otherWerPC: 10.36,
    },
    setting: 'CC LM (7-gram)',
    params: 0.115,
  },
  {
    model: 'LibriSpeech-PC E2E Conformer',
    metrics: {
      clean: 29.24,
      cleanWer: 2.22,
      cleanWerC: 4.05,
      cleanWerPC: 7.66,
      other: 27.67,
      otherWer: 4.67,
      otherWerC: 6.55,
      otherWerPC: 9.8,
    },
    setting: 'LS+CC LM (equal-weight 7-gram mixture)',
    params: 0.115,
  },
];

const board: Leaderboard = {
  benchmark: 'librispeech-pc',
  url: 'https://arxiv.org/abs/2310.02943',
  feed: 'https://arxiv.org/pdf/2310.02943',
  terms: 'Results from arXiv:2310.02943.',
  static: 'paper',
  headline:
    'We average the reported punctuation error rates for test-clean and test-other with equal weight per test set, keeping each system and language model setting separate.',
  parts: {
    clean: { name: 'Test-clean PER', unit: '%', better: 'lower' },
    other: { name: 'Test-other PER', unit: '%', better: 'lower' },
  },
  stats: {
    cleanWer: { name: 'Test-clean WER', unit: '%', better: 'lower' },
    cleanWerC: { name: 'Test-clean WER C', unit: '%', better: 'lower' },
    cleanWerPC: { name: 'Test-clean WER PC', unit: '%', better: 'lower' },
    otherWer: { name: 'Test-other WER', unit: '%', better: 'lower' },
    otherWerC: { name: 'Test-other WER C', unit: '%', better: 'lower' },
    otherWerPC: { name: 'Test-other WER PC', unit: '%', better: 'lower' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'df3aff4f8c1dc3cd4f394a1634882754fb749b7c764c524237dbf4886f6fd24b',
      completePaperScores(rows, { kind: 'mean', keys: ['clean', 'other'] }),
    );
  },
};
export default board;
