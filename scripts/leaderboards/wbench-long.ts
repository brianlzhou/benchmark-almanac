// WBench-Long publishes its aggregate leaderboard and the rendering schema
// as separate scripts. Read them as text and exclude the static reference.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const SITE = 'https://meituan-longcat.github.io/WBench/long/';

const board: Leaderboard = {
  benchmark: 'wbench-long',
  url: `${SITE}#leaderboard`,
  feed: SITE + 'scores.js (scores.all, Revisit Excess)',
  terms: 'Static GitHub Pages site of the WBench-Long project, which has no robots.txt; the WBench repository is MIT-licensed.',
  notModels: /^Static Baseline$/i,
  stats: {
    rre: { name: 'Relative rotation error', unit: 'score', better: 'lower' },
    rte: { name: 'Relative translation error', unit: 'score', better: 'lower' },
    revisit: { name: 'Revisit success', unit: '%', better: 'higher' },
    closed: { name: 'Closed-loop revisit', unit: '%', better: 'higher' },
    geometry: { name: 'Geometry error', unit: 'score', better: 'lower' },
    drift: { name: 'Visual drift', unit: '%', better: 'lower' },
    quality: { name: 'Visual quality', unit: 'score', better: 'higher' },
    degradation: { name: 'Quality degradation', unit: 'score', better: 'lower' },
    collapse: { name: 'Collapse rate', unit: '%', better: 'lower' },
    runtime: { name: 'Runtime ratio', unit: 'score', better: 'lower' },
    latency: { name: 'First-frame latency', unit: 'seconds', better: 'lower' },
    memory: { name: 'Peak GPU memory', unit: 'gb', better: 'lower' },
  },
  async fetch() {
    const scores = await fetchText(SITE + 'scores.js');
    const layout = await fetchText(SITE + 'long.js');
    return wbenchLongRows(scores, layout);
  },
};

type Model = { name: string; size: string; group: string; scores: { all: number[] } };
const header = 'Excess|RRE|RTE|Speed|Idle|Revisit|Closed|Geometry|Drift|Quality|Degradation|Collapse|Runtime|Latency|Memory';
export function wbenchLongRows(scores: string, layout: string): LeaderboardRow[] {
  const columns = [...layout.matchAll(/^const columns = \[([^\]]+)\]/gm)];
  const table = scores.match(/^\s*const models = (\[[\s\S]+\])\s*;?\s*$/);
  if (!table || columns.length !== 1 || columns[0][1].replace(/['\s]/g, '').replaceAll(',', '|') !== header ||
      !layout.includes("['keys', 'Action-conditioned']") || !layout.includes("['pose', 'Pose-conditioned']") ||
      !layout.includes('840 sessions · All durations')) throw new Error('WBench-Long: changed aggregate or schema');
  const entries: Model[] = JSON.parse(table[1]);
  const models = entries.filter(m => m.name !== 'Static Baseline');
  if (models.length !== 17 || models.length + 1 !== entries.length ||
      models.filter(m => m.group === 'keys').length !== 6 || models.filter(m => m.group === 'pose').length !== 11)
    throw new Error('WBench-Long: review cohort');
  const seen = new Set<string>();
  return models.map(m => {
    const size = m.size.match(/^(\d+(?:\.\d+)?)B$/);
    const all = m.scores.all;
    if (!m.name || !size || !Array.isArray(all) || all.length !== 15 || !all.every(Number.isFinite))
      throw new Error('WBench-Long: incomplete aggregate');
    const model = m.name === 'LingBot-World 2.0' ? m.name + ' ' + m.size : m.name;
    if (seen.has(model)) throw new Error('WBench-Long: duplicate model');
    seen.add(model);
    const [score, rre, rte, , , revisit, closed, geometry, drift, quality, degradation, collapse, runtime, latency, memory] = all;
    return { model, score, setting: m.group === 'keys' ? 'Action-conditioned' : 'Pose-conditioned',
      open: true, params: Number(size[1]),
      metrics: { rre, rte, revisit, closed, geometry, drift, quality, degradation, collapse, runtime, latency, memory } };
  });
}
export default board;
