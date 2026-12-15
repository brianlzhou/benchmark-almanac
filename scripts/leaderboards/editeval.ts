// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'gpt-3.5-turbo-0613', score: 57.73, setting: 'Zero-shot, temperature 0' },
  { model: 'gpt-4-0613', score: 68.56, setting: 'Zero-shot, temperature 0' },
  { model: 'gpt-4-1106-preview', score: 66.49, setting: 'Zero-shot, temperature 0' },
  { model: 'LLaMA-1 7B + Alpaca', score: 12.37, setting: 'Zero-shot, greedy decoding', params: 7 },
  { model: 'LLaMA-1 13B + Alpaca', score: 19.59, setting: 'Zero-shot, greedy decoding', params: 13 },
  { model: 'LLaMA-1 33B + Alpaca', score: 30.93, setting: 'Zero-shot, greedy decoding', params: 33 },
  { model: 'LLaMA-1 7B + CodeAlpaca', score: 18.56, setting: 'Zero-shot, greedy decoding', params: 7 },
  { model: 'LLaMA-1 13B + CodeAlpaca', score: 18.56, setting: 'Zero-shot, greedy decoding', params: 13 },
  { model: 'LLaMA-1 33B + CodeAlpaca', score: 35.56, setting: 'Zero-shot, greedy decoding', params: 33 },
  { model: 'BLOOM 3B', score: 0.52, params: 3, setting: 'Zero-shot, greedy decoding' },
  {
    model: 'BLOOM 3B + InstructCoder',
    score: 15.46,
    params: 3,
    setting: 'LoRA rank 16, greedy decoding',
    metrics: { gain: 14.94 },
  },
  { model: 'BLOOM 7B', score: 1.03, params: 7, setting: 'Zero-shot, greedy decoding' },
  {
    model: 'BLOOM 7B + InstructCoder',
    score: 19.59,
    params: 7,
    setting: 'LoRA rank 16, greedy decoding',
    metrics: { gain: 18.56 },
  },
  { model: 'LLaMA-1 7B', score: 2.57, params: 7, setting: 'Zero-shot, greedy decoding' },
  {
    model: 'LLaMA-1 7B + InstructCoder',
    score: 26.8,
    params: 7,
    setting: 'LoRA rank 16, greedy decoding',
    metrics: { gain: 24.23 },
  },
  { model: 'LLaMA-1 13B', score: 6.19, params: 13, setting: 'Zero-shot, greedy decoding' },
  {
    model: 'LLaMA-1 13B + InstructCoder',
    score: 28.35,
    params: 13,
    setting: 'LoRA rank 16, greedy decoding',
    metrics: { gain: 22.16 },
  },
  { model: 'LLaMA-1 33B', score: 6.19, params: 33, setting: 'Zero-shot, greedy decoding' },
  {
    model: 'LLaMA-1 33B + InstructCoder',
    score: 41.75,
    params: 33,
    setting: 'LoRA rank 16, greedy decoding',
    metrics: { gain: 35.56 },
  },
  { model: 'LLaMA-2 7B', score: 4.12, params: 7, setting: 'Zero-shot, greedy decoding' },
  {
    model: 'LLaMA-2 7B + InstructCoder',
    score: 27.32,
    params: 7,
    setting: 'LoRA rank 16, greedy decoding',
    metrics: { gain: 23.2 },
  },
  { model: 'LLaMA-2 13B', score: 14.95, params: 13, setting: 'Zero-shot, greedy decoding' },
  {
    model: 'LLaMA-2 13B + InstructCoder',
    score: 34.54,
    params: 13,
    setting: 'LoRA rank 16, greedy decoding',
    metrics: { gain: 19.59 },
  },
  { model: 'Code LLaMA 7B', score: 29.9, params: 7, setting: 'Zero-shot, greedy decoding' },
  {
    model: 'Code LLaMA 7B + InstructCoder',
    score: 45.88,
    params: 7,
    setting: 'LoRA rank 16, greedy decoding',
    metrics: { gain: 15.98 },
  },
  { model: 'Code LLaMA 13B', score: 28.86, params: 13, setting: 'Zero-shot, greedy decoding' },
  {
    model: 'Code LLaMA 13B + InstructCoder',
    score: 57.22,
    params: 13,
    setting: 'LoRA rank 16, greedy decoding',
    metrics: { gain: 28.36 },
  },
];
const board: Leaderboard = {
  headline:
    'EditEval accuracy requires passing every unit test for each of 194 code edits. Table 1 covers the GPT, Alpaca and CodeAlpaca models. Table 3 compares the base models with their InstructCoder adaptations. Inference uses greedy decoding. OpenAI models use temperature 0.',
  aliases: { 'LLaMA-1 7B': 'llama-7b', 'LLaMA-1 13B': 'llama-13b', 'LLaMA-1 33B': 'llama-33b' },
  stats: { gain: { name: 'InstructCoder accuracy gain (percentage points)', unit: 'score', better: 'higher' } },
  benchmark: 'editeval',
  terms: 'Results from Tables 1, 3 and 6 of arXiv:2310.20329.',
  url: 'https://arxiv.org/abs/2310.20329',
  feed: 'https://arxiv.org/pdf/2310.20329',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '26fbbd99d3a34de1778a574b46679be7e442f73f1049943cc94699871dba134f', rows);
  },
};
export default board;
