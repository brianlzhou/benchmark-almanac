// The current public board and the original repository both report all
// 104 tasks with full inputs. Oracle inputs and the 103 obscured tasks
// belong to separate rankings. Pipeline scores are additional measures.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { cleanCell, guardSnapshot, parseMdTables } from '../lib/boards/np-r2-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const base = 'https://kramabench.org/';
const feed = base + 'data/benchmark_results.csv';
const repo = 'https://raw.githubusercontent.com/mitdbg/Kramabench/main/README.md';
const domains = ['Archaeology', 'Astronomy', 'Biomedical', 'Environment', 'Legal', 'Wildfire'];
const stats: Record<string, BoardStat> = {
  time: { name: 'Whole benchmark time', unit: 'seconds', better: 'lower' },
  submittedTime: { name: 'Sum of submitted task times', unit: 'seconds', better: 'lower', note: 'The authors could not verify preprocessing coverage for these times.' },
  timeSpread: { name: 'Reported time spread (±)', unit: 'seconds' },
  design: { name: 'Pipeline design', unit: '%', better: 'higher' },
  implementation: { name: 'Pipeline implementation', unit: '%', better: 'higher' },
  fullImplementation: { name: 'Pipeline implementation, full-input subtasks', unit: '%', better: 'higher' },
};
for (const name of [...domains, 'Overall', 'design', 'implementation']) {
  stats[name + 'Spread'] = { name: name[0].toUpperCase() + name.slice(1) + ' spread (±)', unit: '%' };
}
function percent(s: string, key: string, metrics: Record<string, number>) {
  const m = s.trim().match(/^(\d+(?:\.\d+)?)\s*%(?:\s*±\s*(\d+(?:\.\d+)?)%)?$/);
  if (!m || +m[1] > 100 || (m[2] && +m[2] > 100)) throw new Error('KramaBench: invalid ' + key + ' value ' + s);
  if (m[2]) {
    if (!stats[key + 'Spread']) throw new Error('KramaBench: unexpected spread ' + key);
    metrics[key + 'Spread'] = +m[2];
  }
  return +m[1];
}
function seconds(v: string) {
  const m = v.match(/^(\d+):([0-5]\d):([0-5]\d)$/);
  if (!m) throw new Error('KramaBench: unrecognized benchmark time');
  return +m[1] * 3600 + +m[2] * 60 + +m[3];
}
function name(s: string) {
  if (!s.trim()) throw new Error('KramaBench: missing model');
  return guardSnapshot(s === 'GPT-o3' ? 'o3' : s);
}
function paperRows(md: string) {
  const t = parseMdTables(md).find(g => g[0].map(cleanCell).join('|') === ['Variant', 'Model', ...domains, 'Overall'].join('|'));
  if (!t || t.length !== 19) throw new Error('KramaBench: original results changed');
  let setting = '';
  return t.slice(1).map(row => {
    const [variant, m, ...cells] = row.map(cleanCell);
    if (variant) setting = variant;
    if (!setting || cells.length !== 7) throw new Error('KramaBench: missing original result');
    const metrics: Record<string, number> = {};
    domains.forEach((key, i) => { metrics[key] = percent(cells[i], key, metrics); });
    return { model: name(m), setting, score: percent(cells[6], 'Overall', metrics), metrics, link: 'https://github.com/mitdbg/Kramabench#systems-leaderboard' };
  });
}
const board: Leaderboard = {
  benchmark: 'kramabench', url: base + '#leaderboard', feed, stats, harnesses: 'system',
  terms: 'MIT publishes the leaderboard on its project site under the MIT license. The original results are in the KramaBench repository.',
  headline: 'Overall score on the 104 public tasks with full inputs. The original repository lists three older settings. Oracle inputs and the 103 obscured tasks have separate leaderboards.',
  parts: Object.fromEntries(domains.map(name => [name, { name, group: 'Domain' }])),
  async fetch() {
    const records = parseCsv(await fetchText(feed));
    const expected = ['System', 'Models', ...domains, 'Overall', 'Overall Benchmark Time'];
    if (records.length < 29 || Object.keys(records[0]).join('|') !== expected.join('|')) throw new Error('KramaBench: changed public table');
    const entries = new Map<string, Record<string, number>>();
    const rows: LeaderboardRow[] = records.map(r => {
      const key = r.System + '/' + r.Models;
      if (!r.System || entries.has(key)) throw new Error('KramaBench: invalid system ' + key);
      const metrics: Record<string, number> = {};
      entries.set(key, metrics);
      for (const field of domains) metrics[field] = percent(r[field], field, metrics);
      const score = percent(r.Overall, 'Overall', metrics);
      const timing = r['Overall Benchmark Time'].trim();
      if (timing && timing !== 'N/A' && timing !== '–') {
        const fields = timing.replace(/†$/, '').split(' ± ');
        if (fields.length > 2) throw new Error('KramaBench: unexpected time range');
        metrics[timing.endsWith('†') ? 'submittedTime' : 'time'] = seconds(fields[0]);
        if (fields[1]) metrics.timeSpread = seconds(fields[1]);
      }
      return { model: name(r.Models), harness: r.System, score, metrics };
    });
    for (const type of ['design', 'implementation']) {
      const data = parseCsv(await fetchText(base + 'data/pipeline_' + type + '_scores.csv'));
      if (data.length < 21 || Object.keys(data[0]).join('|') !== 'System|Models|Overall') throw new Error('KramaBench: incomplete pipeline results');
      for (const r of data) {
        const scaffold = r.System.replace(/ \(full-input subtasks\)$/, '');
        const metrics = entries.get(scaffold + '/' + r.Models);
        const key = scaffold === r.System ? type : 'fullImplementation';
        if (!metrics || key in metrics || (key !== type && type !== 'implementation')) throw new Error('KramaBench: ambiguous pipeline row');
        metrics[key] = percent(r.Overall, key, metrics);
      }
    }
    return checked([...paperRows(await fetchText(repo)), ...rows], 47);
  },
};
export default board;
