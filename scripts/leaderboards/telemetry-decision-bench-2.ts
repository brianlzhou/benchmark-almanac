import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

// Cribl ships the whole V2 board as one JSON file in the public Hugging Face Space that renders it, so the
// importer reads that file rather than the Gradio endpoints behind the page.
const PAGE = 'https://huggingface.co/spaces/cribl-ai/TDB-V2';
const FEED = 'https://huggingface.co/spaces/cribl-ai/TDB-V2/raw/main/data/runs.json';
/** Every run has to answer the same question set, so the count is pinned and a change fails the board. */
const QUESTIONS = 6005;
const DATASET = 'core_final_tdb';
const DATASET_SHA256 = '7ea96025559503eec84804ee5736fae2d958b3dd7845c06d5e99df92d116f8af';
/** The eleven task families of version 2.0, as the feed names them. */
const AREAS: Record<string, string> = {
  'AI Agents': 'areaAgents',
  'Alert Triage': 'areaTriage',
  Detection: 'areaDetection',
  Enrichment: 'areaEnrichment',
  Normalising: 'areaNormalising',
  Observability: 'areaObservability',
  Onboarding: 'areaOnboarding',
  'Pipeline Health': 'areaPipelineHealth',
  Routing: 'areaRouting',
  'Sensitive data': 'areaSensitive',
  Vulnerability: 'areaVulnerability',
};
/** The three answer formats of version 2.0. */
const FORMATS: Record<string, string> = { boolean: 'formatBoolean', choice: 'formatChoice', score: 'formatScore' };
const DEPLOYMENTS: Record<string, string> = { api: 'API', dgx: 'Self-hosted (DGX)' };

interface Slice {
  n: number;
  accuracy: number;
  accuracyCi95: [number, number];
  nll: number;
  ece: number;
}
interface Run {
  schemaVersion: number;
  id: string;
  publishedAt: string;
  model: {
    id: string;
    displayName: string;
    vendor: string;
    openWeights: boolean;
    paramsB: number | null;
    license: string;
    deployment: string;
  };
  dataset: { name: string; datasetId: string };
  metrics: { n: number; accuracy: number; accuracyCi95: [number, number]; nll: number; ece: number; coverage: number };
  latencyMs: { p50: number; p90: number; p99: number; msPerQuestion: number; nStates: number };
  cost: { usd: number | null; usdPer1kQuestions: number | null; tokensIn: number; tokensOut: number };
  reliability?: { bin: string; confidence: number; accuracy: number; n: number }[];
  slices: Record<'taskArea' | 'questionType' | 'options' | 'stateLength' | 'source', Record<string, Slice>>;
}
function requireField(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('telemetry-decision-bench-2: ' + why);
}
function rate(value: unknown, key: string) {
  requireField(typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1, 'invalid ' + key);
  return Math.round((value as number) * 1e6) / 1e4;
}
function positive(value: unknown, key: string) {
  requireField(typeof value === 'number' && Number.isFinite(value) && value >= 0, 'invalid ' + key);
  return value as number;
}

