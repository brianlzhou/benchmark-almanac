import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { jsonAfter, nextFlight, tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://local.ai/decision';
const tests = [
  ['evalsafe_onet', 'EvalSafe-O*NET', 6582],
  ['when2call', 'When2Call', 3423],
  ['rewardbench2', 'RewardBench 2', 1763],
  ['judgebench', 'Bidirectional JudgeBench', 620],
  ['hle_multichoice', 'HLE multiple choice', 509],
] as const;
const devices = [
  ['gb10_121', 'Spark', 'DGX Spark', 'unified_meminfo_delta_gb'],
  ['rtxpro6000_96', 'RTX', 'RTX PRO 6000', 'nvml_device_delta_gb'],
] as const;
const hle = 'hle_multichoice';
const header = ['Model', 'Decision Index', 'EvalSafe', 'When2Call', 'RB2', 'JudgeBench', 'DGX Spark', 'RTX PRO 6000'];

type Evaluation = {
  n: number; errors: number; decisionScore: number; accuracy: number; brier: number; ece: number;
  accuracyByKind?: Record<string, number>; accuracyByDomain?: Record<string, number>; accuracyBySubset?: Record<string, number>;
  nonHallucinationRate?: number; macroAccuracy?: number; strictAccuracy?: number; averagedAccuracy?: number; symmetryRate?: number;
};
type Device = {
  hardwareKey: string; backend: string; quantization: string; batchSize: number; measuredAt: string;
  protocolVersion: string; vramMetric: string; energyMetric: string; byEval: Record<string, Record<string, number>>;
} & Record<string, unknown>;
type Model = {
  id: string; displayName: string; provider: string; quantization: string; license: string; parameterCountB: number;
  quality: { publicDecisionIndex: number; publicBrier: number; evals: Record<string, Evaluation> };
  byConfig: Device[];
};
type Artifact = {
  version: string; methodology: { formula: string; publicTaskCount: number; notes: string }; models: Model[];
};

type Field = [key: string, label: string, unit: string, better?: 'higher' | 'lower'];
const totals: Field[] = [
  ['medianLatencyMs', 'Latency', 'ms', 'lower'], ['p90LatencyMs', '90th percentile latency', 'ms', 'lower'],
  ['medianEnergyJ', 'Energy per decision (J)', 'score', 'lower'], ['avgPowerW', 'Mean power (W)', 'score', 'lower'],
  ['decisionsPerSec', 'Decisions per second', 'score', 'higher'], ['loadTimeS', 'Load time', 'seconds', 'lower'],
  ['baseVramGb', 'Base memory', 'gb', 'lower'], ['peakVramGb', 'Peak memory', 'gb', 'lower'],
  ['idlePowerW', 'Idle power (W)', 'score', 'lower'], ['httpLoopbackMs', 'HTTP loopback time', 'ms', 'lower'],
];
const timings: Field[] = [
  ['nTimed', 'Timed inputs', 'count'], ['medianMs', 'Median latency', 'ms', 'lower'],
  ['p90Ms', '90th percentile latency', 'ms', 'lower'], ['meanMs', 'Mean latency', 'ms', 'lower'],
  ['decisionsPerSec', 'Decisions per second', 'score', 'higher'], ['peakVramGb', 'Peak memory', 'gb', 'lower'],
  ['avgPowerW', 'Mean power (W)', 'score', 'lower'], ['medianEnergyJ', 'Median energy (J)', 'score', 'lower'],
  ['p90EnergyJ', '90th percentile energy (J)', 'score', 'lower'],
];
const extras = [
  ['evalsafe_onet', 'accuracyByKind', ['score', 'noul', 'choice']],
  ['rewardbench2', 'accuracyBySubset', ['Factuality', 'Focus', 'Math', 'Precise IF', 'Safety']],
  ['judgebench', 'accuracyByDomain', ['Coding', 'Knowledge', 'Math', 'Reasoning']],
] as const;
const extraRates = [
  [hle, 'nonHallucinationRate', 'HLE multiple choice non-hallucination rate'],
  ['rewardbench2', 'macroAccuracy', 'RewardBench 2 macro accuracy'],
  ['judgebench', 'strictAccuracy', 'JudgeBench strict accuracy'],
  ['judgebench', 'averagedAccuracy', 'JudgeBench averaged accuracy'],
  ['judgebench', 'symmetryRate', 'JudgeBench symmetry rate'],
] as const;

const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  publicBrier: { name: 'Public Brier score', unit: 'brier', better: 'lower' },
  [hle]: { name: 'HLE multiple-choice Decision Score', unit: 'score', better: 'higher', note: 'The 509-question subset has zero weight in the default index.' },
};
for (const [key, name, n] of tests) {
  if (key !== hle) parts[key] = { name, unit: 'score', better: 'higher', note: key === 'judgebench'
    ? 'Each of 620 pairs appears in both orders.' : 'Decision Score on ' + n.toLocaleString('en-US') + ' items.' };
  stats[key + 'Accuracy'] = { name: name + ' accuracy', unit: '%', better: 'higher' };
  stats[key + 'Brier'] = { name: name + ' Brier score', unit: 'brier', better: 'lower' };
  stats[key + 'ECE'] = { name: name + ' expected calibration error', unit: 'score', better: 'lower' };
  stats[key + 'Errors'] = { name: name + ' errors', unit: 'count', better: 'lower' };
}
const metricKey = (key: string, s: string) => key + '_' + s.replaceAll(' ', '');
for (const [test, , values] of extras) {
  for (const value of values) stats[metricKey(test, value)] = {
    name: tests.find(([id]) => id === test)![1] + ' accuracy, ' + value, unit: '%', better: 'higher',
  };
}
for (const [, key, name] of extraRates) stats[key] = { name, unit: '%', better: 'higher' };
for (const [, prefix, hardware] of devices) {
  for (const [field, label, unit, better] of totals) stats[prefix + field] = { name: hardware + ' · ' + label, unit, better };
  for (const [key, name] of tests) {
    for (const [field, label, unit, better] of timings) stats[prefix + key + field] = {
      name: hardware + ' · ' + name + ' · ' + label, unit, better,
    };
  }
}

