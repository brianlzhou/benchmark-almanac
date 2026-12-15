// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Qwen3-32B',
    score: 2,
    setting: 'Single turn, direct answer',
    params: 32,
    metrics: { temperature: 0.7, topP: 0.8 },
  },
  {
    model: 'Gemma3-27B (variant unspecified)',
    score: 2,
    setting: 'Single turn, direct answer',
    params: 27,
    metrics: { temperature: 0.6, topP: 0.95 },
  },
  { model: 'DeepSeek-V3 (snapshot unspecified)', score: 4, setting: 'Single turn, direct answer', params: 670 },
  { model: 'Kimi-K2 (snapshot unspecified)', score: 6, setting: 'Single turn, direct answer', params: 1026 },
  {
    model: 'Kimi-K2 (snapshot unspecified)',
    score: 72,
    setting: 'Single turn, chain of thought',
    params: 1026,
    metrics: { limit: 10000 },
  },
  {
    model: 'Qwen3-235B-A22B (version unspecified)',
    score: 80,
    setting: 'Single turn, chain of thought',
    params: 235,
    metrics: { limit: 10000, temperature: 0.7, topP: 0.8 },
  },
  {
    model: 'DeepSeek-V3 (snapshot unspecified)',
    score: 112,
    setting: 'Single turn, chain of thought',
    params: 670,
    metrics: { limit: 10000 },
  },
  { model: 'Gemini 2.5 Pro (snapshot unspecified)', score: 120, setting: 'Single turn, thinking', metrics: { limit: 32000 } },
  { model: 'DeepSeek-R1 (snapshot unspecified)', score: 120, setting: 'Single turn, thinking', metrics: { limit: 32000 } },
  {
    model: 'Qwen3-Next (variant unspecified)',
    score: 352,
    setting: 'Single turn, chain of thought',
    metrics: { limit: 10000, temperature: 0.7, topP: 0.8 },
  },
  { model: 'Grok-4', score: 384, setting: 'Single turn, thinking', metrics: { limit: 32000 } },
  { model: 'Claude Sonnet 4', score: 432, setting: 'Single turn, thinking', metrics: { limit: 32000 } },
  { model: 'GPT-5', score: 2176, setting: 'Single turn, thinking', metrics: { limit: 32000 } },
];
const board: Leaderboard = {
  headline:
    'Figure 7 reports task length in steps. The authors search for the most dictionary lookups and additions a model can execute in one turn with at least 80% accuracy. The direct, chain-of-thought and thinking settings use the same task.',
  stats: {
    limit: { name: 'Maximum output tokens per turn', unit: 'tokens' },
    temperature: { name: 'Sampling temperature', unit: 'score' },
    topP: { name: 'Top-p sampling threshold', unit: 'score' },
  },
  benchmark: 'long-horizon-execution',
  terms:
    'Results from Figure 7a–b and Section 3.3 (p. 8), Appendix G (pp. 23–24) of arXiv:2509.09677. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2509.09677',
  feed: 'https://arxiv.org/pdf/2509.09677',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '244143cdf580fd8c11c4288b4c18b031cd7f6c2aa49be874547fcdc9ae36f439', rows);
  },
};
export default board;
