import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// HTML Figure 4 left, #S4.F4, agent × LLM cells in both panels. Table 1, §§4.1–4.3 and §§5.1–5.2.
const rows: PaperComponents[] = [
  {
    model: 'GPT-4o (DiscoveryBench, snapshot unspecified)',
    harness: 'CodeGen',
    setting: 'DiscoveryBench test · few-shot · gpt-4-preview-0125 judge',
    metrics: { real: 15.5, synthetic: 14.1 },
    link: 'https://arxiv.org/html/2407.01725#S4.F4',
  },
  {
    model: 'GPT-4-0125-preview',
    harness: 'CodeGen',
    setting: 'DiscoveryBench test · few-shot · gpt-4-preview-0125 judge',
    metrics: { real: 16.3, synthetic: 8.7 },
    link: 'https://arxiv.org/html/2407.01725#S4.F4',
  },
  {
    model: 'Llama-3-70B (DiscoveryBench, variant unspecified)',
    harness: 'CodeGen',
    setting: 'DiscoveryBench test · few-shot · gpt-4-preview-0125 judge',
    metrics: { real: 12.1, synthetic: 10.9 },
    link: 'https://arxiv.org/html/2407.01725#S4.F4',
    params: 70,
  },
  {
    model: 'GPT-4o (DiscoveryBench, snapshot unspecified)',
    harness: 'DiscoveryBench ReAct',
    setting: 'DiscoveryBench test · few-shot · gpt-4-preview-0125 judge',
    metrics: { real: 15.4, synthetic: 11.6 },
    link: 'https://arxiv.org/html/2407.01725#S4.F4',
  },
  {
    model: 'GPT-4-0125-preview',
    harness: 'DiscoveryBench ReAct',
    setting: 'DiscoveryBench test · few-shot · gpt-4-preview-0125 judge',
    metrics: { real: 15.6, synthetic: 7.4 },
    link: 'https://arxiv.org/html/2407.01725#S4.F4',
  },
  {
    model: 'Llama-3-70B (DiscoveryBench, variant unspecified)',
    harness: 'DiscoveryBench ReAct',
    setting: 'DiscoveryBench test · few-shot · gpt-4-preview-0125 judge',
    metrics: { real: 13.5, synthetic: 12.0 },
    link: 'https://arxiv.org/html/2407.01725#S4.F4',
    params: 70,
  },
  {
    model: 'GPT-4o (DiscoveryBench, snapshot unspecified)',
    harness: 'DataVoyager',
    setting: 'DiscoveryBench test · few-shot · gpt-4-preview-0125 judge',
    metrics: { real: 15.4, synthetic: 5.7 },
    link: 'https://arxiv.org/html/2407.01725#S4.F4',
  },
  {
    model: 'GPT-4-0125-preview',
    harness: 'DataVoyager',
    setting: 'DiscoveryBench test · few-shot · gpt-4-preview-0125 judge',
    metrics: { real: 13.9, synthetic: 6.9 },
    link: 'https://arxiv.org/html/2407.01725#S4.F4',
  },
  {
    model: 'Llama-3-70B (DiscoveryBench, variant unspecified)',
    harness: 'DataVoyager',
    setting: 'DiscoveryBench test · few-shot · gpt-4-preview-0125 judge',
    metrics: { real: 11.5, synthetic: 11.7 },
    link: 'https://arxiv.org/html/2407.01725#S4.F4',
    params: 70,
  },
];

const board: Leaderboard = {
  benchmark: 'discoverybench-ai2',
  url: 'https://arxiv.org/abs/2407.01725',
  feed: 'https://arxiv.org/html/2407.01725',
  terms: 'Results from arXiv:2407.01725.',
  static: 'paper',
  headline:
    'We average each agent’s published Hypothesis Matching Scores equally across the real and synthetic test sets, in points on the paper’s 0–100 scale.',
  harnesses: 'system',
  parts: {
    real: { name: 'Real discovery tasks', unit: 'score', better: 'higher' },
    synthetic: { name: 'DB-Synth', unit: 'score', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'e7cb28ebc3c25c82ed5b9da2548d02d13545a7d91dd38840a1070ee2491a53c2',
      completePaperScores(rows, { kind: 'mean', keys: ['real', 'synthetic'] }),
    );
  },
};
export default board;
