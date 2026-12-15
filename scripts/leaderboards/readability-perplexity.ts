// Perplexity Readability evaluation: Readability column of the Sonar evaluation table image in Perplexity's release post.
// Values verified in two visual passes on 2026-12-10 and guarded by SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const PAGE = 'https://www.perplexity.ai/hub/blog/meet-new-sonar';
const IMAGE = 'https://cdn.sanity.io/images/aqo64vfr/production/a41eb1f0e165d9b09e03c0276198bd5ea5fa7027-3840x2288.png';
const SHA256 = 'a4ec7a6fa62c9361b63d999cd48762cdaa7847b766eaec0546cfbeaae25fbb0c';

const board: Leaderboard = {
  benchmark: 'readability-perplexity',
  static: 'paper',
  url: PAGE,
  feed: `${IMAGE} (Readability column, transcribed 2026-12-10)`,
  terms: 'Public Perplexity release blog chart. Benchmark Almanac credits Perplexity and links the source.',
  async fetch(): Promise<LeaderboardRow[]> {
    return chartRows(IMAGE, SHA256, [
      { model: 'Sonar', score: 85.9 },
      { model: 'Claude 3.5 Sonnet (snapshot unspecified)', score: 84.5 },
      { model: 'GPT-4o mini (snapshot unspecified)', score: 84.3 },
      { model: 'GPT-4o (snapshot unspecified)', score: 81.3 },
      { model: 'Claude 3.5 Haiku', score: 79.1 },
      { model: 'Llama 3.3 70B Instruct', score: 71.4 },
      { model: 'Gemini 2.0 Flash (snapshot unspecified)', score: 67.9 },
    ]);
  },
};

export default board;
