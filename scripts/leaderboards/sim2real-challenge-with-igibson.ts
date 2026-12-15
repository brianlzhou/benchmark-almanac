import type { Leaderboard } from './types.ts';
import { navigationFeed, navigationPage, navigationResults } from '../lib/boards/site-navigation-2020.ts';

const board: Leaderboard = {
  benchmark: 'sim2real-challenge-with-igibson', static: 'paper',
  url: navigationPage(537, 1530), feed: navigationFeed(1530),
  terms: 'The iGibson organizers publish the 2020 challenge results through the public EvalAI API.',
  headline: 'The published Total across all three navigation scenarios for each real-world or simulation challenge entry.',
  harnesses: 'system', verified: 'Verified by the challenge organizers',
  parts: {
    clean: 'Scenario 1, clean environment (SPL)',
    interactive: 'Scenario 2, interactive objects (INS)',
    dynamic: 'Scenario 3, dynamic agents (SPL)',
  },
  stats: { baseline: { name: 'EvalAI baseline', unit: 'count', note: '1 for an organizer baseline, 0 otherwise.' } },
  fetch: () => navigationResults({
    challenge: 537, tracks: [[1530, 'Challenge in Real World', 4], [1528, 'Challenge in Simulation', 7]],
    labels: ['Scenario1', 'Scenario2', 'Scenario3', 'Total'], headline: 3,
    metrics([clean, interactive, dynamic, total]) {
      if (Math.max(clean, interactive, dynamic) > 1 || total > 3) throw new Error('iGibson scale changed');
      return { clean, interactive, dynamic };
    },
  }),
};
export default board;
