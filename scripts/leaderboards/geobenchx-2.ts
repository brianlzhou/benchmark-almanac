// Axis Spatial ranks GeoBenchX agents by their GIS task score. Its page also publishes cost, tokens and time per task for each configuration.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { axisTaskRows, taskCostStats } from '../lib/boards/axis-agent-tasks.ts';
import index from './spatial-agent-index-2.ts';

const feed = "https://www.axisspatial.com/arena/evaluations/geobenchx";

const board: Leaderboard = {
  benchmark: "geobenchx-2",
  harnesses: 'system',
  reference: ['Terminus-2'],
  url: "https://www.axisspatial.com/arena/evaluations/geobenchx",
  feed,
  terms: "Axis Spatial permits reuse of scores and charts with credit and a link to the source page. https://www.axisspatial.com/arena/methodology/data-policy The public evaluation page is allowed in robots.txt.",
  parts: { solvable: 'Solvable tasks', correctRejection: 'Correct rejection' },
  stats: {
    ...taskCostStats,
    impossibleAnswered: { name: 'Impossible answered', unit: '%' },
    solvableRefused: { name: 'Solvable refused', unit: '%' },
    latency: { name: 'Time per task', unit: 'seconds', better: 'lower' },
    uncachedInput: { name: 'Uncached input', unit: 'tokens' },
    cachedInput: { name: 'Cached input', unit: 'tokens' },
    output: { name: 'Output', unit: 'tokens' },
    totalTokens: { name: 'Total tokens', unit: 'tokens' },
  },
  host: 'Axis Spatial',
  exactMetrics: Object.keys(taskCostStats),
  retainParticipants: true,
  aliases: index.aliases,
  async fetch() {
    return axisTaskRows(await fetchText(feed), 'GeoBenchX');
  },
};

export default board;
