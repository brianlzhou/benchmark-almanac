// SOCRATES (Social Cognition) on Kaggle Benchmarks (alfaxadeyembe), read through Kaggle's documented public leaderboard endpoint with the
// helper in kaggle-game-arena.ts. The board's "(Overall)" task is the score.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'socrates-social-cognition',
  url: 'https://www.kaggle.com/benchmarks/alfaxadeyembe/socrates',
  feed: kaggleFeed('alfaxadeyembe', 'socrates'),
  terms: KAGGLE_TERMS,
  parts: {
    "socratesSocialCueInterpretation": "Social Cue Interpretation",
    "socratesNegotiationAndCommonGround": "Negotiation and Common Ground",
    "socratesTheoryOfMind": "Theory of Mind",
    "socratesSocialRisk": "Social Risk",
    "socratesCooperation": "Cooperation",
  },
  fetch: () => kaggleRows('alfaxadeyembe', 'socrates', "(Overall)", 1, {
    "socratesSocialCueInterpretation": { task: "SOCRATES Social Cue Interpretation", scale: 1 },
    "socratesNegotiationAndCommonGround": { task: "SOCRATES Negotiation and Common Ground", scale: 1 },
    "socratesTheoryOfMind": { task: "SOCRATES Theory of Mind", scale: 1 },
    "socratesSocialRisk": { task: "SOCRATES Social Risk", scale: 1 },
    "socratesCooperation": { task: "SOCRATES Cooperation", scale: 1 },
  }),
};
export default board;
