// MiniMax Finance Modeling (Internal): comparison chart in the MiniMax-M2.5 Hugging Face model card.
// Values verified in two visual passes on 2026-12-10 and guarded by SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const PAGE = 'https://huggingface.co/MiniMaxAI/MiniMax-M2.5';
const IMAGE = 'https://huggingface.co/MiniMaxAI/MiniMax-M2.5/resolve/main/figures/bench_7.png';
const SHA256 = '8ff3840ebd22c220307a958a356b89c02c89bed3afb4ddadb37526c6e1be8998';

const board: Leaderboard = {
  benchmark: 'finance-modeling',
  static: 'paper',
  url: PAGE,
  feed: `${IMAGE} (Finance Modeling panel, transcribed 2026-12-10)`,
  terms: 'Public MiniMax-M2.5 model card under Modified-MIT license. Benchmark Almanac credits MiniMax and links the source.',
  async fetch(): Promise<LeaderboardRow[]> {
    return chartRows(IMAGE, SHA256, [
      { model: 'Claude Opus 4.6', score: 33.2, trials: 3 },
      { model: 'Claude Opus 4.5', score: 30.1, trials: 3 },
      { model: 'MiniMax M2.5', score: 21.6, trials: 3 },
      { model: 'GPT-5.2', score: 20.0, trials: 3 },
      { model: 'MiniMax M2.1', score: 17.3, trials: 3 },
      { model: 'Gemini 3 Pro', score: 15.0, trials: 3 },
    ]);
  },
};

export default board;
