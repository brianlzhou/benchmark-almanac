// Table 1, page 5, Complete-record F1.
// Published paper SHA-256 b35923f94ba6a688eac0caf6477b7e46f9658c0b8aae8378e627fef9919effc3.
import type { Leaderboard, LeaderboardRow } from './types.ts';

const rows: LeaderboardRow[] = [
  {"model": "Grok 4.7", "score": 0.776},
  {"model": "GPT-6 Luna", "score": 0.757},
  {"model": "Claude Haiku 5.5", "score": 0.744},
  {"model": "Kimi K3.1 Pro", "score": 0.735},
  {"model": "GPT-6.2 Sol", "score": 0.728},
  {"model": "Claude Sonnet 5.5", "score": 0.721},
  {"model": "Claude Opus 5.5", "score": 0.716},
  {"model": "DeepSeek V4.1 Flash", "score": 0.67},
];

const board: Leaderboard = {
  benchmark: "marketchartbench",
  url: "https://arxiv.org/abs/2612.32316",
  feed: "https://arxiv.org/pdf/2612.32316",
  static: "paper",
  terms: "The authors publish the aggregate results in the benchmark paper.",
  headline: "Mean complete-record F1 over 40 pages. Recall and precision pool all records.",
  async fetch() { return rows.map(row => ({ ...row })); },
};
export default board;