function check(test: unknown, field: string): asserts test {
  if (!test) throw new Error('local.ai: unexpected ' + field);
}
function numeric(value: unknown, max = Infinity) {
  check(typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max, 'numeric field');
  return value;
}

function hardwareMetrics(model: Model, metrics: Record<string, number>, cells: string[]) {
  const backends: string[] = [];
  const days = new Set<string>();
  for (const [i, [key, prefix, , memory]] of devices.entries()) {
    const configs = model.byConfig.filter(v => v.hardwareKey === key);
    check(configs.length === 1 && model.byConfig.length === devices.length, 'hardware configuration');
    const c = configs[0];
    check(c.quantization === model.quantization && c.batchSize === 1 && c.backend &&
      c.protocolVersion === 'v2.1-vllm-nocache-3x' && c.vramMetric === memory &&
      c.energyMetric === 'nvml_cumulative_mj_per_decision', 'measurement protocol');
    backends.push(c.backend);
    check(Number.isFinite(Date.parse(c.measuredAt)) && c.measuredAt.endsWith('Z'), 'measurement date');
    days.add(c.measuredAt.slice(0, 10));
    for (const [field] of totals) {
      if (field === 'httpLoopbackMs' && c[field] == null) continue;
      metrics[prefix + field] = numeric(c[field]);
    }
    for (const [id] of tests) {
      for (const [field] of timings) metrics[prefix + id + field] = numeric(c.byEval[id][field]);
    }
    const match = cells[i].match(/^([\d.]+)\s*(ms|s) ([\d.]+) J$/);
    check(match, 'hardware column');
    const ms = match[2] === 'ms';
    check(Math.abs(+match[1] * (ms ? 1 : 1000) - metrics[prefix + 'medianLatencyMs']) <= (ms ? 0.501 : 5.001) &&
      Math.abs(+match[3] - metrics[prefix + 'medianEnergyJ']) <= 0.0501, 'device totals');
  }
  // The two cards report timing separately. Only use a date both devices share.
  return { date: days.size === 1 ? [...days][0] : undefined, backend: backends[0] === backends[1] ? backends[0] :
    'DGX Spark: ' + backends[0] + ' · RTX PRO 6000: ' + backends[1] };
}

