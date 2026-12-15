import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 2, all 17 rows and all nine accuracy columns. PDF page 6.
const rows: PaperComponents[] = [
  {
    model: 'Qwen2.5-3B (edition unspecified)',
    metrics: { tactic: 46.14, technique: 61.21, procedure: 54.02 },
    setting: 'Zero-Shot',
  },
  {
    model: 'Qwen2.5-3B (edition unspecified)',
    metrics: { tactic: 44.67, technique: 55.73, procedure: 60.37 },
    setting: 'Context',
  },
  {
    model: 'Qwen2.5-3B (edition unspecified)',
    metrics: { tactic: 32.96, technique: 52.49, procedure: 45.14 },
    setting: 'RAG',
  },
  {
    model: 'Llama-3.1-8B-Instruct',
    metrics: { tactic: 52.72, technique: 63.55, procedure: 55.41 },
    setting: 'Zero-Shot',
  },
  {
    model: 'Llama-3.1-8B-Instruct',
    metrics: { tactic: 48.97, technique: 62.88, procedure: 68.45 },
    setting: 'Context',
  },
  {
    model: 'Llama-3.1-8B-Instruct',
    metrics: { tactic: 48.03, technique: 60.77, procedure: 53.18 },
    setting: 'RAG',
  },
  {
    model: 'ChatGLM4-9B (edition unspecified)',
    metrics: { tactic: 48.06, technique: 62.51, procedure: 54.81 },
    setting: 'Zero-Shot',
  },
  {
    model: 'ChatGLM4-9B (edition unspecified)',
    metrics: { tactic: 48.24, technique: 63.59, procedure: 63.84 },
    setting: 'Context',
  },
  {
    model: 'ChatGLM4-9B (edition unspecified)',
    metrics: { tactic: 45.88, technique: 61.4, procedure: 53.27 },
    setting: 'RAG',
  },
  {
    model: 'Qwen2.5-14B (edition unspecified)',
    metrics: { tactic: 56.53, technique: 68.91, procedure: 61.63 },
    setting: 'Zero-Shot',
  },
  {
    model: 'Qwen2.5-14B (edition unspecified)',
    metrics: { tactic: 59.28, technique: 68.65, procedure: 70.63 },
    setting: 'Context',
  },
  {
    model: 'Qwen2.5-14B (edition unspecified)',
    metrics: { tactic: 53.07, technique: 69.87, procedure: 60.0 },
    setting: 'RAG',
  },
  {
    model: 'Qwen2.5-32B (edition unspecified)',
    metrics: { tactic: 59.03, technique: 71.03, procedure: 62.69 },
    setting: 'Zero-Shot',
  },
  {
    model: 'Qwen2.5-32B (edition unspecified)',
    metrics: { tactic: 61.95, technique: 72.67, procedure: 71.59 },
    setting: 'Context',
  },
  {
    model: 'Qwen2.5-32B (edition unspecified)',
    metrics: { tactic: 51.54, technique: 69.48, procedure: 60.24 },
    setting: 'RAG',
  },
  {
    model: 'Llama-3.3-70B-Instruct',
    metrics: { tactic: 56.43, technique: 68.44, procedure: 54.83 },
    setting: 'Zero-Shot',
  },
  {
    model: 'Llama-3.3-70B-Instruct',
    metrics: { tactic: 64.8, technique: 70.22, procedure: 69.69 },
    setting: 'Context',
  },
  {
    model: 'Llama-3.3-70B-Instruct',
    metrics: { tactic: 53.94, technique: 69.71, procedure: 53.42 },
    setting: 'RAG',
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    metrics: { tactic: 57.1, technique: 69.8, procedure: 67.67 },
    setting: 'Zero-Shot',
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    metrics: { tactic: 55.39, technique: 60.41, procedure: 58.86 },
    setting: 'Context',
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    metrics: { tactic: 55.22, technique: 68.6, procedure: 63.19 },
    setting: 'RAG',
  },
  {
    model: 'DeepSeek-R1-Distill-Llama-8B',
    metrics: { tactic: 48.93, technique: 55.26, procedure: 51.4 },
    setting: 'Zero-Shot',
  },
  {
    model: 'DeepSeek-R1-Distill-Llama-8B',
    metrics: { tactic: 44.74, technique: 58.17, procedure: 62.78 },
    setting: 'Context',
  },
  {
    model: 'DeepSeek-R1-Distill-Llama-8B',
    metrics: { tactic: 49.05, technique: 57.4, procedure: 52.26 },
    setting: 'RAG',
  },
  {
    model: 'DeepSeek-R1-Distill-Qwen-14B',
    metrics: { tactic: 56.87, technique: 61.05, procedure: 60.94 },
    setting: 'Zero-Shot',
  },
  {
    model: 'DeepSeek-R1-Distill-Qwen-14B',
    metrics: { tactic: 52.19, technique: 64.06, procedure: 69.11 },
    setting: 'Context',
  },
  {
    model: 'DeepSeek-R1-Distill-Qwen-14B',
    metrics: { tactic: 55.16, technique: 62.86, procedure: 59.39 },
    setting: 'RAG',
  },
  {
    model: 'DeepSeek-R1-Distill-Qwen-32B',
    metrics: { tactic: 57.92, technique: 62.65, procedure: 62.29 },
    setting: 'Zero-Shot',
  },
  {
    model: 'DeepSeek-R1-Distill-Qwen-32B',
    metrics: { tactic: 59.38, technique: 65.69, procedure: 70.55 },
    setting: 'Context',
  },
  {
    model: 'DeepSeek-R1-Distill-Qwen-32B',
    metrics: { tactic: 55.49, technique: 63.95, procedure: 61.64 },
    setting: 'RAG',
  },
  {
    model: 'QwQ-32B-Preview',
    metrics: { tactic: 34.39, technique: 39.52, procedure: 57.46 },
    setting: 'Zero-Shot',
  },
  { model: 'QwQ-32B-Preview', metrics: { tactic: 52.37, technique: 52.24, procedure: 70.06 }, setting: 'Context' },
  { model: 'QwQ-32B-Preview', metrics: { tactic: 47.12, technique: 54.97, procedure: 55.66 }, setting: 'RAG' },
  { model: 'o3-mini', metrics: { tactic: 55.39, technique: 60.51, procedure: 69.11 }, setting: 'Zero-Shot' },
  { model: 'o3-mini', metrics: { tactic: 52.74, technique: 54.25, procedure: 68.5 }, setting: 'Context' },
  { model: 'o3-mini', metrics: { tactic: 51.15, technique: 58.53, procedure: 64.74 }, setting: 'RAG' },
  {
    model: 'Qwen2.5-3B-Base',
    metrics: { tactic: 29.94, technique: 49.97, procedure: 7.89 },
    setting: 'Zero-Shot',
  },
  { model: 'Qwen2.5-3B-Base', metrics: { tactic: 34.24, technique: 53.52, procedure: 8.62 }, setting: 'Context' },
  { model: 'Qwen2.5-3B-Base', metrics: { tactic: 40.25, technique: 58.48, procedure: 40.99 }, setting: 'RAG' },
  {
    model: 'AttackSeqBench SFT (Qwen2.5-3B-Base)',
    metrics: { tactic: 44.79, technique: 57.8, procedure: 47.06 },
    setting: 'Zero-Shot',
  },
  {
    model: 'AttackSeqBench SFT (Qwen2.5-3B-Base)',
    metrics: { tactic: 41.43, technique: 55.5, procedure: 50.55 },
    setting: 'Context',
  },
  {
    model: 'AttackSeqBench SFT (Qwen2.5-3B-Base)',
    metrics: { tactic: 40.63, technique: 57.67, procedure: 53.21 },
    setting: 'RAG',
  },
  {
    model: 'AttackSeqBench RD (Qwen2.5-3B-Base)',
    metrics: { tactic: 38.66, technique: 52.9, procedure: 49.45 },
    setting: 'Zero-Shot',
  },
  {
    model: 'AttackSeqBench RD (Qwen2.5-3B-Base)',
    metrics: { tactic: 31.23, technique: 45.64, procedure: 44.59 },
    setting: 'Context',
  },
  {
    model: 'AttackSeqBench RD (Qwen2.5-3B-Base)',
    metrics: { tactic: 35.36, technique: 48.57, procedure: 48.12 },
    setting: 'RAG',
  },
  {
    model: 'AttackSeqBench RLIF (Qwen2.5-3B-Base)',
    metrics: { tactic: 24.34, technique: 50.65, procedure: 48.73 },
    setting: 'Zero-Shot',
  },
  {
    model: 'AttackSeqBench RLIF (Qwen2.5-3B-Base)',
    metrics: { tactic: 11.73, technique: 28.69, procedure: 44.93 },
    setting: 'Context',
  },
  {
    model: 'AttackSeqBench RLIF (Qwen2.5-3B-Base)',
    metrics: { tactic: 19.62, technique: 37.09, procedure: 46.19 },
    setting: 'RAG',
  },
  {
    model: 'AttackSeqBench RLVR (Qwen2.5-3B-Base)',
    metrics: { tactic: 43.96, technique: 54.72, procedure: 52.37 },
    setting: 'Zero-Shot',
  },
  {
    model: 'AttackSeqBench RLVR (Qwen2.5-3B-Base)',
    metrics: { tactic: 38.13, technique: 49.87, procedure: 54.65 },
    setting: 'Context',
  },
  {
    model: 'AttackSeqBench RLVR (Qwen2.5-3B-Base)',
    metrics: { tactic: 36.89, technique: 50.18, procedure: 51.99 },
    setting: 'RAG',
  },
];

const board: Leaderboard = {
  benchmark: 'attackseqbench',
  url: 'https://arxiv.org/abs/2503.03170',
  feed: 'https://arxiv.org/html/2503.03170',
  terms: 'Results from arXiv:2503.03170.',
  static: 'paper',
  headline:
    'Mean accuracy over the tactic, technique and procedure questions, with equal weight per task. Each setting has a separate score. The published fractions are percentages here.',
  parts: {
    tactic: { name: 'Tactic', unit: '%', better: 'higher' },
    technique: { name: 'Technique', unit: '%', better: 'higher' },
    procedure: { name: 'Procedure', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '4c6b7db91b834262f9044f98eff0ea09204ce832aa21254d1b4a27ea178d2cd8',
      completePaperScores(rows, { kind: 'mean', keys: ['tactic', 'technique', 'procedure'] }),
    );
  },
};
export default board;
