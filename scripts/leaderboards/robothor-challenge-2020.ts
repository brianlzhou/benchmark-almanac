import type { Leaderboard } from './types.ts';
import { navigationFeed, navigationPage, navigationResults } from '../lib/boards/site-navigation-2020.ts';

const board: Leaderboard = {
  benchmark: 'robothor-challenge-2020', static: 'paper',
  url: navigationPage(558, 1592), feed: navigationFeed(1592),
  terms: 'AI2 publishes its RoboTHOR 2020 challenge results through the public EvalAI API.',
  headline: 'Success weighted by path length (SPL) on the simulated Test Challenge apartments, with separate RGB and RGBD entries.',
  harnesses: 'system', verified: 'Verified by the challenge organizers',
  stats: {
    success: { name: 'Success rate', unit: '%', better: 'higher' },
    proximitySPL: { name: 'SPL, proximity only', unit: 'score', better: 'higher' },
    proximitySuccess: { name: 'Success rate, proximity only', unit: '%', better: 'higher' },
    baseline: { name: 'EvalAI baseline', unit: 'count', note: '1 for an organizer baseline, 0 otherwise.' },
  },
  fetch: () => navigationResults({
    challenge: 558, tracks: [[1592, 'Test Challenge Sim RGB', 4], [1708, 'Test Challenge Sim RGBD', 4]],
    labels: ['SPL', 'Success Rate', 'SPL-Proximity Only', 'Success Rate-Proximity Only'], headline: 0,
    metrics(values) {
      if (values.some(v => v > 1)) throw new Error('RoboTHOR scale changed');
      return { success: 100 * values[1], proximitySPL: values[2], proximitySuccess: 100 * values[3] };
    },
  }),
};
export default board;