export function parseRuns(feed: unknown): LeaderboardRow[] {
  requireField(Array.isArray(feed) && feed.length >= 20, 'short or missing feed');
  const runs = feed as Run[];
  const ids = new Set<string>();
  const names = new Set<string>();
  return runs.map(run => {
    requireField(run.schemaVersion === 1, 'feed schema changed');
    requireField(typeof run.id === 'string' && run.id.length > 0 && !ids.has(run.id), 'missing or repeated run id');
    ids.add(run.id);
    requireField(run.dataset.name === DATASET && run.dataset.datasetId === DATASET_SHA256, 'question set changed');
    requireField(run.metrics.n === QUESTIONS && run.latencyMs.nStates === QUESTIONS, 'question count changed');
    const model = run.model.displayName;
    requireField(typeof model === 'string' && model.length > 0 && !names.has(model), 'missing or repeated model name');
    names.add(model);
    const setting = DEPLOYMENTS[run.model.deployment];
    requireField(setting, 'unknown deployment: ' + run.model.deployment);
    const date = run.publishedAt.match(/^(\d{4}-\d{2}-\d{2})T/)?.[1];
    requireField(date && Number.isFinite(Date.parse(run.publishedAt)) && new Date(date).toISOString().startsWith(date), 'invalid publication date');
    requireField(typeof run.model.openWeights === 'boolean', 'missing weight disclosure');
    const score = rate(run.metrics.accuracy, 'accuracy');
    const [lo, hi] = run.metrics.accuracyCi95;
    const low = rate(lo, 'lower bound');
    const high = rate(hi, 'upper bound');
    requireField(low <= score && score <= high, 'score outside its interval');

    const metrics: Record<string, number> = {
      ece: positive(run.metrics.ece, 'calibration error'),
      nll: positive(run.metrics.nll, 'negative log-likelihood'),
      coverage: rate(run.metrics.coverage, 'coverage'),
      perQuestion: positive(run.latencyMs.msPerQuestion, 'time per question'),
      latencyP50: positive(run.latencyMs.p50, 'median latency'),
      latencyP90: positive(run.latencyMs.p90, '90th percentile latency'),
      latencyP99: positive(run.latencyMs.p99, '99th percentile latency'),
    };
    requireField(
      metrics.latencyP50 <= metrics.latencyP90 && metrics.latencyP90 <= metrics.latencyP99,
      'invalid latency range',
    );
    for (const [name, key] of Object.entries(AREAS)) {
      const part = run.slices.taskArea[name];
      requireField(part && Number.isInteger(part.n) && part.n > 0, 'missing task family: ' + name);
      metrics[key] = rate(part.accuracy, 'accuracy on ' + name);
    }
    requireField(Object.keys(run.slices.taskArea).length === Object.keys(AREAS).length, 'task families changed');
    for (const [name, key] of Object.entries(FORMATS)) {
      const part = run.slices.questionType[name];
      requireField(part && Number.isInteger(part.n) && part.n > 0, 'missing answer format: ' + name);
      metrics[key] = rate(part.accuracy, 'accuracy on ' + name);
    }
    requireField(Object.keys(run.slices.questionType).length === Object.keys(FORMATS).length, 'answer formats changed');
    requireField(
      Object.values(run.slices.questionType).reduce((sum, p) => sum + p.n, 0) === QUESTIONS,
      'answer formats do not cover the question set',
    );

    for (const [key, count] of [['tokensIn', run.cost.tokensIn], ['tokensOut', run.cost.tokensOut]] as const) {
      requireField(Number.isSafeInteger(count) && count >= 0, 'invalid token count');
      if (count > 0) metrics[key] = count;
    }
    if (run.cost.usd !== null && positive(run.cost.usd, 'run cost') > 0) metrics.runCost = run.cost.usd;
    // Cribl prices the whole run per thousand questions. Rows with no tokens were never priced, so they carry no cost.
    const per1k = run.cost.usdPer1kQuestions;
    requireField(per1k === null || (Number.isFinite(per1k) && per1k >= 0), 'invalid unit price');
    const priced = typeof per1k === 'number' && per1k > 0 && run.cost.tokensIn > 0;
    const row: LeaderboardRow = {
      model,
      setting,
      score,
      low,
      high,
      date,
      metrics,
      open: run.model.openWeights,
      preserveScorePrecision: true,
    };
    if (priced) {
      row.cost = per1k / 1000;
      row.preserveCostPrecision = true;
    }
    if (typeof run.model.paramsB === 'number' && run.model.paramsB > 0) row.params = run.model.paramsB;
    if (run.model.license && run.model.license !== 'proprietary') row.license = run.model.license;
    return row;
  });
}

// Cribl reports calibration and confidence intervals for each breakdown. Source and
// task area cover only part of the test. Never combine them into an overall score.
const GROUPS = {
  questionType: ['Answer format', QUESTIONS],
  taskArea: ['Task family', 5145],
  options: ['Number of choices', QUESTIONS],
  stateLength: ['State length', QUESTIONS],
  source: ['Source', 628],
} as const;

