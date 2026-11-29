// STS-B (STSBenchmark) read from the live MTEB task API (cosine Spearman correlation scaled by 100).
import type { Leaderboard } from './types.ts';
import { MTEB_MODEL_STATS, taskScores } from './aila-statute-retrieval.ts';

const FEED = 'https://mteb-leaderboard-backend.hf.space/v1/tasks/STSBenchmark/scores';

const board: Leaderboard = {
  benchmark: 'sts-b',
  host: 'MTEB',
  url: 'https://huggingface.co/spaces/mteb/leaderboard',
  feed: FEED,
  terms: 'Public MTEB leaderboard API. Scores remain credited to MTEB and the STS-B authors.',
  stats: MTEB_MODEL_STATS,
  fetch: () => taskScores(FEED, 'STSBenchmark', 'cosine_spearman', 100, 100),
};

export default board;