export function localDecisionRows(html: string): LeaderboardRow[] {
  const stream = nextFlight(html);
  const marker = '"artifact":';
  check(stream.split(marker).length === 2, 'artifact count');
  const data = jsonAfter<Artifact>(stream, marker);
  const method = data.methodology;
  check(data.version === '1.1.0' && method.publicTaskCount === 13517 &&
    method.formula === '50 × (1 + Accuracy − Brier)' &&
    method.notes.includes('Default index weights EvalSafe, When2Call, RewardBench 2, and JudgeBench at 25% each') &&
    method.notes.includes('HLE-MC at 0%'), 'index definition');

  // The page also ships unused configurations. Only import the default public table.
  const grids = tables(html).filter(g => g[0]?.map(c => c.text).join('|') === header.join('|'));
  check(grids.length === 1 && grids[0].length > 1, 'visible table');
  const seen = new Set<string>();
  return grids[0].slice(1).map(row => {
    const cells = row.map(c => c.text);
    check(cells.length === header.length, 'column count');
    const matches = data.models.filter(m => [m.displayName + ' ', m.displayName + ' Frontier '].some(prefix =>
      prefix + m.provider + ' · ' + m.quantization === cells[0]));
    check(matches.length === 1, 'displayed variant ' + cells[0]);
    const m = matches[0];
    check(m.id && !seen.has(m.id), 'duplicate model');
    seen.add(m.id);
    const score = numeric(m.quality.publicDecisionIndex, 100);
    check(cells[1] !== '' && score === +cells[1], 'displayed index');
    const metrics: Record<string, number> = { publicBrier: numeric(m.quality.publicBrier) };
    const evals = m.quality.evals;
    let sum = 0;
    for (const [i, [key, , n]] of tests.entries()) {
      const e = evals[key];
      check(e?.n === n && Number.isSafeInteger(e.errors) && e.errors >= 0 && e.errors < n, key + ' scope');
      metrics[key] = numeric(e.decisionScore, 100);
      metrics[key + 'Accuracy'] = numeric(e.accuracy, 100);
      metrics[key + 'ECE'] = numeric(e.ece, 1);
      metrics[key + 'Brier'] = numeric(e.brier);
      metrics[key + 'Errors'] = e.errors;
      if (key === hle) continue;
      check(cells[i + 2] !== '' && Math.abs(+cells[i + 2] - e.decisionScore) <= 0.0501, key + ' displayed score');
      sum += e.decisionScore;
    }
    // The components and the index round separately. Retain the index as published.
    check(Math.abs(sum / 4 - score) <= 0.01001, 'component weights');
    for (const [id, field, values] of extras) {
      for (const name of values) metrics[metricKey(id, name)] = numeric(evals[id][field]?.[name], 100);
    }
    for (const [id, key] of extraRates) metrics[key] = numeric(evals[id][key], 100);
    const { backend, date } = hardwareMetrics(m, metrics, cells.slice(6));
    return {
      model: m.displayName, score, date, setting: m.quantization + ' · ' + backend,
      params: numeric(m.parameterCountB), license: m.license, metrics,
    };
  });
}

const board: Leaderboard = {
  benchmark: 'local-ai-decision-suite', url, feed: url,
  terms: 'Exo Labs, public local.ai Decision Model Frontier. Uses the published page only.',
  headline: 'Each of the four Decision Scores has 25% weight. The 509 HLE multiple-choice questions have zero weight. Device measurements use batch size one with prefix caching off.',
  aliases: { 'Mammoth 1 (27B)': 'mammoth-1' },
  chart: {
    title: 'Decision Index vs. single-shot latency on DGX Spark',
    x: { key: 'SparkmedianLatencyMs', label: 'Latency', unit: 'ms', better: 'lower' },
    y: { key: 'score', label: 'Decision Index', unit: 'index', better: 'higher' },
    note: 'The latency is the equal-weight mean of per-test median times. The table also gives RTX PRO 6000 timing and energy use on both devices.',
  },
  parts, stats, exactMetrics: [...Object.keys(parts), ...Object.keys(stats)],
  async fetch() { return localDecisionRows(await fetchText(url)); },
};

export default board;
