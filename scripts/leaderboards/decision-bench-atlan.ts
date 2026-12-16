// The website excludes undelivered DSN-1 images. The downloadable scores keep those answers.
// https://github.com/atlanai/decision-bench/blob/main/docs/viewer-scoring.md
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const home = 'https://decisionbench.ai/';
const reference = 'Decision Bench 0.3.0';
const expectedCorpusSha256 = '3599baea0d9c7e4e3d86c8b06af96e6850edca037b334bbc6b4e1a0033021725';

type Interval = [number, number];
type Item = { id: string; modality: string; category: string; task: string; suite: string; source_kind: string };
type Answer = { type: string; question_id: string; gold: string; label: string | null; correct: boolean; confidence?: number; brier?: number; log_loss?: number };
type Result = {
  run_id: string; case_id: string; status: string; duration_ms: number; cost_usd: number | null;
  tokens: { input: number | null; output: number | null }; attempt_count: number; images_sent: number; scores: Answer[];
};
type Slice = { name: string; count: number; correct: number; accuracy: number; wilson95: Interval; brier: number | null };
type Entry = {
  model_id: string; label: string; vendor: string; provider: string; api_model: string; corpus_current: boolean;
  rows: number; correct: number; errors: number; accuracy: number; wilson95: Interval; full_coverage: boolean;
  latency_p50_ms: number; cost_usd: number | null; cost_coverage: number; cost_per_1000_rows_usd: number | null; completed_at: string;
};
type Run = {
  id: string; model_id: string; source: string; status: string; completed_at: string; current_corpus: boolean;
  model: Pick<Entry, 'label' | 'vendor' | 'api_model' | 'provider'> & { id: string; resolved_models: string[] };
  config: Pick<Entry, 'model_id' | 'provider' | 'api_model'> & {
    suite: string; corpus_version: string; corpus_sha256: string; prompt_version: string; selected_case_ids: string[];
    request: { read_twice?: boolean; state_as_text?: boolean; reasoning?: string; reasoning_effort?: string; max_output_tokens?: number };
  };
  harness: { version: string; git_commit: string | null; git_dirty: boolean | null };
  pricing: { input_per_mtok: number; output_per_mtok: number; cached_input_per_mtok?: number } | null;
  coverage: { rows_in_corpus: number; rows_selected: number; rows_completed: number; rows_ok: number; rows_error: number; full: boolean };
  metrics: {
    cases: number; questions: number; correct: number; accuracy: number; accuracy_wilson95: Interval;
    macro_category_accuracy: number; macro_task_f1: number; operational_errors: number; wrong_decisions: number;
    attempts: number; retries: number; incomplete_attempts: number; attempt_errors: number; high_confidence_errors: number;
    cost_usd: number | null; cost_coverage: number; cost_bases: string[]; cost_per_1000_cases_usd: number | null;
    brier: number; log_loss: number; reliability: { ece: number; valid_count: number };
    tokens: Record<string, number | null>; latency_ms: Record<'p50' | 'p95' | 'p99' | 'mean' | 'sum', number>;
    slices: Record<'category' | 'task' | 'source_kind', Slice[]>;
  };
};
type Feed = {
  schema_version: number; suite: string; corpus_sha256: string; include_runs: boolean;
  inventory: { cases: number; questions: number; tasks: number; categories: number; runs: number; published_runs: number };
  manifest: { sha256: string; suite: string; version: string; categories: Record<string, { name: string }>;
    tasks: Record<string, { category: string; name: string; rows: number; modality: string }> };
  cases: Item[]; leaderboard: Entry[]; runs: Run[]; results: Result[];
};
function requireField(condition: unknown, name: string): asserts condition {
  if (!condition) throw new Error('Decision Bench changed or incomplete: ' + name);
}
const count = (x: number) => Number.isSafeInteger(x) && x >= 0;
const finite = (x: number) => Number.isFinite(x) && x >= 0;
const fraction = (x: number) => finite(x) && x <= 1;
const close = (x: number, y: number) => Math.abs(x - y) < 1e-8;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
function unique<T>(rows: T[], id: (row: T) => string) {
  const index = new Map(rows.map(r => [id(r), r]));
  requireField(index.size === rows.length && [...index.keys()].every(x => typeof x === 'string' && x.length > 0), 'duplicate or missing ID');
  return index;
}
function interval([lo, hi]: Interval, value: number) {
  requireField(fraction(lo) && fraction(hi) && lo <= value + 1e-12 && value <= hi + 1e-12 && lo < hi, 'Wilson interval');
}
// The viewer uses a 1.96 Wilson interval and linear interpolation for latency percentiles.
function wilson(hits: number, n: number): Interval {
  const z = 1.96, p = hits / n, a = 1 + z * z / n;
  const mean = (p + z * z / (2 * n)) / a;
  const error = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / a;
  return [Math.max(0, mean - error), Math.min(1, mean + error)];
}
function verifyWilson(bounds: Interval, hits: number, n: number) {
  interval(bounds, hits / n);
  const target = wilson(hits, n);
  requireField(close(bounds[0], target[0]) && close(bounds[1], target[1]), 'Wilson calculation');
}
function quantile(sorted: number[], p: number) {
  const i = (sorted.length - 1) * p, lo = Math.floor(i);
  return sorted[lo] + (sorted[Math.ceil(i)] - sorted[lo]) * (i - lo);
}
function identity(e: Entry, run: Run) {
  if (e.model_id === 'gemini-flash-lite-latest') return 'Gemini Flash Lite (latest endpoint, snapshot unspecified)';
  if (e.model_id === 'kev-27b') return 'Kev 27B (kev-latest, revision unclear)';
  if (e.model_id === 'pplx-decider-v1.2') {
    requireField(e.api_model === 'perplexity/pplx-decider-v1.2', 'Perplexity revision');
    return 'pplx-decider-v1.2';
  }
  requireField(run.model.resolved_models.length <= 1 || e.model_id === 'laya-routed', 'unexpected routed model');
  return e.label;
}

