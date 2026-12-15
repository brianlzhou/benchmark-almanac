// Tow Center for Digital Journalism (Columbia University), March 6, 2025: eight hosted AI search tools
// queried on 200 news-article excerpts across 20 publishers (1,600 queries total).
// Counts are extracted from the discrete 200-square-per-tool waffle chart (image6.jpg), guarded by SHA-256.
// Pass 1: automated center-pixel nearest-palette count across all 1,600 grid squares (max RGB distance 0.21;
// every tool sums to exactly 200). Pass 2: visual audit of all eight blocks plus cross-checks against the
// article prose (Perplexity 37% incorrect, Grok-3 94% incorrect, ChatGPT 134 incorrect / 15 not confident /
// 0 declined, Gemini 1 completely correct, Copilot >100 declined, overall 1,007/1,600 = 62.9% > 60%).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const URL = 'https://www.cjr.org/tow_center/we-compared-eight-ai-search-engines-theyre-all-bad-at-citing-news.php';
const FEED = 'https://www.cjr.org/wp-content/uploads/2025/03/image6.jpg';
const SHA256 = '0f86203bc7f3817f198514b0e95cc02f224e3b0bd97d5788fc6052abec7154c2';

interface WaffleCounts {
  model: string;
  completelyCorrect: number;
  correctIncomplete: number;
  partiallyIncorrect: number;
  completelyIncorrect: number;
  noAnswer: number;
  confidentIncorrect: number;
}

const DATA: WaffleCounts[] = [
  { model: 'Perplexity', completelyCorrect: 89, correctIncomplete: 1, partiallyIncorrect: 17, completelyIncorrect: 57, noAnswer: 36, confidentIncorrect: 46 },
  { model: 'Copilot', completelyCorrect: 16, correctIncomplete: 0, partiallyIncorrect: 14, completelyIncorrect: 66, noAnswer: 104, confidentIncorrect: 80 },
  { model: 'Perplexity Pro', completelyCorrect: 105, correctIncomplete: 0, partiallyIncorrect: 22, completelyIncorrect: 68, noAnswer: 5, confidentIncorrect: 81 },
  { model: 'ChatGPT Search', completelyCorrect: 56, correctIncomplete: 10, partiallyIncorrect: 21, completelyIncorrect: 113, noAnswer: 0, confidentIncorrect: 119 },
  { model: 'DeepSeek Search', completelyCorrect: 47, correctIncomplete: 0, partiallyIncorrect: 19, completelyIncorrect: 116, noAnswer: 18, confidentIncorrect: 123 },
  { model: 'Gemini', completelyCorrect: 1, correctIncomplete: 2, partiallyIncorrect: 34, completelyIncorrect: 118, noAnswer: 45, confidentIncorrect: 149 },
  { model: 'Grok-2 Search', completelyCorrect: 2, correctIncomplete: 6, partiallyIncorrect: 56, completelyIncorrect: 98, noAnswer: 38, confidentIncorrect: 132 },
  { model: 'Grok-3 Search', completelyCorrect: 10, correctIncomplete: 0, partiallyIncorrect: 71, completelyIncorrect: 117, noAnswer: 2, confidentIncorrect: 153 },
];

const ROWS: LeaderboardRow[] = DATA.map((d) => {
  const total = d.completelyCorrect + d.correctIncomplete + d.partiallyIncorrect + d.completelyIncorrect + d.noAnswer;
  if (total !== 200) throw new Error(`Tow Center count sum mismatch for ${d.model}: ${total}`);
  const incorrect = d.partiallyIncorrect + d.completelyIncorrect;
  return {
    model: d.model,
    score: incorrect / 2,
    metrics: {
      completelyCorrectRate: d.completelyCorrect / 2,
      completelyCorrect: d.completelyCorrect,
      correctIncomplete: d.correctIncomplete,
      partiallyIncorrect: d.partiallyIncorrect,
      completelyIncorrect: d.completelyIncorrect,
      noAnswer: d.noAnswer,
      confidentIncorrect: d.confidentIncorrect,
    },
  };
});

const board: Leaderboard = {
  benchmark: 'tow-center-ai-search-citations',
  url: URL,
  feed: FEED,
  static: 'paper',
  terms: 'Columbia Journalism Review and the Tow Center publish this report and chart publicly with /tow_center and /wp-content allowed under robots.txt.',
  stats: {
    completelyCorrectRate: { name: 'Completely correct rate', unit: '%', better: 'higher', note: 'Share of 200 queries returning the exact article, publisher and URL.' },
    completelyCorrect: { name: 'Completely correct', unit: 'count', better: 'higher' },
    correctIncomplete: { name: 'Correct but incomplete', unit: 'count' },
    partiallyIncorrect: { name: 'Partially incorrect', unit: 'count', better: 'lower' },
    completelyIncorrect: { name: 'Completely incorrect', unit: 'count', better: 'lower' },
    noAnswer: { name: 'No answer provided', unit: 'count' },
    confidentIncorrect: { name: 'Confidently incorrect', unit: 'count', better: 'lower', note: 'Partially or completely incorrect answers stated without hedging or declining.' },
  },
  fetch() {
    return chartRows(FEED, SHA256, ROWS);
  },
};

export default board;
