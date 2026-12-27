import { ytBoard } from '../lib/boards/yt-scores.ts';

export default ytBoard('hooks', {
  headline: 'Accuracy across five channels without prior examples. Each channel has equal weight. The study compares 2,943 pairs at a minimum retention gap of 0.15.',
  stats: {
    pairWeighted: { name: 'Pair-weighted accuracy', unit: '%', better: 'higher' },
    broad: { name: 'Broad accuracy', unit: '%', better: 'higher', note: 'Equal weight per channel on 8,968 pairs at a minimum gap of 0.05.' },
    broadWeighted: { name: 'Broad pair-weighted accuracy', unit: '%', better: 'higher' },
    rho: { name: 'Spearman correlation', unit: 'score', better: 'higher' },
    q4q1: { name: 'AWR Q4 minus Q1 in percentage points', unit: 'score' },
    clipCost: { name: 'Reported cost per clip', unit: 'usd', better: 'lower' },
    latency: { name: 'Latency per clip', unit: 'ms', better: 'lower' },
    pareto: { name: 'On the publisher’s Pareto frontier', unit: 'count', note: 'The publisher marks each system on its frontier with a one.' },
  },
});
