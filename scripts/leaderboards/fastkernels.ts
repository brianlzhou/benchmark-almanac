import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import { fetchText, today } from '../lib/util.ts';
import { cleanCell, parseHtmlTables } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://fastkernels.github.io/';
const threshold = 'Downstream task scores at the 0.9 threshold';
const comparisons = [
  ['qwen3Next', 'Qwen3-Next', 'Dr. Kernel Independent', 'GSM8K accuracy'],
  ['gptOss', 'gpt-oss', 'Claude Code Sequential', 'GSM8K accuracy'],
  ['flux1Dev', 'FLUX.1-dev', 'KDA Independent', 'CLIPScore'],
  ['yoloV10n', 'YOLOv10n', 'Codex Sequential', 'COCO box AP'],
] as const;
const stats: Record<string, BoardStat> = {
  coverage: { name: 'Coverage', unit: '%', better: 'higher' },
  speedup: { name: 'Mean speedup', unit: 'speedup', better: 'higher' },
  compositeScore: { name: 'Composite score', unit: 'score', better: 'higher' },
};
for (const [key, model, , metric] of comparisons) {
  const label = model + ' · ' + metric;
  const unit = metric === 'CLIPScore' ? metric : 'percentage points';
  stats[key + 'Samples'] = { name: label + ' samples', unit: 'count' };
  stats[key + 'Change'] = {
    name: label + ' change (' + unit + ')', unit: 'score',
    note: 'The project compares this deployment with the unchanged baseline at the 0.9 threshold.',
  };
}

function downstream(clip: boolean, retrieved: string): MeasureTable {
  const unit = clip ? 'CLIPScore' : 'percentage points';
  return {
    key: clip ? 'downstream-clipscore' : 'downstream-accuracy-ap',
    title: clip ? 'Downstream change in CLIPScore' : 'Downstream changes in GSM8K accuracy and COCO box AP',
    source: SITE, locator: threshold, retrieved, descriptive: true,
    condition: 'At the 0.9 threshold, the project compared each listed deployment with the unchanged baseline on the same inputs. The 95% intervals use paired bootstrap samples.',
    ...(!clip ? { note: 'Both gpt-oss runs used low reasoning effort.' } : {}),
    columns: [
      { name: 'Samples', definition: 'Number of paired inputs for this task.', unit: 'count', better: null, kind: 'stat' },
      { name: 'Change', definition: 'Task score minus the unchanged baseline score.', unit, better: null, kind: 'stat' },
      { name: 'Lower 95% bound', definition: 'Lower confidence bound for the change.', unit, better: null, kind: 'stat' },
      { name: 'Upper 95% bound', definition: 'Upper confidence bound for the change.', unit, better: null, kind: 'stat' },
    ],
    rows: [],
  };
}

function number(cell: string): number {
  if (!/^\d+\.\d+$/.test(cell) || !Number.isFinite(+cell)) throw Error('Invalid FastKernels score');
  return Number(cell);
}
const pct = (v: number) => Math.round(v * 1000) / 10;

export function fastKernels(page: string, retrieved: string) {
  const html = page.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  const main = parseHtmlTables(html).filter(t => t[0].join('|') === 'Agent|Mode|Valid|Coverage|Correctness|Speedup|Score|Rank|As-is');
  const expected = new Set(['Unchanged baseline|—', ...['AKO', 'Claude Code', 'Codex', 'Dr. Kernel', 'KDA']
    .flatMap(agent => [agent + '|Independent', agent + '|Sequential'])]);
  if (main.length !== 1 || main[0].length !== expected.size + 1) throw Error('Review FastKernels deployments');
  const rows: LeaderboardRow[] = main[0].slice(1).map(row => {
    const [model, setting, , cov, corr, speed, composite] = row;
    if (row.length !== 9 || !expected.delete(model + '|' + setting)) throw Error('Review FastKernels deployment');
    const coverage = number(cov), correctness = number(corr);
    const speedup = number(speed.replace(/(?:&times;|×)$/, ''));
    if (coverage > 1 || correctness > 1 || !speedup || !/(?:&times;|×)$/.test(speed)) throw Error('Invalid FastKernels rates');
    return { model, setting, score: pct(correctness), metrics: { coverage: pct(coverage), speedup, compositeScore: number(composite) } };
  });

  // Only four individual deployments have paired task comparisons. Their intervals
  // describe changes on those tasks, never the agent's overall correctness.
  const blocks = (html.match(/<details\b[^>]*>[\s\S]*?<\/details>/gi) ?? [])
    .filter(block => cleanCell(block.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i)?.[1] ?? '') === threshold);
  if (blocks.length !== 1 || !cleanCell(blocks[0]).endsWith('Changes are relative to the unchanged baseline, with paired bootstrap intervals. Accuracy and box AP changes are in percentage points. Both gpt-oss runs used low reasoning effort.')) {
    throw Error('Review FastKernels comparison scope');
  }
  const detail = parseHtmlTables(blocks[0]);
  if (detail.length !== 1 || detail[0].length !== comparisons.length + 1 ||
      detail[0][0].join('|') !== 'Model|Deployment|Metric|Samples|Change (95% CI)') throw Error('Review FastKernels comparison table');

  const points = downstream(false, retrieved), clip = downstream(true, retrieved);
  for (const [key, model, deployment, metric] of comparisons) {
    const match = detail[0].filter(r => r[0] === model && r[1] === deployment && r[2] === metric);
    if (match.length !== 1 || match[0].length !== 5) throw Error('Review FastKernels comparison identity');
    const [, , , n, interval] = match[0];
    const samples = Number(n.replaceAll(',', ''));
    const limits = interval.replace(/&minus;|−/g, '-').match(/^([+-]\d+\.\d+) \(([+-]\d+\.\d+), ([+-]\d+\.\d+)\)$/);
    if (!/^[1-9]\d{0,2}(?:,\d{3})*$/.test(n) || !Number.isSafeInteger(samples) || !limits) throw Error('Invalid FastKernels comparison');
    const [change, low, high] = limits.slice(1).map(Number);
    if (![change, low, high].every(Number.isFinite) || low > change || change > high || low >= high ||
        (metric !== 'CLIPScore' && (low < -100 || high > 100))) throw Error('Invalid FastKernels interval');
    const row = rows.find(r => r.model + ' ' + r.setting === deployment);
    if (!row?.metrics) throw Error('Missing FastKernels deployment');
    Object.assign(row.metrics, { [key + 'Samples']: samples, [key + 'Change']: change, [key + 'ChangeLow']: low, [key + 'ChangeHigh']: high });
    // The benchmark page normally displays only an agent's best run.
    (metric === 'CLIPScore' ? clip : points).rows.push({ label: model, setting: deployment + ' · ' + metric, values: [samples, change, low, high] });
  }
  return { rows, tables: { fastkernels: [points, clip] } };
}

export default {
  benchmark: 'fastkernels',
  static: 'paper',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official FastKernels project leaderboard (arXiv:2605.23215).',
  headline: 'Kernel correctness rate (%) across GPU kernel generation agents from the official FastKernels leaderboard, with Coverage, Speedup, and composite Score in stats.',
  stats,
  async fetch() { return fastKernels(await fetchText(SITE), today()).rows; },
  async fetchWithTables(_resolve, retrieved) { return fastKernels(await fetchText(SITE), retrieved); },
} satisfies Leaderboard;
