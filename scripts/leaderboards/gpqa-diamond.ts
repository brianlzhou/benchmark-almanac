// GPQA Diamond (Kaggle Benchmarks, by open-benchmarks): read through the helper in kaggle-game-arena.ts, Kaggle's documented
// public leaderboard endpoint. The headline is the board's "Score" column, a fraction shown here as a percentage.
// Reads both Kaggle's few-shot Diamond board and Kaggle's zero-shot Diamond board (tagged as a second source with setting Zero-shot).
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRowsWithBounds } from './kaggle-game-arena.ts';
import { kaggleSource } from '../lib/boards/kaggle.ts';
import { withCompassAcademic } from '../lib/boards/compass-academic.ts';

const board: Leaderboard = {
  benchmark: 'gpqa-diamond',
  url: 'https://www.kaggle.com/benchmarks/open-benchmarks/gpqa-few-shot-diamond-set',
  feed: kaggleFeed('open-benchmarks', 'gpqa-few-shot-diamond-set'),
  terms: KAGGLE_TERMS,
  sources: {
    'kaggle-zero-shot': {
      ...kaggleSource('open-benchmarks', 'gpqa-zero-shot-diamond-set'),
      name: 'Kaggle Benchmarks (Zero-shot)',
    },
  },
  async fetch() {
    const [fewShot, zeroShot] = await Promise.all([
      kaggleRowsWithBounds('open-benchmarks', 'gpqa-few-shot-diamond-set', 'Score', 100),
      kaggleRowsWithBounds('open-benchmarks', 'gpqa-zero-shot-diamond-set', 'Score', 100),
    ]);
    if (!zeroShot.length) throw new Error('Kaggle zero-shot GPQA Diamond board has no rows');
    return [
      ...fewShot,
      ...zeroShot.map((r) => ({ ...r, setting: r.setting ? `Zero-shot, ${r.setting}` : 'Zero-shot', source: 'kaggle-zero-shot' })),
    ];
  },
};
export default withCompassAcademic(board, 'GPQA_diamond', 'GPQA_diamond');
