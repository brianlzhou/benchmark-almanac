import type { Leaderboard } from './types.ts';
import { speechOverview, speechSource } from '../lib/boards/speech-anti-spoofing.ts';

const board: Leaderboard = {
  benchmark: 'speech-anti-spoofing-arena',
  ...speechSource,
  verified: 'The maintainers reran inference or checked the submitted scores, as shown in each setting.',
  headline: 'The Arena averages error rates across active datasets each published detector ran. It omits training overlaps and ranks unpublished systems separately.',
  stats: {
    params: { name: 'Parameters', unit: 'billions' },
    rank: { name: 'Aggregate rank', unit: 'count', better: 'lower' },
    pooled: { name: 'Pooled error', unit: '%', better: 'lower', note: 'The Arena weights datasets by trial count and charges 50% for missing datasets.' },
    pooledRank: { name: 'Pooled rank', unit: 'count', better: 'lower' },
  },
  chart: {
    title: 'By model size',
    x: { key: 'params', label: 'Parameters', unit: 'billions', log: true, better: 'lower' },
    y: { key: 'score', label: 'Aggregate error', unit: '%', better: 'lower' },
  },
  async fetch() {
    const { rows, parts } = await speechOverview();
    board.parts = parts;
    board.exactMetrics = ['pooled', 'params', ...Object.keys(parts)];
    return rows;
  },
};

export default board;
