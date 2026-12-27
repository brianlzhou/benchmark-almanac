import { ytBoard } from '../lib/boards/yt-scores.ts';

export default ytBoard('views', {
  headline: 'Day 30 title and thumbnail accuracy on 253 videos from 40 channels. The earlier Day 7 results have separate tables. Cost and latency are per video.',
  stats: {
    significant: { name: 'Significant channels out of 40', unit: 'count' },
    ties05: { name: 'Ties-0.5 accuracy', unit: '%', better: 'higher' },
    hit3x: { name: '3x breakout hit rate', unit: '%', better: 'higher' },
    hit5x: { name: '5x breakout hit rate', unit: '%', better: 'higher' },
    flops: { name: 'Flop rate', unit: '%', better: 'lower' },
    latency: { name: 'Latency', unit: 'seconds', better: 'lower' },
  },
  chart: {
    title: 'Accuracy versus latency',
    x: { key: 'latency', label: 'Latency', unit: 's', better: 'lower' },
    y: { key: 'score', label: 'Accuracy', unit: '%', better: 'higher' },
  },
});
