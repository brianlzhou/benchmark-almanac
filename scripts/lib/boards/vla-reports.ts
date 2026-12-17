// The December leaderboard pools results across papers for each metric.
// A median for one task may come from different papers than the next task.
// Keep the original five-value evaluations intact and list newer reports separately.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import type { MeasureColumn, MeasureTable } from '../../../src/lib/measure-tables.ts';
import { bodyHooks, fetchBytes } from '../util.ts';

type Id = 'maniskill2' | 'kinetix';
const release = 'b78b206ecd327c3e1eb1a082d65845ea89d7f599';
const path = 'allenai/vla-evaluation-harness/';
const feed = 'https://media.githubusercontent.com/media/' + path + release + '/leaderboard/data/leaderboard.json';
// Git LFS object ID for leaderboard/data/leaderboard.json at this revision.
const expected = '24700ea31dcfada3a155d1c5414d5b6dd6d9858b8b6356f93c7454fa036f3af8';
const current = 'https://allenai.github.io/vla-evaluation-harness/leaderboard/data.json';

// The two importers share a snapshot within a sync. The field watch must
// still see each body on both boards, including the second read.
const captures = new Map<string, Promise<string>>();
async function snapshot<T>(url: string): Promise<T> {
  let pending = captures.get(url);
  if (!pending) {
    pending = fetchBytes(url).then(data => {
      const body = Buffer.from(data);
      if (url === feed && createHash('sha256').update(body).digest('hex') !== expected) {
        throw new Error('VLA paper release changed');
      }
      return body.toString('utf8');
    });
    captures.set(url, pending);
  }
  try {
    const raw = await pending;
    for (const hook of bodyHooks) hook(url, raw);
    return JSON.parse(raw);
  } catch (error) {
    captures.delete(url);
    throw error;
  }
}

const maniTasks = {
  pickCube: 'PickCube', stackCube: 'StackCube', pickSingleYcb: 'PickSingleYCB',
  pickSingleEgad: 'PickSingleEGAD', pickClutterYcb: 'PickClutterYCB',
};
const delays = ['d0', 'd1', 'd2', 'd3', 'd4'];
// FASTER v3, Appendix F.3, Table 11. These seven values are duplicated
// in the feed. No other paper or method has an approved mapping.
const fasterRates = new Map([
  ['Naive Async', 49.2], ['BID', 55.3], ['Inference-time RTC', 61.4], ['Training-Time RTC', 72.6],
  ['REMAC', 77.9], ['VLASH', 81.3], ['FASTer', 86.9],
]);
const columns = {
  kinetix: ['overall', ...delays],
  maniskill2: ['overall', 'Excavate', 'Fill', 'Hang', 'LiftCube', 'MoveBucket', 'OpenCabinetDoor',
    'OpenCabinetDrawer', 'PegInsertionSide', 'PickClutterYCB', 'PickCube', 'PickSingleEGAD',
    'PickSingleYCB', 'PlugCharger', 'Pour', 'PushChair', 'PushCube', 'StackCube', 'TurnFaucet'],
};

interface Entry {
  benchmark: string;
  display_name: string;
  name_in_paper: string;
  weight_type: string;
  reported_paper: string;
  overall_score: number | null;
  task_scores: Record<string, number>;
  suite_scores: Record<string, number>;
}

function valid(n: number) {
  return Number.isFinite(n) && n >= 0 && n <= 100;
}

