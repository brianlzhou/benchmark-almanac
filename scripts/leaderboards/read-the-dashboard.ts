// Read the Dashboard on Kaggle Benchmarks (yaroslavperventsev), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'read-the-dashboard',
  url: 'https://www.kaggle.com/benchmarks/yaroslavperventsev/read-the-dashboard',
  feed: kaggleFeed('yaroslavperventsev', 'read-the-dashboard'),
  terms: KAGGLE_TERMS,
  parts: {
    readDashboard: "Read the dashboard",
    incidents: "Incidents",
  },
  fetch: () => kaggleRows('yaroslavperventsev', 'read-the-dashboard', "(Overall)", 100, {
    readDashboard: { task: "Read the Dashboard", scale: 100 },
    incidents: { task: "read-the-dashboard-incidents", scale: 100 },
  }),
};

export default board;
