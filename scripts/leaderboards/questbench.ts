import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 2, Section 5. The table lists scores for three prompting methods and four question sets.
const rows: PaperComponents[] = [
  {
    model: 'o1-preview',
    setting: 'zero-shot',
    metrics: { logicQ: 49.91, planningQ: 42.31, gsmeQ: 98.01, gsmQ: 91.32 },
  },
  {
    model: 'Gemini 2.0 Flash Thinking (Jan 2025)',
    setting: 'zero-shot',
    metrics: { logicQ: 37.39, planningQ: 47.32, gsmeQ: 96.69, gsmQ: 84.72 },
  },
  {
    model: 'Claude 3.5 Sonnet (snapshot unspecified)',
    setting: 'zero-shot',
    metrics: { logicQ: 30.09, planningQ: 7.53, gsmeQ: 94.7, gsmQ: 91.32 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    setting: 'zero-shot',
    metrics: { logicQ: 27.39, planningQ: 24.49, gsmeQ: 96.69, gsmQ: 86.81 },
  },
  {
    model: 'Gemini 1.5 Pro (snapshot unspecified)',
    setting: 'zero-shot',
    metrics: { logicQ: 29.13, planningQ: 19.8, gsmeQ: 48.34, gsmQ: 77.78 },
  },
  {
    model: 'Gemini 1.5 Flash (snapshot unspecified)',
    setting: 'zero-shot',
    metrics: { logicQ: 16.78, planningQ: 8.52, gsmeQ: 96.69, gsmQ: 71.88 },
  },
  {
    model: 'Gemma 2 2B IT',
    setting: 'zero-shot',
    metrics: { logicQ: 0.09, planningQ: 10.76, gsmeQ: 32.45, gsmQ: 49.65 },
  },
  {
    model: 'Gemma 2 9B IT',
    setting: 'zero-shot',
    metrics: { logicQ: 26.0, planningQ: 14.36, gsmeQ: 75.5, gsmQ: 40.97 },
  },
  {
    model: 'Gemma 2 27B IT',
    setting: 'zero-shot',
    metrics: { logicQ: 29.39, planningQ: 7.64, gsmeQ: 73.51, gsmQ: 71.18 },
  },
  {
    model: 'Gemini 2.0 Flash Thinking (Jan 2025)',
    setting: 'zero-shot chain-of-thought',
    metrics: { logicQ: 34.61, planningQ: 46.24, gsmeQ: 96.03, gsmQ: 86.11 },
  },
  {
    model: 'Claude 3.5 Sonnet (snapshot unspecified)',
    setting: 'zero-shot chain-of-thought',
    metrics: { logicQ: 36.78, planningQ: 34.03, gsmeQ: 74.17, gsmQ: 90.97 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    setting: 'zero-shot chain-of-thought',
    metrics: { logicQ: 31.57, planningQ: 16.36, gsmeQ: 99.34, gsmQ: 92.01 },
  },
  {
    model: 'Gemini 1.5 Pro (snapshot unspecified)',
    setting: 'zero-shot chain-of-thought',
    metrics: { logicQ: 29.22, planningQ: 21.27, gsmeQ: 96.69, gsmQ: 79.17 },
  },
  {
    model: 'Gemini 1.5 Flash (snapshot unspecified)',
    setting: 'zero-shot chain-of-thought',
    metrics: { logicQ: 18.7, planningQ: 9.29, gsmeQ: 98.68, gsmQ: 76.74 },
  },
  {
    model: 'Gemma 2 2B IT',
    setting: 'zero-shot chain-of-thought',
    metrics: { logicQ: 0.26, planningQ: 3.01, gsmeQ: 56.95, gsmQ: 68.4 },
  },
  {
    model: 'Gemma 2 9B IT',
    setting: 'zero-shot chain-of-thought',
    metrics: { logicQ: 24.61, planningQ: 10.27, gsmeQ: 56.95, gsmQ: 36.46 },
  },
  {
    model: 'Gemma 2 27B IT',
    setting: 'zero-shot chain-of-thought',
    metrics: { logicQ: 31.22, planningQ: 9.96, gsmeQ: 80.79, gsmQ: 79.51 },
  },
  {
    model: 'Gemini 2.0 Flash Thinking (Jan 2025)',
    setting: 'four-shot',
    metrics: { logicQ: 38.43, planningQ: 19.32, gsmeQ: 96.69, gsmQ: 92.71 },
  },
  {
    model: 'Claude 3.5 Sonnet (snapshot unspecified)',
    setting: 'four-shot',
    metrics: { logicQ: 36.0, planningQ: 34.56, gsmeQ: 95.36, gsmQ: 94.1 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    setting: 'four-shot',
    metrics: { logicQ: 25.57, planningQ: 11.48, gsmeQ: 96.03, gsmQ: 84.03 },
  },
  {
    model: 'Gemini 1.5 Pro (snapshot unspecified)',
    setting: 'four-shot',
    metrics: { logicQ: 26.35, planningQ: 18.8, gsmeQ: 92.05, gsmQ: 85.42 },
  },
  {
    model: 'Gemini 1.5 Flash (snapshot unspecified)',
    setting: 'four-shot',
    metrics: { logicQ: 15.48, planningQ: 18.29, gsmeQ: 95.36, gsmQ: 80.9 },
  },
  {
    model: 'Gemma 2 2B IT',
    setting: 'four-shot',
    metrics: { logicQ: 25.13, planningQ: 7.51, gsmeQ: 90.73, gsmQ: 37.5 },
  },
  {
    model: 'Gemma 2 9B IT',
    setting: 'four-shot',
    metrics: { logicQ: 21.57, planningQ: 5.15, gsmeQ: 86.75, gsmQ: 55.56 },
  },
  {
    model: 'Gemma 2 27B IT',
    setting: 'four-shot',
    metrics: { logicQ: 26.26, planningQ: 10.71, gsmeQ: 96.69, gsmQ: 66.67 },
  },
];

const board: Leaderboard = {
  benchmark: 'questbench',
  url: 'https://arxiv.org/abs/2503.22674',
  feed: 'https://arxiv.org/html/2503.22674',
  terms: 'Results from arXiv:2503.22674.',
  static: 'paper',
  headline:
    'The Almanac gives equal weight to Logic-Q, Planning-Q, GSME-Q and GSM-Q. Each setting represents a separate prompting method.',
  parts: {
    logicQ: {
      name: 'Logic-Q',
      group: 'Domain',
      unit: '%',
      note: '1,150 logical-reasoning tasks with one missing proposition.',
      better: 'higher',
    },
    planningQ: {
      name: 'Planning-Q',
      group: 'Domain',
      unit: '%',
      note: '7,500 partially observed PDDL Blocks World planning problems.',
      better: 'higher',
    },
    gsmeQ: {
      name: 'GSME-Q',
      group: 'Domain',
      unit: '%',
      note: 'The authors evaluate 151 representative tasks in equation form.',
      better: 'higher',
    },
    gsmQ: {
      name: 'GSM-Q',
      group: 'Domain',
      unit: '%',
      note: 'The authors evaluate 288 representative word problems.',
      better: 'higher',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '93a6ec22a353a3a8c0847c1186050f8c636e0b2391c553d97dd6b880010e8f87',
      completePaperScores(rows, { kind: 'mean', keys: ['logicQ', 'planningQ', 'gsmeQ', 'gsmQ'] }),
    );
  },
};
export default board;
