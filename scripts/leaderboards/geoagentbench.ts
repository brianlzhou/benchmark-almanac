import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { axisRows, axisStats } from '../lib/boards/axis-spatial.ts';

const feed = 'https://www.axisspatial.com/arena/evaluations/geoagentbench';
const board: Leaderboard = {
  benchmark: 'geoagentbench',
  url: feed,
  feed,
  terms: 'Axis Spatial permits score reuse with credit, page URL and access date under its data policy; robots.txt allows the evaluation page.',
  host: 'Axis Spatial',
  harnesses: 'system',
  reference: ['Terminus-2'],
  aliases: {
    'Nemotron 3.5 Super VL 120B': 'nemotron-3-5-super-vl',
    'Nemotron 3 Nano Omni 30B': 'nemotron-3-nano-omni-30b-a3b',
    'Nemotron 3.5 Lightning 30B': 'nemotron-3-5-lightning-30b-a3b',
  },
  headline: 'Axis Spatial reports the share of tasks passed in its GeoAgentBench evaluation. Cost and token figures average attempts, including failures.',
  stats: { ...axisStats, timeMinutes: { name: 'Mean time per task', unit: 'minutes', better: 'lower' } },
  exactMetrics: [...Object.keys(axisStats), 'latency', 'timeMinutes'],
  chart: {
    title: 'Score vs. cost per task',
    x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'GeoAgentBench score', unit: '%', better: 'higher' },
  },
  async fetch() { return axisRows(await fetchText(feed), 'geoagentbench'); },
};
export default board;