export function telemetrySnapshot(feed: unknown, resolve: (name: string) => string | undefined, retrieved: string) {
  const rows = parseRuns(feed);
  const runs = feed as Run[];
  const tables: MeasureTable[] = [];
  for (const group of Object.keys(GROUPS) as (keyof typeof GROUPS)[]) {
    const [title, total] = GROUPS[group];
    const names = Object.keys(runs[0].slices[group]).sort();
    requireField(names.length > 0, 'empty ' + group);
    for (const run of runs) {
      const cells = run.slices[group];
      requireField(Object.keys(cells).length === names.length &&
        names.every(name => Number.isSafeInteger(cells[name]?.n) && cells[name].n > 0 && cells[name].n === runs[0].slices[group][name].n) &&
        names.reduce((n, name) => n + cells[name].n, 0) === total, 'slice count changed for ' + group);
    }
    for (const name of names) {
      const suffix = name.replace(/^</, 'below-').replace(/\+$/, '-plus').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      tables.push({
        key: group.toLowerCase() + '-' + suffix,
        title: title + ' · ' + name,
        source: FEED,
        locator: 'Cribl TDB V2 runs.json, slices.' + group + '.' + name,
        retrieved,
        condition: 'Cribl scores this subset separately. The ' + title.toLowerCase() + ' breakdown covers ' +
          total.toLocaleString('en-US') + ' of 6,005 questions. Rows use the published deployment and run ID.',
        columns: [
          { name: 'Accuracy', definition: 'Correct answers in this subset.', unit: '%', better: 'higher', kind: 'score' },
          { name: 'Lower bound', definition: 'Lower end of the 95% accuracy interval.', unit: '%', better: null, kind: 'stat' },
          { name: 'Upper bound', definition: 'Upper end of the 95% accuracy interval.', unit: '%', better: null, kind: 'stat' },
          { name: 'NLL', definition: 'Negative log-likelihood of the correct answer.', unit: 'score', better: 'lower', kind: 'score' },
          { name: 'ECE', definition: 'Expected calibration error.', unit: 'score', better: 'lower', kind: 'score' },
          { name: 'Questions', definition: 'Number of questions in the subset.', unit: 'count', better: null, kind: 'stat' },
        ],
        rows: runs.map((run, i) => {
          const slice = run.slices[group][name];
          const [lo, hi] = slice.accuracyCi95;
          requireField(lo <= slice.accuracy && slice.accuracy <= hi, 'invalid slice interval');
          const model = resolve(rows[i].model);
          return {
            label: rows[i].model, ...(model ? { model } : {}), setting: rows[i].setting + ' · ' + run.id,
            values: [rate(slice.accuracy, name), rate(lo, name), rate(hi, name), positive(slice.nll, 'NLL'), positive(slice.ece, 'ECE'), slice.n],
          };
        }),
      });
    }
  }
  // Only a subset of the runs have a reliability diagram. Each model puts different
  // questions into each bin, so keep these diagnostics out of the subset rankings.
  const bins = ['<50', '50–60', '60–70', '70–80', '80–90', '90–95', '95–99', '99–100'];
  const calibration: MeasureTable['rows'] = [];
  for (const [i, run] of runs.entries()) {
    if (run.reliability === undefined) continue;
    const points = run.reliability;
    requireField(Array.isArray(points) && points.length === bins.length &&
      points.every((p, j) => p.bin === bins[j] && Number.isSafeInteger(p.n) && p.n > 0) &&
      points.reduce((sum, p) => sum + p.n, 0) === QUESTIONS, 'invalid reliability bins');
    const model = resolve(rows[i].model);
    for (const point of points) {
      calibration.push({
        label: rows[i].model, ...(model ? { model } : {}),
        setting: rows[i].setting + ' · ' + run.id + ' · ' + point.bin + '%',
        values: [rate(point.confidence, 'confidence'), rate(point.accuracy, 'bin accuracy'), point.n],
      });
    }
  }
  if (calibration.length) tables.push({
    key: 'reliability', title: 'Confidence and accuracy by confidence range',
    source: FEED, locator: 'Cribl TDB V2 runs.json, reliability', retrieved,
    condition: 'Each model groups its 6,005 questions by confidence. The questions in a range can differ across models.',
    note: 'Cribl reports this breakdown for some runs. Each row names the deployment, run ID and confidence range.',
    columns: [
      { name: 'Confidence', definition: 'Mean confidence in this range.', unit: '%', better: null, kind: 'stat' },
      { name: 'Accuracy', definition: 'Share of correct answers in this range.', unit: '%', better: 'higher', kind: 'score' },
      { name: 'Questions', definition: 'Number of questions in this range for this run.', unit: 'count', better: null, kind: 'stat' },
    ],
    rows: calibration,
  });
  return { rows, tables: { 'telemetry-decision-bench-2': tables } };
}


