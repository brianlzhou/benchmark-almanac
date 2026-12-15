// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'ElevenLabs Scribe v2',
    score: 13.2,
    metrics: {
      bertF1: 0.936,
      quartile1: 2.0,
      quartile2: 13.9,
      quartile3: 15.0,
      quartile4: 20.0,
      bertQ1: 0.961,
      bertQ2: 0.92,
      bertQ3: 0.929,
      bertQ4: 0.938,
    },
  },
  {
    model: 'gpt-4o-transcribe (snapshot unspecified)',
    score: 38.6,
    metrics: {
      bertF1: 0.856,
      quartile1: 9.7,
      quartile2: 46.2,
      quartile3: 48.7,
      quartile4: 45.2,
      bertQ1: 0.949,
      bertQ2: 0.826,
      bertQ3: 0.826,
      bertQ4: 0.837,
    },
  },
  {
    model: 'Google Chirp 3',
    score: 39.4,
    metrics: {
      bertF1: 0.862,
      quartile1: 4.4,
      quartile2: 30.8,
      quartile3: 54.4,
      quartile4: 61.5,
      bertQ1: 0.962,
      bertQ2: 0.889,
      bertQ3: 0.819,
      bertQ4: 0.797,
    },
  },
  {
    model: 'Azure AI Speech (CLID)',
    score: 43.6,
    metrics: {
      bertF1: 0.839,
      quartile1: 17.1,
      quartile2: 46.4,
      quartile3: 54.2,
      quartile4: 52.2,
      bertQ1: 0.896,
      bertQ2: 0.839,
      bertQ3: 0.812,
      bertQ4: 0.817,
    },
  },
];
const board: Leaderboard = {
  headline:
    'Table 4 gives the mean word error rate over four language pairs. Deepgram ran only on German and English, so its result covers a different population. Tables 5 and 6 give breakdowns by difficulty quartile.',
  parts: {
    quartile1: { name: 'Difficulty Q1', unit: '%', better: 'lower' },
    quartile2: { name: 'Difficulty Q2', unit: '%', better: 'lower' },
    quartile3: { name: 'Difficulty Q3', unit: '%', better: 'lower' },
    quartile4: { name: 'Difficulty Q4', unit: '%', better: 'lower' },
  },
  stats: {
    bertF1: { name: 'BERTScore F1', unit: 'score', better: 'higher' },
    bertQ1: { name: 'BERTScore F1 Q1', unit: 'score', better: 'higher' },
    bertQ2: { name: 'BERTScore F1 Q2', unit: 'score', better: 'higher' },
    bertQ3: { name: 'BERTScore F1 Q3', unit: 'score', better: 'higher' },
    bertQ4: { name: 'BERTScore F1 Q4', unit: 'score', better: 'higher' },
  },
  benchmark: 'asr-code-switch-perle',
  terms: 'Results from Tables 4 to 6 of arXiv:2605.19069.',
  url: 'https://arxiv.org/abs/2605.19069',
  feed: 'https://arxiv.org/pdf/2605.19069',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '05b626af22aaab28d568e7a27d0d1c595e7493914a783048984646d1a3bb6238', rows);
  },
};
export default board;
