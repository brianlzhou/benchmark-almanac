// PDPBench on Kaggle Benchmarks (lasseruttert), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'pdpbench',
  url: 'https://www.kaggle.com/benchmarks/lasseruttert/pdpbench',
  feed: kaggleFeed('lasseruttert', 'pdpbench'),
  terms: KAGGLE_TERMS,
  parts: {
    requestInsertion: "Request insertion",
    wholeSolution: "Whole solution",
    routeCompletion: "Route completion",
  },
  fetch: () => kaggleRows('lasseruttert', 'pdpbench', "(Overall)", 100, {
    requestInsertion: { task: "pdptw_request_insertion", scale: 100 },
    wholeSolution: { task: "pdptw_whole_solution", scale: 100 },
    routeCompletion: { task: "pdptw_route_completion", scale: 100 },
  }),
};

export default board;
