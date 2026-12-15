import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// PDF Figure 2(a–b), p. 5. §§3–4, pp. 3–4. Appendix C, pp. 14–15.
const rows: PaperComponents[] = [
  {
    model: 'Gemini 3 Pro Preview (OLA, snapshot unspecified)',
    setting: 'Implicit language, temperature 0.7, top-p 0.9',
    metrics: {
      simple: 60.9,
      complex: 68,
      simpleEnglish: 21.7,
      simpleKorean: 100,
      complexEnglish: 41.3,
      complexKorean: 92.4,
    },
    link: 'https://arxiv.org/pdf/2601.03589#page=5',
  },
  {
    model: 'gpt-5.1-2025-11-13',
    setting: 'Implicit language, temperature 0.7, top-p 0.9',
    metrics: {
      simple: 62.2,
      complex: 65.8,
      simpleEnglish: 24.4,
      simpleKorean: 100,
      complexEnglish: 37.5,
      complexKorean: 92.1,
    },
    link: 'https://arxiv.org/pdf/2601.03589#page=5',
  },
  {
    model: 'EXAONE 4.0.1 32B',
    setting: 'Implicit language, temperature 0.7, top-p 0.9',
    metrics: {
      simple: 76.2,
      complex: 57.9,
      simpleEnglish: 52.3,
      simpleKorean: 100,
      complexEnglish: 25.5,
      complexKorean: 78.4,
    },
    params: 32,
    open: true,
    link: 'https://arxiv.org/pdf/2601.03589#page=5',
  },
  {
    model: 'Qwen2.5-32B-Instruct',
    setting: 'Implicit language, temperature 0.7, top-p 0.9',
    metrics: {
      simple: 85.8,
      complex: 66,
      simpleEnglish: 75.2,
      simpleKorean: 96.5,
      complexEnglish: 44.5,
      complexKorean: 85,
    },
    params: 32,
    open: true,
    link: 'https://arxiv.org/pdf/2601.03589#page=5',
  },
  {
    model: 'Olmo-3.1-32B-Instruct-DPO',
    setting: 'Implicit language, temperature 0.7, top-p 0.9',
    metrics: {
      simple: 83,
      complex: 63.9,
      simpleEnglish: 66.3,
      simpleKorean: 99.7,
      complexEnglish: 52.8,
      complexKorean: 73.5,
    },
    params: 32,
    open: true,
    link: 'https://arxiv.org/pdf/2601.03589#page=5',
  },
];

const board: Leaderboard = {
  benchmark: 'ola-code-switching',
  url: 'https://arxiv.org/abs/2601.03589',
  feed: 'https://arxiv.org/pdf/2601.03589',
  terms: 'Results from arXiv:2601.03589.',
  static: 'paper',
  headline:
    'We average the Simple and Complex response-level pass rates equally for Korean-English code-switching without an explicit language instruction.',
  parts: {
    simple: { name: 'Simple', unit: '%', better: 'higher', group: 'Setting' },
    complex: { name: 'Complex', unit: '%', better: 'higher', group: 'Setting' },
    simpleEnglish: { name: 'Simple English', unit: '%', better: 'higher', group: 'Expected language' },
    simpleKorean: { name: 'Simple Korean', unit: '%', better: 'higher', group: 'Expected language' },
    complexEnglish: { name: 'Complex English', unit: '%', better: 'higher', group: 'Expected language' },
    complexKorean: { name: 'Complex Korean', unit: '%', better: 'higher', group: 'Expected language' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'cc9f8e4899c0f3caae5792aba9e075dcad84e3344c1bfcbd8ef58b805f6fd480',
      completePaperScores(rows, { kind: 'mean', keys: ['simple', 'complex'] }),
    );
  },
};
export default board;
