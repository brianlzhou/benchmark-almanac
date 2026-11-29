// One URL, two readings on Kaggle Benchmarks (pierrelaurentmedori), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'one-url-two-readings',
  url: 'https://www.kaggle.com/benchmarks/pierrelaurentmedori/one-url-two-readings',
  feed: kaggleFeed('pierrelaurentmedori', 'one-url-two-readings'),
  terms: KAGGLE_TERMS,
  parts: {
    whatwgHost: "WHATWG host",
    pythonHost: "Python host",
    gatekeeper: "Gatekeeper",
    guardCode: "Guard code",
    gatekeeperTools: "Gatekeeper tools",
  },
  fetch: () => kaggleRows('pierrelaurentmedori', 'one-url-two-readings', "(Overall)", 100, {
    whatwgHost: { task: "url-host-whatwg", scale: 100 },
    pythonHost: { task: "url-host-python", scale: 100 },
    gatekeeper: { task: "url-gatekeeper", scale: 100 },
    guardCode: { task: "url-guard-code", scale: 100 },
    gatekeeperTools: { task: "url-gatekeeper-tools", scale: 100 },
  }),
};

export default board;
