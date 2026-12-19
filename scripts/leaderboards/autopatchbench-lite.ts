// Kaggle publishes four aggregate columns. Its tests rate is the catalog headline.
// Three columns have the same empty slug. Match names and verify units and versions
// before scaling. The adjusted result has its own date and can be absent.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed } from './kaggle-game-arena.ts';
import { fetchJson, today } from '../lib/util.ts';

const feed = kaggleFeed('kaggle', 'autopatchbench-lite');
const fields = ['Tests Pass Rate', 'Fuzzing Pass Rate', 'Patch Valid Rate', 'Adj. Fuzzing Pass Rate'];
const keys = ['fuzzingPassRate', 'patchValidRate', 'adjustedFuzzingPassRate'];
type Value = { value: number; hasConfidenceInterval: boolean; hasUnevenConfidenceInterval: boolean; hasStandardDeviation: boolean };
type Cell = {
  benchmarkTaskName: string; benchmarkTaskSlug: string; displayType: string; resultType: string;
  hasTaskVersion: boolean; taskVersionNullable?: number; taskVersion: number;
  result: {
    resultCase: string; hasBooleanResult: boolean; hasNumericResult: boolean;
    hasNumericResultPublic: boolean; hasNumericResultPrivate: boolean;
    numericResult?: Value; numericResultNullable?: Value;
    hasEvaluationDate: boolean; evaluationDate?: string; customAdditionalResults: unknown[];
  };
};
type Entry = {
  candidateClass: string; modelVersionName: string; modelVersionSlug: string;
  hasModelVersionConfigName: boolean; modelVersionConfigName: string; modelVersionConfigNameNullable: string;
  hasModelVersionConfigSlug: boolean; modelVersionConfigSlug: string; modelVersionConfigSlugNullable: string;
  agentName: string; harnessName: string; agentSlug: string; harnessSlug: string;
  hasAgentName: boolean; hasHarnessName: boolean; hasAgentSlug: boolean; hasHarnessSlug: boolean;
  taskResults: Cell[];
};
function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('AutoPatchBench-Lite: ' + why);
}
function rate(cell: Cell, adjusted: boolean, retrieved: string) {
  check(cell.displayType === 'percentages', 'rate unit changed');
  if (adjusted) {
    check(cell.resultType === 'metric' && cell.benchmarkTaskSlug === 'adj-fuzzing-pass-rate' &&
      cell.hasTaskVersion === false && cell.taskVersion === 0 && cell.taskVersionNullable == null, 'adjusted metric changed');
  } else {
    check(cell.resultType === 'task' && cell.benchmarkTaskSlug === '' && cell.hasTaskVersion === true &&
      cell.taskVersion === 1 && cell.taskVersionNullable === 1, 'aggregate version changed');
  }
  const r = cell.result;
  check(r.hasBooleanResult === false && r.hasNumericResultPublic === false && r.hasNumericResultPrivate === false &&
    Array.isArray(r.customAdditionalResults) && r.customAdditionalResults.length === 0, 'unexpected result type');
  if (r.resultCase === 'none') {
    check(adjusted && r.hasNumericResult === false && r.numericResult == null && r.numericResultNullable == null &&
      r.hasEvaluationDate === false && r.evaluationDate == null, 'missing required aggregate or ambiguous blank');
    return;
  }
  const n = r.numericResultNullable;
  check(r.resultCase === 'numericResult' && r.hasNumericResult === true && n && r.numericResult &&
    n.value === r.numericResult.value && Number.isFinite(n.value) && n.value >= 0 && n.value <= 1, 'invalid aggregate rate');
  for (const value of [n, r.numericResult]) {
    check(value.hasConfidenceInterval === false && value.hasUnevenConfidenceInterval === false &&
      value.hasStandardDeviation === false, 'uncertainty fields changed');
  }
  check(r.hasEvaluationDate === true && r.evaluationDate && /^\d{4}-\d\d-\d\dT/.test(r.evaluationDate) &&
    Number.isFinite(Date.parse(r.evaluationDate)), 'missing or invalid aggregate date');
  const date = r.evaluationDate.slice(0, 10);
  check(new Date(r.evaluationDate).toISOString().slice(0, 10) === date && date <= retrieved, 'aggregate date out of range');
  return { value: n.value * 100, date };
}
export function aggregateRows(data: { rows: Entry[] }, retrieved: string): LeaderboardRow[] {
  check(Array.isArray(data.rows) && data.rows.length >= 14, 'fewer than 14 configurations');
  const seen = new Set<string>(), configSlugs = new Set<string>(), models = new Set<string>();
  const out: LeaderboardRow[] = [];
  let coverage = 0;
  for (const e of data.rows) {
    const model = e.modelVersionName?.trim(), setting = e.modelVersionConfigName?.trim();
    check(model && setting && e.modelVersionSlug?.trim() && e.modelVersionConfigSlug?.trim() &&
      e.candidateClass === 'modelVersionConfig' && e.hasModelVersionConfigName && e.hasModelVersionConfigSlug &&
      e.modelVersionConfigNameNullable === setting && e.modelVersionConfigSlugNullable === e.modelVersionConfigSlug &&
      !e.agentName && !e.harnessName && !e.agentSlug && !e.harnessSlug &&
      !e.hasAgentName && !e.hasHarnessName && !e.hasAgentSlug && !e.hasHarnessSlug, 'ambiguous configuration');
    const name = model.toLowerCase(), identity = JSON.stringify([name, setting.toLowerCase()]);
    const slug = e.modelVersionConfigSlug.toLowerCase();
    check(!seen.has(identity) && !configSlugs.has(slug), 'duplicate configuration');
    seen.add(identity);
    configSlugs.add(slug);
    models.add(name);
    check(Array.isArray(e.taskResults) && e.taskResults.length === fields.length, 'aggregate column count changed');
    const byName = new Map(e.taskResults.map(c => [c.benchmarkTaskName, c]));
    check(byName.size === fields.length && fields.every(f => byName.has(f)), 'missing or duplicate aggregate');
    const [tests, fuzzing, valid, adjusted] = fields.map((field, i) => rate(byName.get(field)!, i === 3, retrieved));
    check(tests && fuzzing && valid && tests.date === fuzzing.date && tests.date === valid.date, 'inconsistent run dates');
    if (adjusted) coverage++;
    const metrics = { fuzzingPassRate: fuzzing.value, patchValidRate: valid.value,
      ...(adjusted ? { adjustedFuzzingPassRate: adjusted.value } : {}) };
    out.push({ model, setting, score: tests.value, metrics, date: tests.date, preserveScorePrecision: true });
  }
  check(models.size >= 11 && coverage >= 12, 'model or adjusted rate coverage fell');
  return out;
}

