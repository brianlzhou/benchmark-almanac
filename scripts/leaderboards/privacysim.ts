import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 3, page 9, simulation accuracy under previous experience plus privacy attitudes. Table 5, per-study breakdown.
const rows: LeaderboardRow[] = [
  { model: 'GPT-5.4 Mini', score: 37.99, metrics: { none: 36.75 } },
  { model: 'GPT-5.4', score: 38.77, metrics: { none: 36.14 }, setting: 'Low reasoning' },
  { model: 'GPT-5.4', score: 39.3, metrics: { none: 35.7 }, setting: 'Medium reasoning' },
  { model: 'Gemini 3 Flash', score: 40.27, metrics: { none: 37.07 } },
  {
    model: 'Gemini 3.1 Pro',
    score: 40.39,
    metrics: { none: 36.32, permissions: 42.7, group: 36.43, chatbot: 41.75, conversation: 51.8, health: 29.25 },
  },
  { model: 'Qwen3.5 27B', score: 37.03, metrics: { none: 34.54 } },
  { model: 'Qwen3.5 122B', score: 37.34, metrics: { none: 35.49 } },
];

const board: Leaderboard = {
  benchmark: 'privacysim',
  url: 'https://arxiv.org/abs/2605.12147',
  feed: 'https://arxiv.org/pdf/2605.12147',
  terms: 'Results from arXiv:2605.12147.',
  static: 'paper',
  headline:
    'Mean tolerance accuracy across five privacy studies, conditioned on prior experience and privacy attitudes. The no-persona comparison uses the same five studies.',
  parts: {
    permissions: { name: 'AI agent permissions', unit: '%', better: 'higher' },
    group: { name: 'Chatbot group chat', unit: '%', better: 'higher' },
    chatbot: { name: 'LLM chatbot', unit: '%', better: 'higher' },
    conversation: { name: 'LLM conversational agents', unit: '%', better: 'higher' },
    health: { name: 'LLM healthcare consultation', unit: '%', better: 'higher' },
  },
  stats: { none: { name: 'No persona', unit: '%', better: 'higher' } },
  async fetch() {
    return paperChartRows(board.feed, '780476102cd0221c6cf95747fda16ef6bc15df5d8da4bba02f317ab70134dbee', rows);
  },
};
export default board;
