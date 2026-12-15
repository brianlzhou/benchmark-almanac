import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// S1-NexusAgent, arXiv:2602.01550v2, February 10, 2026, Table 1, PDF p. 14, Overall Avg.
const rows: LeaderboardRow[] = [
  { model: 'Qwen3-8B', score: 31.8, metrics: {}, harness: 'Biomni Agent' },
  { model: 'Biomni-R0-8B', score: 58.8, metrics: {}, harness: 'Biomni Agent' },
  { model: 'Qwen3-32B', score: 34.6, metrics: {}, harness: 'Biomni Agent' },
  { model: 'GPT-5', score: 54.6, metrics: {}, harness: 'Biomni Agent' },
  { model: 'Claude Sonnet 4', score: 55.7, metrics: {}, harness: 'Biomni Agent' },
  { model: 'Biomni-R0-32B', score: 66.9, metrics: {}, harness: 'Biomni Agent' },
  { model: 'Qwen3-8B', score: 33.63, metrics: {}, harness: 'S1-NexusAgent' },
  { model: 'Qwen3-8B-Sci', score: 42.42, metrics: {}, harness: 'S1-NexusAgent' },
  { model: 'DeepSeek-V3.2', score: 61.14, metrics: {}, harness: 'S1-NexusAgent' },
  { model: 'Claude Sonnet 4.5', score: 76.07, metrics: {}, harness: 'S1-NexusAgent' },
];

const board: Leaderboard = {
  benchmark: 'biomni-eval1',
  url: 'https://arxiv.org/abs/2602.01550v2',
  feed: 'https://arxiv.org/pdf/2602.01550',
  terms: 'Results from arXiv:2602.01550.',
  static: 'paper',
  headline:
    'The authors report the overall average accuracy for each agent configuration on Biomni-Eval1. The six Biomni Agent baselines come from Li et al. (2025).',
  harnesses: 'system',
  aliases: {
    'Qwen3-8B': 'qwen3-8b',
    'Qwen3-32B': 'qwen3-32b',
    'GPT-5': 'gpt-5',
    'Claude Sonnet 4': 'claude-sonnet-4',
    'DeepSeek-V3.2': 'deepseek-v3-2',
    'Claude Sonnet 4.5': 'claude-sonnet-4-5',
  },
  async fetch() {
    return paperChartRows(board.feed, '9b7f61eeaaceb4b6e48a9fe89af881f7b679ff097323832c3a6be4815027f104', rows);
  },
};
export default board;
