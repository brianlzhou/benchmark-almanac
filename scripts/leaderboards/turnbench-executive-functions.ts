// TurnBench (Executive Functions) on Kaggle Benchmarks (zxsimon2), read through Kaggle's documented public leaderboard endpoint with the
// helper in kaggle-game-arena.ts. The board's "(Overall)" task is the score.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'turnbench-executive-functions',
  url: 'https://www.kaggle.com/benchmarks/zxsimon2/turnbench',
  feed: kaggleFeed('zxsimon2', 'turnbench'),
  terms: KAGGLE_TERMS,
  parts: {
    "creatureBattleStandardMode": "Creature Battle: Standard Mode",
    "creatureBattleResistanceMode": "Creature Battle: Resistance Mode",
    "farmGameSuperMode": "Farm Game: Super Mode",
    "creatureBattleReversalMode": "Creature Battle: Reversal Mode",
    "farmGameFarmsMode": "Farm Game: Farms Mode",
    "farmGameUrgentMode": "Farm Game: Urgent Mode",
    "farmGameSilentMode": "Farm Game: Silent Mode",
    "creatureBattleCyclingMode": "Creature Battle: Cycling Mode",
  },
  fetch: () => kaggleRows('zxsimon2', 'turnbench', "(Overall)", 1, {
    "creatureBattleStandardMode": { task: "Creature Battle: Standard Mode", scale: 1, interval: true },
    "creatureBattleResistanceMode": { task: "Creature Battle: Resistance Mode", scale: 1, interval: true },
    "farmGameSuperMode": { task: "Farm Game: Super Mode", scale: 1, interval: true },
    "creatureBattleReversalMode": { task: "Creature Battle: Reversal Mode", scale: 1, interval: true },
    "farmGameFarmsMode": { task: "Farm Game: Farms Mode", scale: 1, interval: true },
    "farmGameUrgentMode": { task: "Farm Game: Urgent Mode", scale: 1, interval: true },
    "farmGameSilentMode": { task: "Farm Game: Silent Mode", scale: 1, interval: true },
    "creatureBattleCyclingMode": { task: "Creature Battle: Cycling Mode", scale: 1, interval: true },
  }),
};
export default board;