const area = (name: string): BoardPart => ({ name, group: 'Task family', unit: '%', better: 'higher' });
const format = (name: string, note: string): BoardPart => ({ name, group: 'Answer format', unit: '%', better: 'higher', note });

const board: Leaderboard = {
  benchmark: 'telemetry-decision-bench-2',
  url: PAGE,
  feed: FEED,
  terms: 'Cribl publishes the version 2.0 board and its run file in a public Hugging Face Space under the MIT license named on the Space card.',
  headline: 'Accuracy across 6,005 questions, with 95% intervals. The task families cover 5,145 questions. The source labels cover 628.',
  parts: {
    areaAgents: area('AI Agents'),
    areaTriage: area('Alert Triage'),
    areaDetection: area('Detection'),
    areaEnrichment: area('Enrichment'),
    areaNormalising: area('Normalising'),
    areaObservability: area('Observability'),
    areaOnboarding: area('Onboarding'),
    areaPipelineHealth: area('Pipeline Health'),
    areaRouting: area('Routing'),
    areaSensitive: area('Sensitive data'),
    areaVulnerability: area('Vulnerability'),
    formatBoolean: format('Boolean', 'Yes or no calls.'),
    formatChoice: format('Choice', 'Pick one of the options given with the question.'),
    formatScore: format('Score', 'Pick a level on an ordered scale, such as alert severity.'),
  },
  exactMetrics: ['tokensIn', 'tokensOut', 'runCost', 'perQuestion', 'latencyP50', 'latencyP90', 'latencyP99'],
  stats: {
    perQuestion: { name: 'Time per question', unit: 'ms', better: 'lower' },
    runCost: { name: 'Total run cost', unit: 'usd', better: 'lower' },
    tokensIn: { name: 'Total input tokens', unit: 'tokens' },
    tokensOut: { name: 'Total output tokens', unit: 'tokens' },
    ece: {
      name: 'Calibration error (ECE)',
      unit: 'score',
      better: 'lower',
      note: 'Expected calibration error between the stated confidence and how often the answer is right.',
    },
    nll: {
      name: 'Negative log-likelihood',
      unit: 'score',
      better: 'lower',
      note: 'Penalizes a low probability on the correct answer.',
    },
    coverage: { name: 'Questions answered', unit: '%', better: 'higher' },
    latencyP50: { name: 'Median latency', unit: 'ms', better: 'lower' },
    latencyP90: { name: '90th percentile latency', unit: 'ms', better: 'lower' },
    latencyP99: { name: '99th percentile latency', unit: 'ms', better: 'lower' },
  },
  measures: { ece: 'ece', nll: 'nll' },
  async fetchWithTables(resolve, retrieved) {
    const snapshot = telemetrySnapshot(await fetchJson<unknown>(FEED), resolve, retrieved);
    requireField(snapshot.tables['telemetry-decision-bench-2'].some(t => t.key === 'reliability'), 'missing reliability data');
    return snapshot;
  },
  async fetch() {
    return parseRuns(await fetchJson<unknown>(FEED));
  },
};
export default board;
