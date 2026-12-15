// Google DeepMind Gemini Robotics On-Device data scaling evaluation: SO101 and Dexmate success rates across adaptation data budgets.
// Values verified in two visual passes on 2026-12-10 and guarded by SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const PAGE = 'https://deepmind.google/models/model-cards/gemini-robotics-on-device-2/';
const IMAGE = 'https://lh3.googleusercontent.com/FreJUzJkA0wSUIk9h71G7BcAbes_XP_2H7mqt6JGg0tBcQ3tFhEdMtUQlHGzcDKBMHWTAnEpzEKKjTIYrj_4LP7cheMhStBwfHvjnatD3def_ge9=w1440';
const SHA256 = '109524948653f3bbded49cd2ceb151da29ed102c37e206bca55a5bb2e8a62ce4';

const board: Leaderboard = {
  benchmark: 'robotics-on-device-data-scaling-google',
  static: 'paper',
  url: PAGE,
  feed: `${IMAGE} (SO101 and Dexmate scaling curves, transcribed 2026-12-10)`,
  headline: 'Plain mean of SO101 and Dexmate task success rates at each adaptation data budget.',
  terms: 'Public Google DeepMind model card. Benchmark Almanac credits Google DeepMind and links the source.',
  parts: {
    so101: { name: 'SO101', group: 'Robot' },
    dexmate: { name: 'Dexmate', group: 'Robot' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    return chartRows(IMAGE, SHA256, [
      { model: 'Gemini Robotics On-Device 2', setting: 'high data (~1.7-1.95 h/task)', score: 64.45, metrics: { so101: 53.3, dexmate: 75.6 } },
      { model: 'Gemini Robotics On-Device 2', setting: 'medium data (~0.87-1.0 h/task)', score: 37.75, metrics: { so101: 33.3, dexmate: 42.2 } },
      { model: 'Gemini Robotics On-Device 2', setting: 'low data (~0.25-0.33 h/task)', score: 15.55, metrics: { so101: 6.7, dexmate: 24.4 } },
      { model: 'Gemini Robotics On-Device 1', setting: 'high data (~1.7-1.95 h/task)', score: 20.0, metrics: { so101: 6.7, dexmate: 33.3 } },
      { model: 'Gemini Robotics On-Device 1', setting: 'medium data (~0.87-1.0 h/task)', score: 11.15, metrics: { so101: 6.7, dexmate: 15.6 } },
      { model: 'Gemini Robotics On-Device 1', setting: 'low data (~0.25-0.33 h/task)', score: 6.65, metrics: { so101: 0.0, dexmate: 13.3 } },
    ]);
  },
};

export default board;
