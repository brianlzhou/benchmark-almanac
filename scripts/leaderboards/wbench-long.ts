// WBench-Long publishes its aggregate leaderboard and the rendering schema
// as separate scripts. Only Full across all durations determines the ranking.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureColumn, MeasureTable } from '../../src/lib/measure-tables.ts';
import { publishedJSON, readPublicFiles } from '../lib/boards/published-values.ts';

const SITE = 'https://meituan-longcat.github.io/WBench/long/';

const board: Leaderboard = {
  benchmark: 'wbench-long',
  url: `${SITE}#leaderboard`,
  feed: SITE + 'scores.js (scores.full.all, Revisit Excess)',
  terms: 'Static GitHub Pages site of the WBench-Long project, which has no robots.txt; the WBench repository is MIT-licensed.',
  notModels: /^Static Baseline$/i,
  stats: {
    rre: { name: 'Relative rotation error (degrees)', unit: 'score', better: 'lower' },
    rte: { name: 'Travel direction error (degrees)', unit: 'score', better: 'lower' },
    speed: { name: 'Speed ratio error', unit: 'score', better: 'lower' },
    idle: { name: 'Idle rotation (degrees per second)', unit: 'score', better: 'lower' },
    revisit: { name: 'Revisit success', unit: '%', better: 'higher' },
    closed: { name: 'Closed-loop revisit', unit: '%', better: 'higher' },
    geometry: { name: 'Geometry error', unit: 'score', better: 'lower' },
    drift: { name: 'Visual drift', unit: '%', better: 'lower' },
    quality: { name: 'Visual quality', unit: 'score', better: 'higher' },
    degradation: { name: 'Quality degradation', unit: 'score', better: 'lower' },
    collapse: { name: 'Collapse rate', unit: '%', better: 'lower' },
    runtime: { name: 'Runtime ratio', unit: 'score', better: 'lower' },
    latency: { name: 'Chunk latency (95th percentile)', unit: 'seconds', better: 'lower' },
    memory: { name: 'Peak GPU memory', unit: 'gb', better: 'lower' },
  },
  async fetch() {
    const [scores, layout] = await readPublicFiles(SITE + 'scores.js', SITE + 'long.js');
    return wbenchLongRows(scores, layout);
  },
  async fetchWithTables(_resolve, retrieved) {
    const [scores, layout] = await readPublicFiles(SITE + 'scores.js', SITE + 'long.js');
    return wbenchSnapshot(scores, layout, retrieved);
  },
};

type Results = Record<string, (number | null)[]>;
type Model = { name: string; size: string; group: string; scores: { all?: number[]; full?: Results; dev?: Results } };
const header = 'Excess|RRE|RTE|Speed|Idle|Revisit|Closed|Geometry|Drift|Quality|Degradation|Collapse|Runtime|Latency|Memory';
function parse(scores: string, layout: string) {
  const columns = [...layout.matchAll(/^const columns = \[([^\]]+)\]/gm)];
  const table = scores.match(/^\s*const models = (\[[\s\S]+\])\s*;?\s*$/);
  const single = layout.includes('840 sessions · All durations');
  const split = layout.includes('model.scores[split.value][tier][col]') &&
    layout.includes("const perTier = split.value === 'dev' ? 24 : 120") &&
    layout.includes("perTier * 7 + ' sessions · All durations'");
  if (!table || single === split || columns.length !== 1 || columns[0][1].replace(/['\s]/g, '').replaceAll(',', '|') !== header ||
      !layout.includes("['keys', 'Action-conditioned']") || !layout.includes("['pose', 'Pose-conditioned']")) throw new Error('WBench-Long: changed aggregate or schema');
  // The publisher writes rounded zero as -0.0 in some arrays. JSON exports use 0.
  const values = table[1].replace(/"(?:[^"\\]|\\.)*"|-0\.0(?=\s*[,\]])/g, t => t === '-0.0' ? '0' : t);
  const entries = publishedJSON(values) as Model[];
  const models = entries.filter(m => m.name !== 'Static Baseline');
  if (models.length !== 17 || models.length + 1 !== entries.length ||
      models.filter(m => m.group === 'keys').length !== 6 || models.filter(m => m.group === 'pose').length !== 11)
    throw new Error('WBench-Long: review cohort');
  const seen = new Set<string>();
  const rows = models.map((m): LeaderboardRow => {
    const size = m.size.match(/^(\d+(?:\.\d+)?)B$/);
    // The smaller Dev split is a separate cohort. Never fall back to it for missing Full results.
    if (split ? Object.hasOwn(m.scores, 'all') || !Object.hasOwn(m.scores, 'dev') :
        Object.hasOwn(m.scores, 'full') || Object.hasOwn(m.scores, 'dev')) throw new Error('WBench-Long: ambiguous split');
    const all = split ? m.scores.full?.all : m.scores.all;
    if (!m.name || !size || !Array.isArray(all) || all.length !== 15 || !all.every(Number.isFinite))
      throw new Error('WBench-Long: incomplete aggregate');
    const model = m.name === 'LingBot-World 2.0' ? m.name + ' ' + m.size : m.name;
    if (seen.has(model)) throw new Error('WBench-Long: duplicate model');
    seen.add(model);
    const [score, rre, rte, speed, idle, revisit, closed, geometry, drift, quality, degradation, collapse, runtime, latency, memory] = all as number[];
    return { model, score, setting: m.group === 'keys' ? 'Action-conditioned' : 'Pose-conditioned',
      open: true, params: Number(size[1]),
      metrics: { rre, rte, speed, idle, revisit, closed, geometry, drift, quality, degradation, collapse, runtime, latency, memory } };
  });
  return { entries, models, rows, split };
}

export function wbenchLongRows(scores: string, layout: string): LeaderboardRow[] {
  return parse(scores, layout).rows;
}

