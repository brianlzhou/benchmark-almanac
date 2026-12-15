// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'DeepSeek-R1 (snapshot unspecified)',
    score: 1168,
    harness: 'BrowserUse',
    metrics: {
      winRate: 74,
      winVs1: 56,
      battlesVs1: 9,
      winVs2: 63,
      battlesVs2: 8,
      winVs3: 90,
      battlesVs3: 10,
      winVs4: 89,
      battlesVs4: 19,
    },
  },
  {
    model: 'Llama-4-Maverick',
    score: 1117,
    harness: 'BrowserUse',
    metrics: {
      winRate: 69,
      winVs0: 44,
      battlesVs0: 9,
      winVs2: 77,
      battlesVs2: 13,
      winVs3: 75,
      battlesVs3: 8,
      winVs4: 78,
      battlesVs4: 9,
    },
  },
  {
    model: 'o4-mini',
    score: 969,
    harness: 'BrowserUse',
    metrics: {
      winRate: 48,
      winVs0: 38,
      battlesVs0: 8,
      winVs1: 23,
      battlesVs1: 13,
      winVs3: 83,
      battlesVs3: 6,
      winVs4: 50,
      battlesVs4: 10,
    },
  },
  {
    model: 'Claude 3.7 Sonnet',
    score: 907,
    harness: 'BrowserUse',
    metrics: {
      winRate: 32,
      winVs0: 10,
      battlesVs0: 10,
      winVs1: 25,
      battlesVs1: 8,
      winVs2: 17,
      battlesVs2: 6,
      winVs4: 75,
      battlesVs4: 12,
    },
    setting: 'Thinking',
  },
  {
    model: 'Gemini 2.5 Pro Preview 03-25',
    score: 840,
    harness: 'BrowserUse',
    metrics: {
      winRate: 27,
      winVs0: 11,
      battlesVs0: 19,
      winVs1: 22,
      battlesVs1: 9,
      winVs2: 50,
      battlesVs2: 10,
      winVs3: 25,
      battlesVs3: 12,
    },
  },
];
const board: Leaderboard = {
  headline:
    'Figure 2c reports bootstrapped Elo ratings from user comparisons. All agents use BrowserUse. The paper reports win fractions to two decimal places, shown here as percentages.',
  reference: ['BrowserUse'],
  stats: {
    winRate: { name: 'Mean win rate', unit: '%', better: 'higher' },
    winVs1: { name: 'Win rate vs. Llama-4', unit: '%', better: 'higher' },
    battlesVs1: { name: 'Battles vs. Llama-4', unit: 'count' },
    winVs2: { name: 'Win rate vs. o4-mini', unit: '%', better: 'higher' },
    battlesVs2: { name: 'Battles vs. o4-mini', unit: 'count' },
    winVs3: { name: 'Win rate vs. Claude 3.7', unit: '%', better: 'higher' },
    battlesVs3: { name: 'Battles vs. Claude 3.7', unit: 'count' },
    winVs4: { name: 'Win rate vs. Gemini 2.5', unit: '%', better: 'higher' },
    battlesVs4: { name: 'Battles vs. Gemini 2.5', unit: 'count' },
    winVs0: { name: 'Win rate vs. R1', unit: '%', better: 'higher' },
    battlesVs0: { name: 'Battles vs. R1', unit: 'count' },
  },
  aliases: { 'Gemini 2.5 Pro Preview 03-25': 'gemini-2-5-pro-mar-2025' },
  benchmark: 'browserarena',
  terms: 'Results from Figure 2a–d (p. 6) and Section 4.1 of arXiv:2510.02418. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2510.02418',
  feed: 'https://arxiv.org/pdf/2510.02418',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'ec06bce5693d13975700ba8620cfef1de308236b218778e6e805ef638ec4e6e7', rows);
  },
};
export default board;
