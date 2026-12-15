import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { axisRows, axisStats } from '../lib/boards/axis-spatial.ts';
import index from './spatial-agent-index-2.ts';

const feed = 'https://www.axisspatial.com/arena/evaluations/earth-bench';
const board: Leaderboard = {
  benchmark: 'earth-bench-2',
  harnesses: 'system',
  reference: ['Terminus-2'],
  url: feed,
  feed,
  terms:
    'Axis Spatial excludes picture questions from this agent ranking. Axis Spatial permits reuse of scores and charts with credit and a link to the source page. https://www.axisspatial.com/arena/methodology/data-policy The public evaluation page is allowed in robots.txt.',
  host: 'Axis Spatial',
  aliases: index.aliases,
  headline: 'Axis Spatial reports the share of tasks passed in its Earth-Bench V2 evaluation. Cost and token figures average attempts, including failures.',
  stats: { ...axisStats, latency: { name: 'Mean time per task', unit: 'seconds', better: 'lower' } },
  exactMetrics: [...Object.keys(axisStats), 'latency', 'timeMinutes'],
  chart: {
    title: 'Score vs. cost per task',
    x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Earth-Bench V2 score', unit: '%', better: 'higher' },
  },
  async fetch() { return axisRows(await fetchText(feed), 'earth-bench'); },
};
export default board;