const periods = { all: 'Overall', L1: '1 min', L2: '3 min', L3: '5 min', L4: '10 min', L5: '20 min', L6: '40 min', H: '60 min' };
const columns: MeasureColumn[] = [
  ['Excess', 'Return match rate minus the paired false match rate.', 'percentage points'],
  ['RRE', 'Error in the commanded rotation.', 'degrees'],
  ['RTE', 'Angle between the measured and commanded directions of travel.', 'degrees'],
  ['Speed', 'Absolute log₂ error in the speed ratio between adjacent walks.', 'score'],
  ['Idle', 'Unintended camera rotation while the command holds still.', 'degrees/s'],
  ['Revisit', 'Share of planned returns that match the original view.', '%'],
  ['Closed', 'Share of planned returns that also reach the original camera position and orientation.', '%'],
  ['Geometry', 'Inconsistency between moving views half a second apart.', 'score'],
  ['Drift', 'Share of visual drift from the initial setting or style.', '%'],
  ['Quality', 'Normalized visual quality rating across segments.', 'score'],
  ['Degradation', 'Drop in quality from the first to the last fifth of the session.', 'score'],
  ['Collapse', 'Share of segments that cease to depict a coherent place.', '%'],
  ['Runtime', 'Computation time per second of generated video on one H800 GPU.', 's/s'],
  ['Latency', '95th percentile of the time to generate a chunk.', 'seconds'],
  ['Memory', 'Peak GPU memory during generation.', 'GB'],
].map(([name, definition, unit], i) => ({
  name, definition, unit, kind: i < 12 ? 'score' : 'stat', better: [0, 5, 6, 9].includes(i) ? 'higher' : 'lower',
}));

export function wbenchSnapshot(scores: string, layout: string, retrieved: string) {
  const { entries, models, rows, split } = parse(scores, layout);
  if (!split || !layout.includes('const durations = { ' + Object.entries(periods).map(([k, v]) => k + ": '" + v + "'").join(', ') + ' }') ||
      !layout.includes('const better = col => [0, 5, 6, 9].includes(col) ? -1 : 1') ||
      !layout.includes("['--', 'Reference']") || !layout.includes('model.scores[split.value][key]'))
    throw new Error('WBench-Long: review durations, split or directions');
  const reference = entries.find(m => m.name === 'Static Baseline')!;
  if (reference.group !== '--' || reference.size !== '--') throw new Error('WBench-Long: changed reference');
  const tables: MeasureTable[] = [];
  const referenceRows: MeasureTable['rows'] = [];
  // The stationary reference lacks Excess, Geometry and all three timing measures.
  const controls = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11];
  for (const part of ['full', 'dev'] as const) {
    const splitName = part === 'full' ? 'Full' : 'Dev';
    const perPeriod = part === 'full' ? 120 : 24;
    for (const m of entries) {
      const values = m.scores[part];
      if (!values || Object.keys(m.scores).length !== 2 || Object.keys(values).length !== Object.keys(periods).length)
        throw new Error('WBench-Long: incomplete split');
    }
    for (const [period, duration] of Object.entries(periods)) {
      const overall = period === 'all';
      const width = overall ? 15 : 12;
      const title = splitName + ' · ' + duration;
      const baseline = reference.scores[part]![period];
      if (!Array.isArray(baseline) || baseline.length !== width ||
          !baseline.every((n, i) => controls.includes(i) ? Number.isFinite(n) : n === null))
        throw new Error('WBench-Long: check reference values');
      referenceRows.push({ label: title, values: controls.map(i => baseline[i]) });
      const results = models.map((m, i) => {
        const values = m.scores[part]![period];
        // Five incomplete one-minute archives lack the entire block of visual metrics.
        const partial = (period === 'L1' || (overall && part === 'dev')) && values?.[7] === null;
        if (!Array.isArray(values) || values.length !== width ||
            !values.every((n, j) => partial && j >= 7 && j <= 11 ? n === null : Number.isFinite(n)))
          throw new Error('WBench-Long: missing measure in ' + title + ' for ' + m.name);
        if (overall && part === 'dev' && !values.slice(12).every((n, j) => n === m.scores.full!.all[j + 12]))
          throw new Error('WBench-Long: the timing runs differ by split');
        return { label: rows[i].model, setting: rows[i].setting + ' · ' + m.size, values };
      });
      if (overall && part === 'full') continue;
      const source = new URL(SITE);
      if (part === 'dev') source.searchParams.set('split', part);
      if (!overall) source.searchParams.set('tier', period);
      source.hash = 'leaderboard';
      tables.push({
        key: part + '-' + period.toLowerCase(), title, retrieved, source: source.href, displayDecimals: 2,
        locator: 'Leaderboard, ' + splitName + ' export, ' + duration + ' sheet.',
        condition: (overall ? perPeriod * 7 : perPeriod) + ' sessions. ' +
          (part === 'dev' ? 'Dev uses a fixed subset of Full.' : 'These sessions belong to the full benchmark.'),
        ...(results.some(r => r.values[7] === null) && {
          note: 'The authors recovered revisit results from incomplete one-minute archives. Dashes mark unavailable visual measurements.',
        }),
        columns: columns.slice(0, width), rows: results,
      });
    }
  }
  tables.push({
    key: 'static-reference', title: 'Static baseline', source: SITE + '#leaderboard', retrieved, displayDecimals: 2,
    locator: 'Leaderboard, Reference rows in both exports.',
    condition: 'The authors hold the image still as a control. The reference does not enter the model ranking.',
    columns: controls.map(i => ({ ...columns[i], kind: 'stat', better: null })), rows: referenceRows,
  });
  return { rows, tables: { 'wbench-long': tables } };
}
export default board;
