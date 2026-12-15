// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'OpenVLA-7B',
    score: 14.2,
    setting: 'Temperature 0',
    metrics: { taskAggregation: 14.8, situatedReasoning: 13.6 },
    params: 7,
  },
  {
    model: 'SpatialVLA-3B',
    score: 16.5,
    setting: 'Temperature 0',
    metrics: { taskAggregation: 23.6, situatedReasoning: 9.8 },
    params: 3,
  },
  {
    model: 'π0-3B',
    score: 12.0,
    setting: 'Robot state, temperature 0',
    metrics: { taskAggregation: 12.1, situatedReasoning: 11.8 },
    params: 3,
  },
  {
    model: 'InstructVLA-Expert',
    score: 17.3,
    setting: 'Without robot state, temperature 0',
    metrics: { taskAggregation: 21.6, situatedReasoning: 12.9, taSpread: 1.4, srSpread: 0.4 },
    trials: 3,
  },
  {
    model: 'InstructVLA-Expert',
    score: 20.7,
    setting: 'With robot state, temperature 0',
    metrics: { taskAggregation: 20.9, situatedReasoning: 20.5, taSpread: 0.3, srSpread: 1.0 },
    trials: 3,
  },
  {
    model: 'Magma-8B',
    score: 12.7,
    setting: 'Temperature 0',
    metrics: { taskAggregation: 15.5, situatedReasoning: 9.9 },
    params: 8,
  },
  {
    model: 'Magma-8B',
    score: 23.8,
    setting: 'Sampling',
    metrics: { taskAggregation: 26.2, situatedReasoning: 21.4 },
    params: 8,
  },
  {
    model: 'OpenVLA-7B (VL fine-tuning)',
    score: 23.9,
    setting: 'Temperature 0',
    metrics: { taskAggregation: 28.3, situatedReasoning: 19.5 },
    params: 7,
  },
  {
    model: 'OpenVLA-7B (VL fine-tuning)',
    score: 35.6,
    setting: 'Instruction translation',
    metrics: { taskAggregation: 38.8, situatedReasoning: 32.4 },
    params: 7,
    harness: 'GPT-4o instruction translation',
    models: ['OpenVLA-7B (VL fine-tuning)', 'GPT-4o (snapshot unspecified)'],
  },
  {
    model: 'InstructVLA-Generalist',
    score: 46.2,
    setting: 'Without robot state, temperature 0',
    metrics: { taskAggregation: 43.6, situatedReasoning: 48.8, taSpread: 1.4, srSpread: 0.8 },
    trials: 3,
  },
  {
    model: 'InstructVLA-Generalist',
    score: 46.9,
    setting: 'With robot state, temperature 0',
    metrics: { taskAggregation: 48.2, situatedReasoning: 45.6, taSpread: 1.3, srSpread: 0.5 },
    trials: 3,
  },
  {
    model: 'InstructVLA-Generalist (without QA and captioning)',
    score: 41.7,
    setting: 'Data diversity ablation',
    metrics: { taskAggregation: 40.7, situatedReasoning: 42.7 },
  },
  {
    model: 'InstructVLA-Expert',
    score: 15.6,
    setting: 'Training ablation, no VLA-IT',
    metrics: { taskAggregation: 20.8, situatedReasoning: 10.4 },
  },
  {
    model: 'InstructVLA-Generalist (Bridge only)',
    score: 21.7,
    setting: 'Training ablation, Bridge VLA-IT',
    metrics: { taskAggregation: 18.4, situatedReasoning: 24.9 },
  },
  {
    model: 'InstructVLA-Generalist',
    score: 46.0,
    setting: 'Training ablation, Bridge and Fractal VLA-IT',
    metrics: { taskAggregation: 43.3, situatedReasoning: 48.8 },
  },
  {
    model: 'OpenVLA-7B (VL and VLA-IT fine-tuning)',
    score: 24.0,
    setting: 'Training ablation',
    metrics: { taskAggregation: 30.5, situatedReasoning: 17.4 },
    params: 7,
  },
];
const board: Leaderboard = {
  headline:
    'The authors report average success for 50 task aggregation and 30 situated reasoning tasks. Table 2 averages InstructVLA across three seeds. Training ablations are separate from these runs. The GPT-4o combination translates instructions for OpenVLA.',
  parts: {
    taskAggregation: { name: 'Task aggregation', unit: '%', better: 'higher' },
    situatedReasoning: { name: 'Situated reasoning', unit: '%', better: 'higher' },
  },
  stats: {
    taSpread: { name: 'Task aggregation reported ± (percentage points)', unit: 'score' },
    srSpread: { name: 'Situated reasoning reported ± (percentage points)', unit: 'score' },
  },
  harnesses: 'system',
  benchmark: 'simplerenv-instruct',
  terms:
    'Results from Tables 2, 4, 5 and 11 (pages 7, 10, 22 and 26) of arXiv:2507.17520. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2507.17520',
  feed: 'https://arxiv.org/pdf/2507.17520',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'ebf35dd85b7c7f13185789fd7928dbfc0b8d9d64f48271631d428226daefe2a4', rows);
  },
};
export default board;
