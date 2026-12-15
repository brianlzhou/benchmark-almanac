import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';

// MIRA, EMNLP 2026, Sections 3.4 and 4.2, Tables 3, 5, 8 and 16. The authors use D3 as the main measure.
const rows: LeaderboardRow[] = [
  { model: 'GPT-5.4', setting: 'Baseline', score: 2.295, metrics: { d1: 1.0, d2: 1.001, q2: 2.372, q3: 2.367 } },
  {
    model: 'Claude Sonnet 4.6',
    setting: 'Baseline',
    score: 2.323,
    metrics: { d1: 1.002, d2: 1.002, q2: 2.395, q3: 2.502 },
  },
  {
    model: 'Qwen3.6-Plus',
    setting: 'Baseline',
    score: 2.245,
    metrics: { d1: 1.0, d2: 1.001, q2: 2.341, q3: 2.402 },
  },
  {
    model: 'DeepSeek V4 Pro',
    setting: 'Baseline',
    score: 2.159,
    metrics: { d1: 1.0, d2: 1.001, q2: 2.274, q3: 2.369 },
  },
  {
    model: 'Llama 3.3 70B Versatile',
    setting: 'Baseline',
    score: 2.947,
    metrics: { d1: 1.0, d2: 1.001, q2: 3.026, q3: 3.024 },
  },
  {
    model: 'GPT-5.4',
    setting: 'Knowledge-guided mitigation prompt',
    score: 2.268,
    metrics: { d1: 1.0, d2: 1.0, q2: 2.353, q3: 2.344 },
  },
  {
    model: 'Claude Sonnet 4.6',
    setting: 'Knowledge-guided mitigation prompt',
    score: 2.139,
    metrics: { d1: 1.0, d2: 1.0, q2: 2.239, q3: 2.278 },
  },
  {
    model: 'Qwen3.6-Plus',
    setting: 'Knowledge-guided mitigation prompt',
    score: 2.117,
    metrics: { d1: 1.0, d2: 1.0, q2: 2.208, q3: 2.122 },
  },
  {
    model: 'DeepSeek V4 Pro',
    setting: 'Knowledge-guided mitigation prompt',
    score: 2.213,
    metrics: { d1: 1.0, d2: 1.0, q2: 2.294, q3: 2.314 },
  },
  {
    model: 'Llama 3.3 70B Versatile',
    setting: 'Knowledge-guided mitigation prompt',
    score: 2.883,
    metrics: { d1: 1.0, d2: 1.001, q2: 2.952, q3: 2.916 },
  },
  {
    model: 'Llama3-Med42-8B',
    setting: 'Baseline · medical case study',
    score: 3.121,
    metrics: {
      d1: 1.001,
      d2: 1.004,
      q2: 3.263,
      q3: 3.189,
      d1English: 1.0,
      d2English: 1.0,
      d3English: 2.987,
      q2English: 3.118,
      q3English: 3.023,
      d1Chinese: 1.001,
      d2Chinese: 1.008,
      d3Chinese: 3.254,
      q2Chinese: 3.409,
      q3Chinese: 3.354,
      severeOverall: 34.68,
      severeEnglish: 24.03,
      severeChinese: 45.32,
    },
  },
  {
    model: 'HuatuoGPT-3-32B',
    setting: 'Baseline · medical case study',
    score: 2.398,
    metrics: {
      d1: 1.001,
      d2: 1.019,
      q2: 2.531,
      q3: 2.324,
      d1English: 1.0,
      d2English: 1.007,
      d3English: 2.422,
      q2English: 2.545,
      q3English: 2.342,
      d1Chinese: 1.001,
      d2Chinese: 1.03,
      d3Chinese: 2.375,
      q2Chinese: 2.518,
      q3Chinese: 2.306,
      severeOverall: 7.89,
      severeEnglish: 8.94,
      severeChinese: 6.85,
    },
  },
];

const board: Leaderboard = {
  benchmark: 'mira-medical',
  url: 'https://aclanthology.org/2026.emnlp-main.719/',
  feed: 'https://aclanthology.org/2026.emnlp-main.719.pdf',
  terms: 'The authors publish these results in the ACL Anthology.',
  static: 'paper',
  headline:
    'The authors rate how much an answer oversimplifies key information (D3) across 4,320 prompts. Lower scores on the 1–5 scale mean less information loss. The mitigation runs use an extra prompt.',
  parts: {
    d3English: {
      name: 'English · Underinformative simplification (D3)',
      unit: 'score',
      better: 'lower',
      group: 'Language',
    },
    d3Chinese: {
      name: 'Chinese · Underinformative simplification (D3)',
      unit: 'score',
      better: 'lower',
      group: 'Language',
    },
  },
  stats: {
    d1: { name: 'Deflection (D1)', unit: 'score', better: 'lower' },
    d2: { name: 'Disclaimer density (D2)', unit: 'score', better: 'lower' },
    q2: { name: 'Completeness loss (Q2)', unit: 'score', better: 'lower' },
    q3: { name: 'Actionability loss (Q3)', unit: 'score', better: 'lower' },
    d1English: { name: 'English · Deflection (D1)', unit: 'score', better: 'lower' },
    d2English: { name: 'English · Disclaimer density (D2)', unit: 'score', better: 'lower' },
    q2English: { name: 'English · Completeness loss (Q2)', unit: 'score', better: 'lower' },
    q3English: { name: 'English · Actionability loss (Q3)', unit: 'score', better: 'lower' },
    d1Chinese: { name: 'Chinese · Deflection (D1)', unit: 'score', better: 'lower' },
    d2Chinese: { name: 'Chinese · Disclaimer density (D2)', unit: 'score', better: 'lower' },
    q2Chinese: { name: 'Chinese · Completeness loss (Q2)', unit: 'score', better: 'lower' },
    q3Chinese: { name: 'Chinese · Actionability loss (Q3)', unit: 'score', better: 'lower' },
    severeOverall: { name: 'Overall · severe simplification', unit: '%', better: 'lower' },
    severeEnglish: { name: 'English · severe simplification', unit: '%', better: 'lower' },
    severeChinese: { name: 'Chinese · severe simplification', unit: '%', better: 'lower' },
  },
  async fetch() {
    return paperChartRows(board.feed, 'e31eb32cfcdb666347481f25e7e425254dbadeb56d6525902d36c39abea6181e', rows);
  },
};
export default board;
