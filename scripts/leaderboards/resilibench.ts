import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';

// ICLR conference PDF, single-page poster, center-bottom Overall Performance Results table.
const rows: LeaderboardRow[] = [
  { model: 'GPT-4o-mini', score: 50.5, setting: 'Baseline', metrics: {} },
  { model: 'GPT-4o-mini', score: 56.1, setting: 'Chain-of-thought', metrics: {} },
  { model: 'GPT-4o-mini', score: 67.7, setting: 'MDP-optimal', metrics: {} },
  { model: 'O3-0416-Global', score: 52.7, setting: 'Baseline', metrics: {} },
  { model: 'O3-0416-Global', score: 48.9, setting: 'Chain-of-thought', metrics: {} },
  { model: 'O3-0416-Global', score: 58.5, setting: 'MDP-optimal', metrics: {} },
  { model: 'Gemini-2.5-Flash (snapshot unspecified)', score: 54.3, setting: 'Baseline', metrics: {} },
  { model: 'Gemini-2.5-Flash (snapshot unspecified)', score: 51.1, setting: 'Chain-of-thought', metrics: {} },
  { model: 'Gemini-2.5-Flash (snapshot unspecified)', score: 60.1, setting: 'MDP-optimal', metrics: {} },
  { model: 'GPT-5-mini', score: 52.0, setting: 'Baseline', metrics: {} },
  { model: 'GPT-5-mini', score: 54.3, setting: 'Chain-of-thought', metrics: {} },
  { model: 'GPT-5-mini', score: 60.7, setting: 'MDP-optimal', metrics: {} },
  { model: 'Llama-3.3-70B', score: 47.8, setting: 'Baseline', metrics: {} },
  { model: 'Llama-3.3-70B', score: 43.6, setting: 'Chain-of-thought', metrics: {} },
  { model: 'Llama-3.3-70B', score: 66.1, setting: 'MDP-optimal', metrics: {} },
  { model: 'Qwen2.5-32B', score: 52.5, setting: 'Baseline', metrics: {} },
  { model: 'Qwen2.5-32B', score: 51.7, setting: 'Chain-of-thought', metrics: {} },
  { model: 'Qwen2.5-32B', score: 65.0, setting: 'MDP-optimal', metrics: {} },
  { model: 'DeepSeek-V3 (snapshot unspecified)', score: 50.0, setting: 'Baseline', metrics: {} },
  { model: 'DeepSeek-V3 (snapshot unspecified)', score: 50.0, setting: 'Chain-of-thought', metrics: {} },
  { model: 'DeepSeek-V3 (snapshot unspecified)', score: 56.8, setting: 'MDP-optimal', metrics: {} },
];

const board: Leaderboard = {
  benchmark: 'resilibench',
  url: 'https://iclr.cc/media/iclr-2026/Slides/10010130_03V4zyW.pdf',
  feed: 'https://iclr.cc/media/iclr-2026/Slides/10010130_03V4zyW.pdf',
  terms: 'The authors report the results in the ICLR poster.',
  static: 'paper',
  headline:
    'Overall workflow success rate under each of the baseline, chain-of-thought and MDP-optimal prompts. The paper allows ten conversational turns per task.',
  async fetch() {
    return paperChartRows(board.feed, '026e8656820f6e0a9a71fea010bcc7ce6b09dc17f7507eea29f724348b3b6774', rows);
  },
};
export default board;
