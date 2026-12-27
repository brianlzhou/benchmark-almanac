import { ytBoard } from '../lib/boards/yt-scores.ts';

export default ytBoard('packaging', {
  headline: 'Accuracy on 263 title and thumbnail tests. The publisher weights each pair equally and presents both orders. Ties earn half credit.',
  stats: {
    singlePass: { name: 'Single-pass accuracy', unit: '%', better: 'higher' },
    flips: { name: 'Choice changes after reversal', unit: '%', better: 'lower' },
    bias: { name: 'Position bias in percentage points', unit: 'score' },
    clear: { name: 'Studio accuracy, gap of at least 5 points', unit: '%', better: 'higher', note: 'The 134 pairs with a watch-time share gap of at least five percentage points.' },
    strong: { name: 'Studio accuracy, gap of at least 8 points', unit: '%', better: 'higher', note: 'The 82 pairs with a watch-time share gap of at least eight percentage points.' },
    latency: { name: 'Latency', unit: 'ms', better: 'lower' },
  },
});