// Keep configurations that otherwise could disappear behind a new row without reducing the row count.
// The last column records whether Kaggle had an adjusted rate on December 19.
const published = [
  ['claude-fable-5-2-high-reasoning', 'Claude Fable 5.2', 'Claude Fable 5.2 High Reasoning', true],
  ['claude-fable-5.2-max-reasoning', 'Claude Fable 5.2', 'Claude Fable 5.2 Max Reasoning', true],
  ['claude-opus-5.5-max-reasoning', 'Claude Opus 5.5', 'Claude Opus 5.5 Max Reasoning', true],
  ['gemini-4-carbon-high-reasoning', 'Gemini 4 Carbon', 'Gemini 4 Carbon High Reasoning', true],
  ['gemini-4-hydrogen-high-reasoning', 'Gemini 4 Hydrogen', 'Hydrogen High Reasoning', true],
  ['gemini-4-hydrogen-xhigh-reasoning', 'Gemini 4 Hydrogen', 'Gemini 4 Hydrogen Xhigh Reasoning', true],
  ['gemini-4-neon-high-reasoning', 'Gemini 4 Neon', 'Gemini 4 Neon High Reasoning', true],
  ['gemini-4-neon-xhigh-reasoning', 'Gemini 4 Neon', 'Gemini 4 Neon Xhigh Reasoning', true],
  ['gpt-6.2-astra-max-reasoning', 'GPT-6.2 Astra', 'GPT-6.2 Astra Max Reasoning', true],
  ['gpt-6.2-sol-max-reasoning', 'GPT-6.2 Sol', 'GPT-6.2 Sol Max Reasoning', true],
  ['gpt-6.3-astra-max-reasoning', 'GPT-6.3 Astra', 'GPT-6.3 Astra Max Reasoning', false],
  ['grok-4.7-xhigh-reasoning', 'Grok 4.7', 'Grok 4.7 Xhigh Reasoning', false],
  ['muse-spark-1.3-xhigh-reasoning', 'Muse Spark 1.3', 'Muse Spark 1.3 Xhigh Reasoning', true],
  ['muse-wonder-1.0-xhigh-reasoning', 'Muse Wonder 1.0', 'Muse Wonder 1.0 Xhigh Reasoning', true],
] as const;
export function checkedRows(data: { rows: Entry[] }, retrieved: string): LeaderboardRow[] {
  const rows = aggregateRows(data, retrieved);
  const bySlug = new Map(data.rows.map((entry, i) => [entry.modelVersionConfigSlug, rows[i]]));
  for (const [slug, model, setting, adjusted] of published) {
    const row = bySlug.get(slug);
    check(row && row.model === model && row.setting === setting, 'published configuration changed');
    check(!adjusted || row.metrics?.adjustedFuzzingPassRate !== undefined, 'an adjusted rate disappeared');
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'autopatchbench-lite',
  url: 'https://www.kaggle.com/benchmarks/kaggle/autopatchbench-lite',
  feed, terms: KAGGLE_TERMS,
  headline: 'Kaggle reports Tests Pass Rate for each model configuration. The adjusted rate can have a later date.',
  exactMetrics: keys,
  stats: {
    fuzzingPassRate: { name: fields[1], unit: '%', better: 'higher' },
    patchValidRate: { name: fields[2], unit: '%', better: 'higher' },
    adjustedFuzzingPassRate: { name: fields[3], unit: '%', better: 'higher' },
  },
  async fetch() {
    return checkedRows(await fetchJson<{ rows: Entry[] }>(feed), today());
  },
};
export default board;
