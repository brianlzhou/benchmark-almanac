// MiniMax VIBE-Pro: four-subset comparison chart (Web, Simulation, Android, iOS) in the MiniMax-M2.5 model card.
// Headline score is the plain mean across all four published subsets.
// Values verified in two visual passes on 2026-12-10 and guarded by SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const PAGE = 'https://www.minimax.io/news/minimax-m25';
const IMAGE = 'https://huggingface.co/MiniMaxAI/MiniMax-M2.5/resolve/main/figures/bench_3.png';
const SHA256 = '0729e14ed2849d06e9f7093198adaca4eec4f8dae3198ae30a4e24f144b607b3';

const board: Leaderboard = {
  benchmark: 'vibe-pro-minimax',
  static: 'paper',
  url: PAGE,
  feed: `${IMAGE} (VIBE-Pro four subsets, transcribed 2026-12-10)`,
  headline: 'Plain mean of the four VIBE-Pro environment subsets (Web, Simulation, Android and iOS).',
  terms: 'Public MiniMax-M2.5 model card under Modified-MIT license. Benchmark Almanac credits MiniMax and links the source.',
  parts: {
    web: { name: 'Web', group: 'Environment' },
    simulation: { name: 'Simulation', group: 'Environment' },
    android: { name: 'Android', group: 'Environment' },
    ios: { name: 'iOS', group: 'Environment' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw: [string, Record<string, number>][] = [
      ['Claude Opus 4.6', { web: 40.7, simulation: 81.2, android: 54.9, ios: 45.7 }],
      ['Claude Opus 4.5', { web: 37.8, simulation: 78.8, android: 58.4, ios: 45.7 }],
      ['MiniMax M2.5', { web: 36.9, simulation: 81.4, android: 50.6, ios: 47.9 }],
      ['MiniMax M2.1', { web: 31.9, simulation: 73.1, android: 36.0, ios: 28.8 }],
      ['Gemini 3 Pro', { web: 28.5, simulation: 67.7, android: 33.1, ios: 18.1 }],
    ];
    return chartRows(
      IMAGE,
      SHA256,
      raw.map(([model, metrics]) => {
        const vals = Object.values(metrics);
        const score = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
        return { model, score, metrics };
      }),
    );
  },
};

export default board;
