// Axis Spatial ranks InSAR Regional Snow Mapping agents by their snow mapping score. Its page also publishes cost, tokens and time per task for each configuration.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { axisTaskRows, taskCostStats } from '../lib/boards/axis-agent-tasks.ts';
import index from './spatial-agent-index-2.ts';

const feed = "https://www.axisspatial.com/arena/evaluations/insar-snow";

const board: Leaderboard = {
  benchmark: "insar-snow-axis-spatial",
  stats: {
    ...taskCostStats,
    latency: { name: 'Time per task', unit: 'seconds', better: 'lower' },
    uncachedInput: { name: 'Uncached input tokens', unit: 'tokens' },
    cachedInput: { name: 'Cached input tokens', unit: 'tokens' },
    output: { name: 'Output tokens', unit: 'tokens' },
    totalTokens: { name: 'Total tokens', unit: 'tokens' },
  },
  url: "https://www.axisspatial.com/arena/evaluations/insar-snow",
  feed,
  terms: "Axis Spatial permits reuse of scores and charts with credit and a link to the source page. https://www.axisspatial.com/arena/methodology/data-policy The public evaluation page is allowed in robots.txt.",
  host: 'Axis Spatial',
  harnesses: 'system',
  reference: ['Terminus-2'],
  exactMetrics: Object.keys(taskCostStats),
  retainParticipants: true,
  aliases: index.aliases,
  async fetch() {
    return axisTaskRows(await fetchText(feed), 'InSAR Regional Snow Mapping');
  },
};

export default board;
