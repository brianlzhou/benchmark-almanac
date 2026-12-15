// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'ernie-5.0-thinking-latest (snapshot unspecified)', score: 38.2, metrics: { hit51: 38, hit41: 47, hitSft: 39 } },
  { model: 'gpt-5.2-2025-12-11-high', score: 38.03, metrics: { hit51: 41, hit41: 49, hitSft: 43 } },
  { model: 'Pro_moonshotai_Kimi-K2-Thinking', score: 37.91, metrics: { hit51: 37, hit41: 47, hitSft: 38 } },
  { model: 'qwen-plus-2025-12-01', score: 37.84, metrics: { hit51: 41, hit41: 53, hitSft: 46 } },
  { model: 'Baichuan-M3-Plus', score: 24.29, metrics: { hit51: 31, hit41: 39, hitSft: 29 } },
  { model: 'deepcogito_cogito-v2-preview-llama-405B', score: 14.2, metrics: { hit51: 26, hit41: 28, hitSft: 21 } },
];
const board: Leaderboard = {
  headline:
    'CACS@7 measures clinical consistency across all 2,500 cases. The text gives exact overall scores for six of the 15 models. Rubric hit rates are separate measures.',
  stats: {
    hit51: { name: 'Rubric hit rate with GPT-5.1', unit: '%', better: 'higher' },
    hit41: { name: 'Rubric hit rate with GPT-4.1', unit: '%', better: 'higher' },
    hitSft: { name: 'Rubric hit rate with SFT-8B', unit: '%', better: 'higher' },
  },
  benchmark: 'clinconsensus',
  terms: 'Results from §5.2 on page 7, Table 4 and Figure 8 of arXiv:2603.02097v1. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2603.02097v1',
  feed: 'https://arxiv.org/pdf/2603.02097v1',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'af236160d49f271713cfe282949219fc9de9e29af40313ab0b6552ef67ef468b', rows);
  },
};
export default board;
