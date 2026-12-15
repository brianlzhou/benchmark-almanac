// Parse the array as data. The sorted rows, CSV download and radar chart
// are alternate views of the same results.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://openraiser.github.io/CoW-Bench/';
const tasks = [
  ['SUAT', 'subjectAndAttribute', 'Subject and attribute', 'Modal'],
  ['LCED', 'localEdit', 'Local edit', 'Modal'],
  ['MCON', 'multipleConstraints', 'Multiple constraints', 'Modal'],
  ['WLIN', 'worldline', 'Worldline', 'Temporal'],
  ['SLEV', 'slowEvolution', 'Slow evolution', 'Temporal'],
  ['STOR', 'stageOrder', 'Stage order', 'Temporal'],
  ['SEPL_spatial', 'spatialPlanar', 'Spatial planar', 'Spatial'],
  ['OCCO_spatial', 'spatialOcclusionAndContainment', 'Spatial occlusion and containment', 'Spatial'],
  ['MV3D', 'multiView3D', 'Multi-view 3D', 'Spatial'],
  ['TREV', 'triggerAndEvent', 'Trigger and event', 'Modal and temporal'],
  ['LOHO', 'longHorizon', 'Long horizon', 'Modal and temporal'],
  ['ATDY', 'attributeDynamics', 'Attribute dynamics', 'Modal and temporal'],
  ['SEPL_ms', 'modalPlanar', 'Modal planar', 'Modal and spatial'],
  ['OCCO_ms', 'modalOcclusionAndContainment', 'Modal occlusion and containment', 'Modal and spatial'],
  ['SEMV', 'semanticMultiView', 'Semantic multi-view', 'Modal and spatial'],
  ['3DLO', '3DLoop', '3D loop', 'Temporal and spatial'],
  ['OCMO', 'occlusionAndMotion', 'Occlusion and motion', 'Temporal and spatial'],
  ['MAZE', '2DMaze', '2D maze', 'Temporal and spatial'],
];
const board: Leaderboard = {
  benchmark: 'cow-bench-world-models', url: feed + '#results', feed,
  terms: 'The authors publish the dynamic leaderboard on the CoW-Bench site. Table 9 of arXiv:2602.23152 gives the first 19 results.',
  headline: 'Average across all 18 subtasks, rescaled to 0–100. Each individual subtask uses the original 0–10 scale.',
  parts: Object.fromEntries(tasks.map(([, key, name, group]) => [key, { name, group, unit: 'score', better: 'higher' }])),
  async fetch() {
    const html = await fetchText(feed);
    const body = html.match(/const\s+fullLeaderboardData\s*=\s*\[([\s\S]*?)\]\s*;/)?.[1];
    if (!body) throw new Error('CoW-Bench: missing leaderboard');
    const groups = body.split(/\/\/\s*(Closed|Open)-Source (?:Video|Image)-Generation Models/);
    if (groups.length !== 9 || groups[0].trim()) throw new Error('CoW-Bench: changed model groups');
    const rows = [];
    for (let i = 1; i < groups.length; i += 2) {
      const data = groups[i + 1].trim().replace(/,$/, '').replace(/([{,]\s*)(\w+)\s*:/g, '$1"$2":');
      const entries: ({ model: string; AVG: number } & Record<string, number>)[] = JSON.parse('[' + data + ']');
      for (const item of entries) {
        const metrics: Record<string, number> = {};
        let sum = 0;
        for (const [source, key] of tasks) {
          const v = item[source];
          if (!Number.isFinite(v) || v < 0 || v > 10) throw new Error('CoW-Bench: invalid ' + source);
          metrics[key] = v;
          sum += v;
        }
        if (typeof item.model !== 'string' || Object.keys(item).length !== 20 ||
            !Number.isFinite(item.AVG) || Math.abs(10 * sum / tasks.length - item.AVG) > 0.055) {
          throw new Error('CoW-Bench: unexpected row or aggregate');
        }
        const model = item.model === 'Qwen-Image' ? 'Qwen-Image (snapshot unspecified)' : item.model;
        rows.push({ model, score: item.AVG, open: groups[i] === 'Open', metrics });
      }
    }
    return checked(rows, 22);
  },
};
export default board;