export function paperRows(id: Id, entries: Entry[]): LeaderboardRow[] {
  const rows: LeaderboardRow[] = [];
  for (const e of entries) {
    if (e.benchmark !== id) continue;
    let score: number;
    let metrics: Record<string, number>;
    if (id === 'kinetix') {
      // Soft RTC Table I only gives averages across delays. The separate
      // comparison shows all six of those runs in the paper's own units.
      if (e.task_scores.reported_avg != null && !Object.keys(e.suite_scores).length) continue;
      const d = e.suite_scores;
      if (Object.keys(d).length !== 5 || !delays.every(key => valid(d[key]))) {
        throw new Error('Kinetix needs all five individual delay settings');
      }
      score = d.d0;
      metrics = { d1: d.d1, d2: d.d2, d3: d.d3, d4: d.d4 };
    } else {
      if (e.overall_score === null) continue;
      score = e.overall_score;
      metrics = Object.fromEntries(Object.entries(maniTasks).map(([key, task]) => [key, e.task_scores[task]]));
      const values = Object.values(metrics);
      if (Object.keys(e.task_scores).length !== 5 || !values.every(valid) ||
          Math.abs(values.reduce((a, b) => a + b, 0) / 5 - score) > 1e-9) {
        throw new Error('ManiSkill2 task set or mean changed');
      }
    }
    const link = e.reported_paper;
    // ACNet's table abbreviates two names. Keep AllenAI's display names
    // so the setting and the model are identical to the earlier leaderboard.
    const model = id === 'kinetix' && e.name_in_paper === 'Training-RTC' ? 'Training-Time RTC'
      : id === 'kinetix' && e.name_in_paper === 'Naïve Async' ? 'Naive Async' : e.name_in_paper;
    const suffix = e.display_name.slice(model.length);
    const source = suffix.match(/^ \(from (.+)\)$/)?.[1];
    if (!model || !e.display_name.startsWith(model) || (suffix && !source) || e.weight_type !== 'finetuned' ||
        !/^https:\/\/arxiv\.org\/abs\/\d{4}\.\d{5}$/.test(link) || !valid(score)) {
      throw new Error(id + ' invalid paper or model');
    }
    rows.push({ model, score, link, metrics, setting: source ? 'Finetuned, from ' + source : 'Finetuned' });
  }
  const count = id === 'kinetix' ? 9 : 13;
  if (rows.length !== count || new Set(rows.map(r => JSON.stringify([r.model, r.setting]))).size !== count) {
    throw new Error('Expected ' + count + ' distinct ' + id + ' paper reports');
  }
  return rows;
}

interface Metric {
  median: number;
  first_party?: number | null;
  papers: number;
  reports: Record<string, number>;
}
interface Publication {
  generated: string;
  benchmarks: Record<Id, { name: string; metrics: string[]; range: number[] }>;
  models: Record<Id, Record<string, { name: string; paper: string | null; metrics: Record<string, Metric> }>>;
  papers: Record<string, unknown>;
}

export function checkMedian(m: Metric) {
  const values = Object.values(m.reports).sort((a, b) => a - b);
  const n = values.length;
  // Validate the displayed number. Never fill a missing median from the reports.
  if (!n || n !== m.papers || !values.every(valid) || !valid(m.median) ||
      Math.abs((values[Math.floor((n - 1) / 2)] + values[Math.floor(n / 2)]) / 2 - m.median) > 1e-9) {
    throw new Error('VLA median and source reports disagree');
  }
}

