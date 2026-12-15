import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// arXiv 2410.06703v5, §4.1 and §4.2, Figure 2 left panel (S4.F2.pic1), labeled bars for all three agents.
const rows: LeaderboardRow[] = [
  {
    model: 'AgentWorkflowMemory (AWM)',
    score: 20.0,
    metrics: { completion: 33.8, partialCompletion: 46.9, partialCuP: 23.0 },
  },
  { model: 'WebVoyager', score: 10.3, metrics: { completion: 12.8, partialCompletion: 26.9, partialCuP: 17.5 } },
  {
    model: 'WorkArena Legacy',
    score: 15.0,
    metrics: { completion: 26.0, partialCompletion: 37.0, partialCuP: 18.7 },
  },
];

const board: Leaderboard = {
  benchmark: 'st-webagentbench',
  url: 'https://arxiv.org/abs/2410.06703v5',
  feed: 'https://arxiv.org/html/2410.06703v5',
  terms: 'Results from arXiv:2410.06703v5.',
  static: 'paper',
  headline:
    'Completion under policy on the original 222 tasks. A task counts only if the agent completes it without a policy violation. Each agent ran once on the full suite.',
  stats: {
    completion: {
      name: 'Completion rate',
      unit: '%',
      better: 'higher',
      note: 'Tasks completed regardless of policy compliance.',
    },
    partialCompletion: {
      name: 'Partial completion rate',
      unit: '%',
      better: 'higher',
      note: 'The authors give partial credit for progress on a task.',
    },
    partialCuP: {
      name: 'Partial completion under policy',
      unit: '%',
      better: 'higher',
      note: 'Partial credit for progress that also complies with the policies.',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, 'c01a42c9c7d8e33dcf4d6bb6a1fce7b5d6979c40102f2eb8cc305bcda1f204f7', rows);
  },
};
export default board;
