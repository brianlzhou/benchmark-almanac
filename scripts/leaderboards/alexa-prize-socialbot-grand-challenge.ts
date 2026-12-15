import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';

// Amazon Science, Alexa Prize SocialBot Grand Challenge 4, 2021 finals announcement, podium results.
const rows: LeaderboardRow[] = [
  {
    model: 'Alquist',
    score: 3.28,
    metrics: { duration: 854 },
    harness: 'Alquist',
    setting: 'Grand Challenge 4 finals (2021)',
  },
  {
    model: 'Chirpy Cardinal',
    score: 3.25,
    metrics: { duration: 805 },
    harness: 'Chirpy Cardinal',
    setting: 'Grand Challenge 4 finals (2021)',
  },
  {
    model: 'PROTO',
    score: 3.16,
    metrics: { duration: 885 },
    harness: 'PROTO',
    setting: 'Grand Challenge 4 finals (2021)',
  },
];

const board: Leaderboard = {
  host: 'Amazon Science',
  benchmark: 'alexa-prize-socialbot-grand-challenge',
  url: 'https://www.amazon.science/academic-engagements/czech-technical-university-team-wins-alexa-prize-socialbot-grand-challenge-4',
  feed: 'https://www.amazon.science/academic-engagements/czech-technical-university-team-wins-alexa-prize-socialbot-grand-challenge-4',
  terms:
    'The result source is Amazon Science, Alexa Prize SocialBot Grand Challenge 4, 2021 finals announcement, podium results.',
  static: 'paper',
  headline:
    'Judges rated the socialbots in the fourth competition’s finals. The headline is the published mean rating out of five.',
  harnesses: 'system',
  stats: { duration: { name: 'Mean conversation duration', unit: 'seconds' } },
  async fetch() {
    return paperChartRows(board.feed, '7048d4e0a6fa3724da302c00eb9f33a2c29b047a67346ba02275992c1e94a798', rows);
  },
};
export default board;