export function parseDecisionBench(feed: Feed) {
  const { manifest, inventory, leaderboard } = feed;
  requireField(feed.schema_version === 2 && !feed.include_runs && feed.suite === 'bench-v4' &&
    manifest.suite === feed.suite && manifest.version === '1.0' && manifest.sha256 === expectedCorpusSha256 &&
    feed.corpus_sha256 === expectedCorpusSha256, 'corpus or schema');
  const items = unique(feed.cases, c => c.id);
  const runs = unique(feed.runs, r => r.id), byModel = unique(feed.runs, r => r.model_id);
  unique(leaderboard, r => r.model_id);
  requireField(inventory.cases === 1071 && inventory.questions === 1071 && items.size === 1071 &&
    inventory.tasks === 35 && inventory.categories === 11 && Object.keys(manifest.tasks).length === 35 &&
    Object.keys(manifest.categories).length === 11 && runs.size === inventory.published_runs &&
    runs.size === inventory.runs && leaderboard.length === runs.size, 'inventory');
  const icons = manifest.tasks['DSN-1'];
  requireField(icons?.modality === 'image' && icons.category === 'design' && icons.rows === 30, 'icon policy');
  const totals = new Map<string, number>();
  for (const item of items.values()) {
    const task = manifest.tasks[item.task];
    requireField(item.suite === feed.suite && item.source_kind === 'real' && task?.category === item.category &&
      task.modality === item.modality && manifest.categories[item.category], 'task or modality');
    totals.set(item.task, (totals.get(item.task) ?? 0) + 1);
  }
  for (const [id, task] of Object.entries(manifest.tasks)) requireField(task.rows === totals.get(id), 'task size');
  const groups = new Map<string, Map<string, Result>>();
  for (const r of feed.runs) groups.set(r.id, new Map());
  for (const x of feed.results) {
    const bucket = groups.get(x.run_id);
    requireField(bucket && items.has(x.case_id) && !bucket.has(x.case_id), 'duplicate or orphan answer');
    const a = x.scores[0];
    requireField(x.scores.length === 1 && a.type === 'choice' && a.question_id === 'decision' &&
      typeof a.gold === 'string' && a.correct === (a.label === a.gold) && (!a.correct || x.status === 'ok') &&
      count(x.images_sent) && finite(x.duration_ms) && count(x.attempt_count) && x.attempt_count > 0 &&
      (x.cost_usd === null || finite(x.cost_usd)) && (x.tokens.output === null || count(x.tokens.output)) &&
      (x.tokens.input === null || count(x.tokens.input)) && (a.confidence == null || fraction(a.confidence)) &&
      (a.brier == null || finite(a.brier)), 'answer or accounting');
    bucket.set(x.case_id, x);
  }
  const parts: Record<string, BoardPart> = {}, stats: Record<string, BoardStat> = {};
  const rows: LeaderboardRow[] = [];
  for (const e of leaderboard) {
    const r = byModel.get(e.model_id);
    requireField(r && r.source === 'published' && ['completed', 'completed_with_errors'].includes(r.status) &&
      r.current_corpus === true && e.corpus_current === true && r.harness.version === '0.3.0' &&
      r.config.corpus_sha256 === expectedCorpusSha256 && r.config.suite === feed.suite &&
      r.config.corpus_version === manifest.version && r.config.prompt_version === 'choice-v1', 'run ' + e.model_id);
    requireField(/^[a-z0-9][a-z0-9._-]*$/i.test(e.model_id) && r.config.model_id === r.model.id && r.model.id === e.model_id &&
      e.provider === r.config.provider && e.provider === r.model.provider && r.config.api_model === e.api_model &&
      r.model.api_model === e.api_model && e.label === r.model.label && e.vendor === r.model.vendor &&
      e.completed_at === r.completed_at && Number.isFinite(Date.parse(r.completed_at)), 'model or date');
    const m = r.metrics, c = r.coverage, bucket = groups.get(r.id)!;
    const selected = new Set(r.config.selected_case_ids);
    requireField(selected.size === r.config.selected_case_ids.length && selected.size === bucket.size &&
      [...selected].every(id => bucket.has(id)) && c.rows_in_corpus === items.size &&
      c.rows_completed === bucket.size && c.rows_selected === bucket.size && bucket.size === e.rows &&
      e.rows === m.cases && e.rows === m.questions && e.full_coverage === c.full &&
      c.full === (bucket.size === items.size), 'coverage ' + e.model_id);
    // Published partial runs remain available in the upstream download. Never rank them.
    if (!c.full) continue;
    const all = [...bucket.values()];
    const eligible = all.filter(x => items.get(x.case_id)!.task !== 'DSN-1' || x.images_sent > 0);
    const correct = (xs: Result[]) => xs.filter(x => x.scores[0].correct).length;
    const errors = (xs: Result[]) => xs.filter(x => x.status !== 'ok').length;
    requireField(e.correct === correct(all) && e.correct === m.correct && e.errors === m.operational_errors &&
      e.errors === errors(all) && e.errors === c.rows_error && c.rows_ok + c.rows_error === e.rows &&
      e.correct + e.errors + m.wrong_decisions === e.rows && close(e.accuracy, e.correct / e.rows) &&
      e.accuracy === m.accuracy && e.wilson95[0] === m.accuracy_wilson95[0] && e.wilson95[1] === m.accuracy_wilson95[1] &&
      m.attempts === sum(all.map(x => x.attempt_count)) && m.attempts === e.rows + m.retries, 'unadjusted result');
    verifyWilson(e.wilson95, e.correct, e.rows);
    const actual = all.map(x => x.duration_ms).sort((a, b) => a - b);
    requireField(close(quantile(actual, .5), m.latency_ms.p50) && close(quantile(actual, .95), m.latency_ms.p95) &&
      close(quantile(actual, .99), m.latency_ms.p99) && close(sum(actual) / all.length, m.latency_ms.mean) &&
      close(m.latency_ms.sum / all.length, m.latency_ms.mean), 'latency reconciliation');
    for (const key of ['input', 'output'] as const) {
      const values = all.map(x => x.tokens[key]).filter((n): n is number => n !== null);
      requireField(m.tokens[key + '_tokens'] === (values.length ? sum(values) : null), 'reported tokens');
    }
    const rates = all.map(x => x.cost_usd).filter((v): v is number => v !== null);
    requireField(e.cost_coverage === m.cost_coverage && fraction(e.cost_coverage) && e.cost_usd === m.cost_usd &&
      e.cost_per_1000_rows_usd === m.cost_per_1000_cases_usd && e.latency_p50_ms === m.latency_ms.p50 &&
      (e.cost_usd === null ? !rates.length && !e.cost_coverage && e.cost_per_1000_rows_usd === null :
        finite(e.cost_usd) && e.cost_per_1000_rows_usd !== null && close(sum(rates), e.cost_usd) &&
        close(1000 * e.cost_usd / e.rows, e.cost_per_1000_rows_usd)) &&
      (e.cost_coverage < 1 || rates.length === e.rows), 'cost reconciliation');
    const metrics: Record<string, number> = {};
    function stat(k: string, name: string, unit: string, v: number | null, better?: 'higher' | 'lower') {
      if (v === null) return;
      requireField(finite(v) && (unit !== 'count' || count(v)) && (unit !== '%' || v <= 100), k);
      stats[k] = { name, unit, ...(better && { better }) };
      metrics[k] = v;
    }
    const n = eligible.length, hits = correct(eligible), latency = eligible.map(x => x.duration_ms).sort((a, b) => a - b);
    const costs = eligible.map(x => x.cost_usd).filter((v): v is number => v !== null);
    const known = costs.length === n && e.cost_coverage === 1;
    const inputs = eligible.map(x => x.tokens.input).filter((v): v is number => v !== null);
    const outputs = eligible.map(x => x.tokens.output).filter((v): v is number => v !== null);
    const fullOutput = outputs.length === n && m.tokens.output_tokens_coverage === 1;
    const [lo, hi] = n === e.rows ? e.wilson95 : wilson(hits, n);
    const accuracy = n === e.rows ? e.accuracy : hits / n;
    const answers = eligible.map(x => x.scores[0]);
    const briers = answers.map(x => x.brier).filter((v): v is number => v != null);
    interval([lo, hi], accuracy);
    const bins = Array.from({ length: 10 }, () => ({ n: 0, conf: 0, hit: 0 }));
    for (const a of answers) {
      if (a.confidence == null) continue;
      const bin = bins[Math.min(9, Math.floor(a.confidence * 10))];
      bin.n++;
      bin.conf += a.confidence;
      bin.hit += Number(a.correct);
    }
    const valid = sum(bins.map(b => b.n));
    const ece = valid ? sum(bins.map(b => Math.abs(b.hit - b.conf))) / valid : null;
    requireField(all.filter(x => x.scores[0].confidence != null).length === m.reliability.valid_count &&
      all.filter(x => !x.scores[0].correct && (x.scores[0].confidence ?? 0) >= .9).length === m.high_confidence_errors, 'calibration');
    stat('eligibleLow', 'Eligible Wilson 95% lower bound', '%', 100 * lo);
    stat('eligibleHigh', 'Eligible Wilson 95% upper bound', '%', 100 * hi);
    stat('eligibleECE', 'Expected calibration error on eligible answers', 'score', ece, 'lower');
    stat('eligibleConfidence', 'Eligible answers with confidence', 'count', valid);
    for (const [i, b] of bins.entries()) {
      const label = 'Confidence bin ' + (10 * i) + ' to ' + (10 * i + 10) + '%';
      stat('bin:' + i + ':n', label + ' answers', 'count', b.n);
      stat('bin:' + i + ':mean', label + ' mean confidence', '%', b.n ? 100 * (b.conf / b.n) : null);
      stat('bin:' + i + ':acc', label + ' accuracy', '%', b.n ? 100 * (b.hit / b.n) : null);
    }
    stat('scored', 'Eligible questions', 'count', n);
    stat('correct', 'Correct eligible answers', 'count', hits, 'higher');
    stat('excluded', 'Icons without an image', 'count', all.length - n);
    stat('errors', 'Operational errors on eligible questions', 'count', errors(eligible), 'lower');
    stat('confidenceErrors', 'Wrong at 90% confidence or higher', 'count', answers.filter(a => !a.correct && (a.confidence ?? 0) >= .9).length, 'lower');
    stat('brier', 'Brier score on eligible answers', 'brier', briers.length ? sum(briers) / briers.length : null, 'lower');
    stat('latency', 'Median latency per eligible row', 'seconds', quantile(latency, .5) / 1000, 'lower');
    stat('latencyP95', '95th percentile latency per eligible row', 'ms', quantile(latency, .95), 'lower');
    stat('priceCoverage', 'Eligible rows with a recorded cost', '%', 100 * costs.length / n);
    // The viewer averages only rows with a reported value, even on runs with partial billing.
    stat('viewerCost', 'Website cost per 1,000 rows with a recorded cost', 'usd', costs.length ? 1000 * sum(costs) / costs.length : null);
    stat('viewerIn', 'Mean input tokens on eligible rows with a count', 'tokens', inputs.length ? sum(inputs) / inputs.length : null);
    stat('viewerOut', 'Mean output tokens on eligible rows with a count', 'tokens', outputs.length ? sum(outputs) / outputs.length : null);
    stat('costPerThousand', 'Cost per 1,000 eligible rows with full billing coverage', 'usd', known ? 1000 * sum(costs) / n : null, 'lower');
    stat('outputPerRow', 'Output tokens per eligible row with full reporting', 'tokens', fullOutput ? sum(outputs) / n : null);
    stat('downloadAccuracy', 'Download accuracy on all 1,071 questions', '%', e.accuracy * 100, 'higher');
    stat('downloadCorrect', 'Download correct answers', 'count', e.correct, 'higher');
    stat('downloadLow', 'Download Wilson 95% lower bound', '%', e.wilson95[0] * 100);
    stat('downloadHigh', 'Download Wilson 95% upper bound', '%', e.wilson95[1] * 100);
    stat('downloadErrors', 'Download operational errors', 'count', e.errors, 'lower');
    stat('wrongDecisions', 'Download incorrect decisions', 'count', m.wrong_decisions, 'lower');
    stat('macroCategoryAccuracy', 'Download macro category accuracy', '%', m.macro_category_accuracy * 100, 'higher');
    stat('macroTaskF1', 'Download macro task F1', 'score', m.macro_task_f1, 'higher');
    stat('downloadBrier', 'Download Brier score', 'brier', m.brier, 'lower');
    stat('logLoss', 'Download log loss', 'score', m.log_loss, 'lower');
    stat('ece', 'Download expected calibration error', 'score', m.reliability.ece, 'lower');
    stat('calibrationN', 'Download answers with confidence', 'count', m.reliability.valid_count);
    stat('highConfidenceErrors', 'Download high-confidence errors', 'count', m.high_confidence_errors, 'lower');
    stat('attempts', 'Total attempts including retries', 'count', m.attempts);
    stat('retries', 'Retries', 'count', m.retries);
    stat('attemptErrors', 'Failed attempts', 'count', m.attempt_errors);
    stat('incompleteAttempts', 'Incomplete attempts', 'count', m.incomplete_attempts);
    stat('costCoverage', 'Download cost reporting coverage', '%', e.cost_coverage * 100);
    stat('knownCost', 'Download sum of available costs', 'usd', e.cost_usd);
    stat('knownPerThousand', 'Download known costs per 1,000 questions', 'usd', e.cost_per_1000_rows_usd);
    for (const [key, name] of Object.entries({ p50: 'Median', p95: '95th percentile', p99: '99th percentile', mean: 'Mean', sum: 'Total' })) {
      stat('downloadLatency:' + key, 'Download latency, ' + name, 'ms', m.latency_ms[key as keyof typeof m.latency_ms], 'lower');
    }
    if (r.pricing) {
      stat('priceIn', 'Input rate in the run metadata', 'usd-per-mtok', r.pricing.input_per_mtok);
      stat('priceOut', 'Output rate in the run metadata', 'usd-per-mtok', r.pricing.output_per_mtok);
      stat('priceCachedIn', 'Cached input rate in the run metadata', 'usd-per-mtok', r.pricing.cached_input_per_mtok ?? null);
    }
    for (const [key, name] of Object.entries({ input: 'Input', output: 'Output', cached_input: 'Cached input', reasoning_output: 'Reasoning output', cache_creation_input: 'Cache creation' })) {
      const field = key + '_tokens';
      const standard = key === 'reasoning_output' ? 'reasoningTokens' : field.replace(/_([a-z])/g, (_, s: string) => s.toUpperCase());
      stat(standard, name + ' tokens reported across the run', 'tokens', m.tokens[field]);
      stat(standard + 'Coverage', name + ' token reporting coverage', '%', m.tokens[field + '_coverage']! * 100);
    }
    for (const split of ['category', 'task'] as const) {
      const source = unique(m.slices[split], s => s.name);
      const catalog = split === 'task' ? manifest.tasks : manifest.categories;
      requireField(Object.keys(catalog).length === source.size, 'slice count');
      for (const [id, label] of Object.entries(catalog)) {
        const part = source.get(id), bucketRows = all.filter(x => items.get(x.case_id)![split] === id);
        requireField(part && part.count === bucketRows.length && part.count > 0 && part.correct === correct(bucketRows) &&
          close(part.accuracy, part.correct / part.count), 'slice ' + id);
        verifyWilson(part.wilson95, part.correct, part.count);
        const group = split === 'task' ? 'Task' : 'Category';
        const key = split + ':' + id;
        const name = (split === 'task' ? id + ' ' : '') + label.name;
        const scored = eligible.filter(x => items.get(x.case_id)![split] === id);
        if (scored.length) {
          parts[key] = { name, group };
          metrics[key] = 100 * (scored.length === part.count ? part.accuracy : correct(scored) / scored.length);
        }
        const raw = 'Download, ' + name;
        stat(key + ':n', raw + ' questions', 'count', part.count);
        stat(key + ':correct', raw + ' correct', 'count', part.correct);
        stat(key + ':low', raw + ' Wilson lower bound', '%', 100 * part.wilson95[0]);
        stat(key + ':high', raw + ' Wilson upper bound', '%', 100 * part.wilson95[1]);
        stat(key + ':brier', raw + ' Brier score', 'brier', part.brier, 'lower');
        if (id === 'DSN-1' || id === 'design') stat(key + ':unadjusted', raw + ' accuracy', '%', part.accuracy * 100, 'higher');
      }
    }
    const request = r.config.request, effort = request.reasoning_effort ?? request.reasoning;
    const setting = [e.provider, request.read_twice && 'read twice', request.state_as_text && 'text state',
      r.harness.git_dirty && 'local harness changes', effort && ('reasoning ' + effort), request.max_output_tokens && request.max_output_tokens + ' token limit',
      'scored ' + n + '/' + all.length, m.cost_bases.includes('price_table_estimate') && 'estimated cost',
      e.cost_coverage > 0 && !known && 'partial cost'].filter(Boolean).join(', ');
    const resolved = r.model.resolved_models;
    rows.push({
      model: identity(e, r), harness: reference, agentOrg: 'Atlan Frontier Labs', setting, date: e.completed_at.slice(0, 10),
      link: home + 'model/' + e.model_id + '/', score: accuracy * 100, preserveScorePrecision: true,
      low: 100 * lo, high: 100 * hi, metrics,
      ...(resolved.length > 1 && { models: resolved }),
      ...(known && { cost: sum(costs) / n, preserveCostPrecision: true as const }),
      ...(fullOutput && { tokens: sum(outputs) / n }),
    });
  }
  requireField(rows.length >= 59 && Object.keys(parts).length === 46, 'ranked coverage');
  unique(rows, r => JSON.stringify([r.model, r.setting]));
  rows.sort((a, b) => b.score - a.score);
  return { rows, parts, stats };
}

const board: Leaderboard = {
  benchmark: 'decision-bench-atlan', url: home, feed: home + 'viewer.json',
  terms: 'Decision Bench contributors publish aggregate results for reproduction. MIT covers the software. The 36 source datasets retain their own licenses. https://github.com/atlanai/decision-bench/blob/main/data/SOURCES.md',
  headline: 'The website counts exact choices on complete runs. It excludes DSN-1 icon questions when the request carried no image. The download keeps those questions.',
  chart: { title: 'Accuracy against latency', x: { key: 'latency', label: 'Median seconds per row', unit: 's', better: 'lower', log: true },
    y: { key: 'score', label: 'Accuracy', unit: '%', better: 'higher' },
    note: 'Wall-clock time includes retries and network overhead. The website excludes icon questions that lacked the required image.' },
  reference: [reference], costPer: 'task',
  async fetch() {
    const { rows, parts, stats } = parseDecisionBench(await fetchJson<Feed>(this.feed));
    this.parts = parts;
    this.stats = stats;
    this.exactMetrics = [...Object.keys(parts), ...Object.keys(stats)];
    return rows;
  },
};
export default board;
