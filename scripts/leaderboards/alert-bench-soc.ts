import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// HTML Table 1 #S5.T1. §§3.4, 4, 5.1, Appendix A.1 and Appendix B #A2.p1.1.
const rows: PaperComponents[] = [
  {
    model: 'gpt-4.1-2025-04-14',
    harness: 'Direct-Prompt',
    setting: 'Temperature 0.2 · call limit 3',
    trials: 1,
    metrics: { russellmitchell: 74.4, wardbeck: 40.0 },
    link: 'https://arxiv.org/html/2612.08243#S5.T1',
  },
  {
    model: 'gpt-5.4-2026-03-05',
    harness: 'Direct-Prompt',
    setting: 'Default temperature · no extended reasoning · call limit 3',
    trials: 1,
    metrics: { russellmitchell: 68.4, wardbeck: 77.6 },
    link: 'https://arxiv.org/html/2612.08243#S5.T1',
  },
  {
    model: 'claude-haiku-5-5',
    harness: 'Direct-Prompt',
    setting: 'Default temperature · no extended reasoning · call limit 3',
    trials: 1,
    metrics: { russellmitchell: 95.3, wardbeck: 91.0 },
    link: 'https://arxiv.org/html/2612.08243#S5.T1',
  },
  {
    model: 'gpt-4.1-2025-04-14',
    harness: 'Alert-Bench ReAct',
    setting: 'Temperature 0.2 · call limit 5',
    trials: 1,
    metrics: { russellmitchell: 62.5, wardbeck: 85.2 },
    link: 'https://arxiv.org/html/2612.08243#S5.T1',
  },
  {
    model: 'gpt-5.4-2026-03-05',
    harness: 'Alert-Bench ReAct',
    setting: 'Default temperature · no extended reasoning · call limit 5',
    trials: 1,
    metrics: { russellmitchell: 76.3, wardbeck: 90.2 },
    link: 'https://arxiv.org/html/2612.08243#S5.T1',
  },
  {
    model: 'claude-haiku-5-5',
    harness: 'Alert-Bench ReAct',
    setting: 'Default temperature · no extended reasoning · call limit 5',
    trials: 1,
    metrics: { russellmitchell: 87.7, wardbeck: 89.8 },
    link: 'https://arxiv.org/html/2612.08243#S5.T1',
  },
  {
    model: 'gpt-4.1-2025-04-14',
    harness: 'Self-Consistency',
    setting: 'Temperature 0.7 · call limit 5 per sample · 3 samples',
    trials: 1,
    metrics: { russellmitchell: 62.2, wardbeck: 94.7 },
    link: 'https://arxiv.org/html/2612.08243#S5.T1',
  },
  {
    model: 'gpt-5.4-2026-03-05',
    harness: 'Self-Consistency',
    setting: 'Default temperature · no extended reasoning · call limit 5 per sample · 3 samples',
    trials: 1,
    metrics: { russellmitchell: 71.8, wardbeck: 89.5 },
    link: 'https://arxiv.org/html/2612.08243#S5.T1',
  },
  {
    model: 'claude-haiku-5-5',
    harness: 'Self-Consistency',
    setting: 'Default temperature · no extended reasoning · call limit 5 per sample · 3 samples',
    trials: 1,
    metrics: { russellmitchell: 93.0, wardbeck: 97.1 },
    link: 'https://arxiv.org/html/2612.08243#S5.T1',
  },
  {
    model: 'gpt-4.1-2025-04-14',
    harness: 'Self-Refine',
    setting: 'Temperature 0.2 · call limit 7',
    trials: 1,
    metrics: { russellmitchell: 55.0, wardbeck: 81.2 },
    link: 'https://arxiv.org/html/2612.08243#S5.T1',
  },
  {
    model: 'gpt-5.4-2026-03-05',
    harness: 'Self-Refine',
    setting: 'Default temperature · no extended reasoning · call limit 7',
    trials: 1,
    metrics: { russellmitchell: 77.0, wardbeck: 89.1 },
    link: 'https://arxiv.org/html/2612.08243#S5.T1',
  },
  {
    model: 'claude-haiku-5-5',
    harness: 'Self-Refine',
    setting: 'Default temperature · no extended reasoning · call limit 7',
    trials: 1,
    metrics: { russellmitchell: 41.4, wardbeck: 45.2 },
    link: 'https://arxiv.org/html/2612.08243#S5.T1',
  },
  {
    model: 'gpt-4.1-2025-04-14',
    harness: 'CoVe',
    setting: 'Temperature 0.2 · call limit 10',
    trials: 1,
    metrics: { russellmitchell: 37.1, wardbeck: 65.7 },
    link: 'https://arxiv.org/html/2612.08243#S5.T1',
  },
  {
    model: 'gpt-5.4-2026-03-05',
    harness: 'CoVe',
    setting: 'Default temperature · no extended reasoning · call limit 10',
    trials: 1,
    metrics: { russellmitchell: 56.0, wardbeck: 57.5 },
    link: 'https://arxiv.org/html/2612.08243#S5.T1',
  },
  {
    model: 'claude-haiku-5-5',
    harness: 'CoVe',
    setting: 'Default temperature · no extended reasoning · call limit 10',
    trials: 1,
    metrics: { russellmitchell: 54.7, wardbeck: 58.3 },
    link: 'https://arxiv.org/html/2612.08243#S5.T1',
  },
];

const board: Leaderboard = {
  benchmark: 'alert-bench-soc',
  url: 'https://arxiv.org/abs/2612.08243',
  feed: 'https://arxiv.org/html/2612.08243',
  terms: 'Results from arXiv:2612.08243.',
  static: 'paper',
  headline:
    'We average each system’s F1 percentages equally across the 1,247-alert and 417-alert scenarios, without pooling alerts.',
  harnesses: 'system',
  parts: {
    russellmitchell: { name: 'russellmitchell F1 (1,247 alerts)', unit: '%', better: 'higher' },
    wardbeck: { name: 'wardbeck F1 (417 alerts)', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '4833b4d6169d29178faea5e9c2a7366dec887086621f8dd3de5d6d76b427dc93',
      completePaperScores(rows, { kind: 'mean', keys: ['russellmitchell', 'wardbeck'] }),
    );
  },
};
export default board;
