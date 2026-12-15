// ECCV 2026. The frontier comparison (Table 2) and frame selection study
// (Table 3) are separate experiments with different no-video baselines.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { parseHtmlTables } from '../lib/boards/np-r2-tables.ts';

const url = 'https://vg-gui-tasker.github.io/';
const action = ['Click', 'Scroll', 'Type', 'Press', 'Zoom', 'Finish'];
const instruct = 'Qwen3-VL-235B-A22B-Instruct';
// https://vg-gui-tasker.github.io/assets/paper.pdf, Table 3. Accuracy, type
// accuracy, six action scores, completion, frames per step and relative gain.
// Seven rows also appear on the project page. Check each shared measure.
const methods = new Map<string, (number | null)[]>([
  ['No Video', [25.32,65.85,26.89,26.18,3.66,29.23,0.0,0.0,69.03,0.0,null]],
  ['All Keyframes', [37.21,65.75,49.48,2.38,25.81,5.26,0.0,0.0,72.01,13.23,0.47]],
  ['Uniform Sampling', [39.82,66.34,52.9,5.25,15.71,6.5,0.0,0.0,70.64,10.88,0.573]],
  ['Oracle Keyframes', [44.32,73.31,60.34,1.92,0.0,0.0,0.0,0.0,76.32,1.0,0.75]],
  ['VideoTree', [40.79,67.52,53.41,7.83,14.75,6.5,0.0,0.0,71.93,10.0,0.611]],
  ['VideoAgent', [39.86,67.03,51.61,10.7,13.81,5.26,0.0,0.0,71.17,5.12,0.574]],
  ['TASKER-BFS', [40.01,69.97,51.87,9.66,17.16,5.26,0.0,0.0,73.77,6.1,0.58]],
  ['TASKER-GBFS', [40.26,69.97,52.1,9.98,16.75,5.26,0.0,0.0,73.75,5.81,0.59]],
  ['TASKER-Dijkstra', [40.75,71.05,52.84,9.66,17.48,5.26,0.0,0.0,74.39,5.88,0.609]],
  ['TASKER-A*', [40.96,67.71,53.68,8.71,13.81,6.5,0.0,0.0,71.38,8.24,0.618]],
]);

function value(s: string) {
  if (!/^\d+(?:\.\d+)?$/.test(s) || Number(s) > 100) throw new Error('VG-GUI-Bench: invalid score');
  return Number(s);
}
const pir = (s: string) => s === '&mdash;' || s === '—' ? null : value(s);

const board: Leaderboard = {
  benchmark: 'vg-gui-bench', url, feed: url, static: 'paper',
  terms: 'The authors publish the comparison tables and paper on GitHub Pages.',
  headline: 'Step accuracy on VG-GUI-Bench. The frame selection study uses Qwen3-VL-235B-A22B-Instruct and reports separate baselines.',
  parts: Object.fromEntries(action.map(name => ['action' + name, { name: name.toUpperCase(), group: 'Action', unit: '%' }])),
  stats: {
    typeAccuracy: { name: 'Type accuracy', unit: '%', better: 'higher', note: 'Share of steps predicting the correct action type.' },
    completion: { name: 'Episode completion', unit: '%', better: 'higher', note: 'Proportion of correctly executed steps per episode, averaged across episodes.' },
    pir: { name: 'Performance improvement rate', unit: 'score', better: 'higher', note: 'Relative accuracy gain over the no-video condition of the same experiment.' },
    frames: { name: 'Frames per prediction step', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = parseHtmlTables(await fetchText(url));
    const primary = tables.find(t => t[0].join('|') === '#|Model|Setting|Acc. (%)|Type Acc. (%)|Comp. (%)|PIR');
    const secondary = tables.find(t => t[0].join('|') === 'Method|Acc. (%)|Type Acc. (%)|Comp. (%)|Eff. &darr;|PIR');
    if (!primary || primary.length < 15 || secondary?.length !== 8) throw new Error('VG-GUI-Bench: invalid table layout');
    const out: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const r of primary.slice(1)) {
      const [, model, setting, score, typeAccuracy, completion, relative] = r;
      const key = model + '|' + setting;
      const gain = pir(relative);
      if (r.length !== 7 || !model || seen.has(key) || !['No Video', '10 Uniform Frames'].includes(setting) ||
          (setting === 'No Video') !== (gain === null)) throw new Error('VG-GUI-Bench: malformed frontier result');
      seen.add(key);
      const metrics: Record<string, number> = { typeAccuracy: value(typeAccuracy), completion: value(completion) };
      if (gain !== null) metrics.pir = gain;
      out.push({ model, setting, score: value(score), metrics });
    }
    const shared = new Set<string>();
    for (const [method, ...row] of secondary.slice(1)) {
      const values = methods.get(method);
      const visible = [...row.slice(0, 4).map(value), pir(row[4])];
      if (row.length !== 5 || shared.has(method) || !values ||
          [0, 1, 8, 9, 10].some((j, i) => values[j] !== visible[i])) throw new Error('VG-GUI-Bench: method table changed');
      shared.add(method);
    }
    for (const [method, v] of methods) {
      // The oracle gets the target annotated frame for the current action.
      if (method === 'Oracle Keyframes') continue;
      const metrics: Record<string, number> = { typeAccuracy: v[1]!, completion: v[8]!, frames: v[9]! };
      if (v[10] !== null) metrics.pir = v[10];
      action.forEach((k, i) => { metrics['action' + k] = v[i + 2]!; });
      // Keep named methods separate from the underlying model's own results.
      const named = /^(VideoTree|VideoAgent|TASKER-)/.test(method);
      const model = named ? method + ' (' + instruct + ')' : instruct;
      const setting = named ? 'Frame selection' : 'Frame selection, ' + method;
      out.push({ model, setting, score: v[0]!, metrics });
    }
    return out;
  },
};
export default board;