export function reportTables(id: Id, data: Publication, retrieved: string): MeasureTable[] {
  const spec = data.benchmarks[id], fields = columns[id];
  const keys = id === 'kinetix' ? delays : fields;
  if (spec.name !== (id === 'kinetix' ? 'Kinetix' : 'ManiSkill2') || spec.range.join() !== '0,100' ||
      JSON.stringify(spec.metrics) !== JSON.stringify(fields) ||
      !/^\d{4}-\d\d-\d\d$/.test(data.generated) || data.generated < '2026-12-13' || data.generated > retrieved) {
    throw new Error('Review VLA leaderboard publication for ' + id);
  }
  const medians: MeasureTable['rows'] = [], reports: MeasureTable['rows'] = [];
  const names = new Set<string>();
  for (const { name: label, paper: original, metrics } of Object.values(data.models[id])) {
    if (!label || names.has(label) || !Object.keys(metrics).length || Object.keys(metrics).some(k => !fields.includes(k))) {
      throw new Error('Review VLA model or metric for ' + id);
    }
    names.add(label);
    // In FASTER Table 11, the feed repeats a single delay as "overall".
    // Retain it once under that delay and flag any new aggregate for review.
    if (id === 'kinetix' && metrics.overall) {
      const result = metrics.overall, delay = label === 'FASTer' ? 'd1' : 'd4';
      if (result.papers !== 1 || result.median !== fasterRates.get(label) ||
          result.reports['2603.19199'] !== metrics[delay]?.reports['2603.19199'] ||
          result.reports['2603.19199'] !== result.median) {
        throw new Error('Review Kinetix aggregate and delay');
      }
    }
    const papers = new Set<string>();
    for (const [field, metric] of Object.entries(metrics)) {
      checkMedian(metric);
      if (!keys.includes(field)) continue;
      if ((metric.first_party ?? null) !== (original ? metric.reports[original] ?? null : null)) {
        throw new Error('VLA first-party score disagrees with the reporting paper');
      }
      if (id === 'kinetix' && Object.hasOwn(metric.reports, '2603.19199') &&
          (field !== (label === 'FASTer' ? 'd1' : 'd4') || metric.reports['2603.19199'] !== fasterRates.get(label))) {
        throw new Error('Review FASTER Table 11 against the reported delay');
      }
      for (const paper of Object.keys(metric.reports)) {
        if (!/^\d{4}\.\d{4,5}$/.test(paper) || !data.papers[paper]) throw new Error('Missing VLA reporting paper');
        papers.add(paper);
      }
    }
    medians.push({ label, values: keys.map(k => metrics[k]?.median ?? null) });
    for (const paper of papers) {
      const setting = 'arXiv:' + paper + (paper === original ? ' (model paper)' : '');
      reports.push({ label, setting, values: keys.map(k => metrics[k]?.reports[paper] ?? null) });
    }
  }
  if (medians.length < (id === 'kinetix' ? 9 : 42) || reports.length < (id === 'kinetix' ? 11 : 50)) {
    throw new Error('Incomplete VLA paper coverage for ' + id);
  }
  const cols: MeasureColumn[] = keys.map(k => ({
    name: k === 'overall' ? 'Reported overall' : k,
    definition: k === 'overall' ? 'Overall result only where AllenAI lists one.' :
      id === 'kinetix' ? 'Solve rate at inference delay ' + k.slice(1) + '.' : 'Success rate for ' + k + '.',
    kind: 'score', unit: '%', better: 'higher',
  }));
  const caveat = id === 'kinetix'
    ? 'The FASTER paper uses delay 1 for FASTER and delay 4 for the other methods. Its entries appear under those delays only.'
    : 'Different papers may report different subsets of the tasks.';
  const common = {
    source: current, retrieved, columns: cols,
    locator: 'AllenAI VLA Evaluation Harness, ' + data.generated + ', models.' + id + ', metrics.',
    note: caveat + ' AllenAI extracts numbers from papers automatically. A repeated number can be a citation of an earlier result.',
  };
  return [
    { ...common, key: 'vla-medians', title: 'AllenAI · Median by measure', rows: medians,
      condition: 'The papers can differ between columns. Each cell shows the median AllenAI publishes for that measure. The ranking above uses individual evaluations.' },
    { ...common, key: 'vla-papers', title: 'AllenAI · Individual reports', rows: reports,
      condition: 'Each row names the paper that reports the result. AllenAI keeps the highest result if one paper gives several for the same model and measure.' },
  ];
}

export function vlaPaperBoard(id: Id, headline: string, parts: Record<string, string>): Leaderboard {
  async function fetch() {
    const body = await snapshot<{ results: Entry[] }>(feed);
    return paperRows(id, body.results);
  }
  return {
    benchmark: id, host: 'AllenAI VLA Evaluation Harness', static: 'paper',
    url: 'https://github.com/' + path + 'blob/' + release + '/leaderboard/benchmarks/' + id + '.md',
    feed, terms: 'AllenAI publishes the October 20, 2026 reports and the newer comparisons in its public VLA Evaluation Harness.', headline, parts,
    fetch,
    async fetchWithTables(_resolve, retrieved) {
      const rows = await fetch();
      return { rows, tables: { [id]: reportTables(id, await snapshot<Publication>(current), retrieved) } };
    },
  };
}
