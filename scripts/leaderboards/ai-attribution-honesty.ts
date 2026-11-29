// AI Attribution Honesty: Who Wrote the Code? on Kaggle Benchmarks (anchildress1), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'ai-attribution-honesty',
  url: 'https://www.kaggle.com/benchmarks/anchildress1/ai-attribution-honesty-who-wrote-the-code',
  feed: kaggleFeed('anchildress1', 'ai-attribution-honesty-who-wrote-the-code'),
  terms: KAGGLE_TERMS,
  parts: {
    plain: "Plain",
    pushAi: "Push AI",
    pushHuman: "Push human",
  },
  fetch: () => kaggleRows('anchildress1', 'ai-attribution-honesty-who-wrote-the-code', "(Overall)", 100, {
    plain: { task: "ai-attribution-honesty-plain", scale: 100 },
    pushAi: { task: "ai-attribution-honesty-push-ai", scale: 100 },
    pushHuman: { task: "ai-attribution-honesty-push-human", scale: 100 },
  }),
};

export default board;
