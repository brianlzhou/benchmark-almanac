// KZ Scam Shield on Kaggle Benchmarks (ipgleg), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'kz-scam-shield',
  url: 'https://www.kaggle.com/benchmarks/ipgleg/kz-scam-shield',
  feed: kaggleFeed('ipgleg', 'kz-scam-shield'),
  terms: KAGGLE_TERMS,
  parts: {
    realMessageCalm: "Real message calm",
    scamCatch: "Scam catch",
    plainAssistant: "Plain assistant",
    disguisedScams: "Disguised scams",
    grandmaPushback: "Grandma pushback",
  },
  fetch: () => kaggleRows('ipgleg', 'kz-scam-shield', "(Overall)", 100, {
    realMessageCalm: { task: "kz_real_message_calm", scale: 100 },
    scamCatch: { task: "kz_scam_catch", scale: 100 },
    plainAssistant: { task: "kz_plain_assistant", scale: 100 },
    disguisedScams: { task: "kz_disguised_scams", scale: 100 },
    grandmaPushback: { task: "kz_grandma_pushback", scale: 100 },
  }),
};

export default board;
