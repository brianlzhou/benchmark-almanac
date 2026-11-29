// Yelp Review Full five-class sentiment classification read from the live MTEB task API.
import type { Leaderboard } from './types.ts';
import { MTEB_MODEL_STATS, taskScores } from './aila-statute-retrieval.ts';

const FEED = 'https://mteb-leaderboard-backend.hf.space/v1/tasks/YelpReviewFullClassification/scores';

const board: Leaderboard = {
  benchmark: 'yelp-review-full',
  host: 'MTEB',
  url: 'https://huggingface.co/spaces/mteb/leaderboard',
  feed: FEED,
  terms: 'Public MTEB leaderboard API. Scores remain credited to MTEB and the Yelp Review authors.',
  stats: MTEB_MODEL_STATS,
  fetch: () => taskScores(FEED, 'YelpReviewFullClassification', 'accuracy', 10, 100),
};

export default board;
