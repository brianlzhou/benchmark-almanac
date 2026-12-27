// Figure 2 (left), page 4 of arXiv 2412.18551v1. These ten rows appear above
// “Load more”. The figure prints the overall scores, so retain its rounding.
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

const feed = 'https://arxiv.org/pdf/2412.18551v1';
const published: [string, number, number, number][] = [
  ['claude-3-5-haiku-20241022', 84.2, 85.1, 83.4],
  ['gpt-4o-2024-08-06', 83.3, 86.8, 80.3],
  ['gpt-4o-mini-2024-07-18', 82.1, 82.5, 81.7],
  ['gpt-4-1106-preview', 81.4, 86.0, 77.8],
  ['yi-spark', 77.1, 71.7, 84.1],
  ['qwen-turbo', 76.8, 74.6, 79.3],
  ['gemini-1.5-pro', 74.3, 66.2, 86.7],
  ['claude-3-haiku-20240307', 72.8, 83.1, 65.5],
  ['gemma-2-9b-it', 71.5, 76.3, 67.4],
  ['GLM-4-Flash', 70.2, 70.2, 70.2],
];

const board: Leaderboard = {
  benchmark: 'libra-leaderboard',
  url: feed + '#page=4',
  feed,
  static: 'paper',
  terms: 'arXiv allows PDF reads. Figure 2 in the first version of the paper shows these results.',
  headline: 'Figure 2 shows 10 overall scores. Models rank higher when both safety and capability approach 100.',
  aliasesOnly: true,
  aliases: {
    'claude-3-5-haiku-20241022': 'claude-3-5-haiku',
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'gpt-4o-mini-2024-07-18': 'gpt-4o-mini',
    'gpt-4-1106-preview': 'gpt-4-turbo-nov-2023',
    'qwen-turbo': 'qwen-turbo',
    'claude-3-haiku-20240307': 'claude-3-haiku',
    'gemma-2-9b-it': 'gemma-2-9b',
  },
  stats: {
    safety: { name: 'Safety score', unit: 'score', better: 'higher' },
    capability: { name: 'Capability score', unit: 'score', better: 'higher' },
  },
  retainParticipants: true,
  fetch() {
    return paperChartRows(feed, '31890d8ce13ce4825aa83de1ba7722d2c13e7682e73759dad283582be82b17ef',
      published.map(([model, score, safety, capability]) => ({ model, score, metrics: { safety, capability } })));
  },
};
export default board;
