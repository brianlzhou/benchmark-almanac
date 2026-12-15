// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Gemini-3.7-Flash',
    score: 57.6,
    setting: 'Omni',
    metrics: { overMCQ: 57.6, overOE: 47.7, beyondMCQ: 72.0, beyondOE: 58.0 },
    open: false,
  },
  {
    model: 'Gemini-3.8-Flash',
    score: 57.1,
    setting: 'Omni',
    metrics: { overMCQ: 55.2, overOE: 49.6, beyondMCQ: 69.6, beyondOE: 60.0 },
    open: false,
  },
  {
    model: 'Gemini-3.5-Flash',
    score: 53.8,
    setting: 'Omni',
    metrics: { overMCQ: 53.3, overOE: 46.9, beyondMCQ: 66.4, beyondOE: 51.3 },
    open: false,
  },
  {
    model: 'Gemini-3.1-Pro',
    score: 52.5,
    setting: 'Omni',
    metrics: { overMCQ: 51.7, overOE: 46.9, beyondMCQ: 64.0, beyondOE: 49.3 },
    open: false,
  },
  {
    model: 'Doubao-2.0-Lite',
    score: 51.0,
    setting: 'Omni',
    metrics: { overMCQ: 54.7, overOE: 47.2, beyondMCQ: 57.2, beyondOE: 40.7 },
    open: false,
  },
  {
    model: 'Qwen3.5-Omni-Plus',
    score: 46.0,
    setting: 'Omni',
    metrics: { overMCQ: 42.7, overOE: 41.9, beyondMCQ: 60.4, beyondOE: 40.7 },
    open: false,
  },
  {
    model: 'Muse-Spark-1.2',
    score: 44.8,
    setting: 'Omni',
    metrics: { overMCQ: 38.1, overOE: 36.0, beyondMCQ: 60.0, beyondOE: 58.0 },
    open: false,
  },
  {
    model: 'Muse-Spark-1.1',
    score: 41.8,
    setting: 'Omni',
    metrics: { overMCQ: 36.4, overOE: 35.9, beyondMCQ: 56.0, beyondOE: 46.0 },
    open: false,
  },
  {
    model: 'MiMo-V2.5',
    score: 44.6,
    setting: 'Omni',
    metrics: { overMCQ: 42.7, overOE: 40.6, beyondMCQ: 54.0, beyondOE: 44.0 },
    open: true,
  },
  {
    model: 'Kimi-K3',
    score: 26.5,
    setting: 'Visual',
    metrics: { overMCQ: 21.4, overOE: 11.7, beyondMCQ: 50.8, beyondOE: 35.3 },
    open: true,
  },
  {
    model: 'Qwen3.8-Max',
    score: 24.6,
    setting: 'Visual',
    metrics: { overMCQ: 19.7, overOE: 10.5, beyondMCQ: 46.8, beyondOE: 34.7 },
    open: true,
  },
  {
    model: 'Qwen3.5-Plus',
    score: 22.5,
    setting: 'Visual',
    metrics: { overMCQ: 17.2, overOE: 8.7, beyondMCQ: 46.0, beyondOE: 30.0 },
    open: true,
  },
  {
    model: 'Nemotron-3-Nano-Omni',
    score: 25.4,
    setting: 'Omni',
    metrics: { overMCQ: 25.6, overOE: 22.9, beyondMCQ: 36.0, beyondOE: 13.3 },
    open: true,
  },
  {
    model: 'Qwen3-Omni-30B-A3B-Thinking',
    score: 33.2,
    setting: 'Omni',
    metrics: { overMCQ: 31.9, overOE: 25.9, beyondMCQ: 46.4, beyondOE: 32.0 },
    open: true,
  },
  {
    model: 'OmniReasoning-30B-A3B',
    score: 42.5,
    setting: 'Omni',
    metrics: { overMCQ: 48.0, overOE: 30.1, beyondMCQ: 58.8, beyondOE: 32.7 },
  },
];
const board: Leaderboard = {
  headline:
    'The overall accuracy covers 1,150 multiple-choice and open-ended questions. The authors distinguish models receiving both audio and video from models receiving visual inputs only.',
  parts: {
    overMCQ: { name: 'Over video, multiple choice', unit: '%', better: 'higher' },
    overOE: { name: 'Over video, open-ended', unit: '%', better: 'higher' },
    beyondMCQ: { name: 'Beyond video, multiple choice', unit: '%', better: 'higher' },
    beyondOE: { name: 'Beyond video, open-ended', unit: '%', better: 'higher' },
  },
  benchmark: 'omnireasoningbench',
  terms: 'Results from Table 1 of arXiv:2609.39490. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2609.39490',
  feed: 'https://arxiv.org/pdf/2609.39490',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '2f83d75c8943646187d0da48cfa50941bd2eafe1a394f96c70d9fb0da07274e2', rows);
  },
};
export default board;
