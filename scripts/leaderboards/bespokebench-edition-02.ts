// Embucket publishes the leaderboard and all query scores separately. Each attempt contributes to
// Score v2. Workload speedup uses a cohort-dependent reference and cannot substitute for it.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText, parseCsv } from '../lib/util.ts';

const site = 'https://www.embucket.com/bespokebench';
const files = 'https://www.embucket.com/downloads/bespokebench/edition-02/';
// A model change within this fixed release needs a new check of the setup.
export const editionModels: Record<string, string> = {
  'openai-astra-6-3': 'GPT-6.3 Astra',
  'openai-astra': 'GPT-6.2 Astra',
  'claude-fable-5-2': 'Claude Fable 5.2',
  'openai-sol': 'GPT-6.2 Sol',
  'gemini-neon': 'Gemini 4 Neon',
  'claude-opus-5-5': 'Claude Opus 5.5',
  'gemini-hydrogen': 'Gemini 4 Hydrogen',
  'gemini-carbon': 'Gemini 4 Carbon',
  'grok': 'Grok 4.7',
  'amazon-ergo': 'Amazon Ergo 1.0',
  'claude-haiku-5-5': 'Claude Haiku 5.5',
  'openai-luna': 'GPT-6 Luna',
  'glm-5-3': 'GLM-5.3',
};
const queries: Record<string, string> = {
  q1: 'TPC-H Q1', q6: 'TPC-H Q6', q18: 'TPC-H Q18', q21: 'TPC-H Q21',
  'tpcds-q3': 'TPC-DS Q3', 'tpcds-q67': 'TPC-DS Q67',
  'clickbench-q22': 'ClickBench Q22', 'clickbench-q29': 'ClickBench Q29',
  'taxi-q2': 'NYC Taxi Q2', 'taxi-q4': 'NYC Taxi Q4',
  'sec-edgar-q4': 'SEC EDGAR Q4', 'sec-edgar-q6': 'SEC EDGAR Q6', 'sec-edgar-q2': 'SEC EDGAR Q2',
  'ldbc-bi-11': 'LDBC SNB BI BI 11', 'ldbc-bi-18': 'LDBC SNB BI BI 18',
};
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  workload: { name: 'Workload speedup', unit: 'speedup', better: 'higher', note: 'Uses reference times across all models in this edition.' },
  workloadLow: { name: 'Workload speedup 95% lower bound', unit: 'speedup' },
  workloadHigh: { name: 'Workload speedup 95% upper bound', unit: 'speedup' },
  successLow: { name: 'Correct attempts 95% lower bound', unit: '%' },
  successHigh: { name: 'Correct attempts 95% upper bound', unit: '%' },
  success: { name: 'Correct attempts', unit: '%', better: 'higher' },
  correct: { name: 'Correct and timed', unit: 'count', better: 'higher' },
  grader: { name: 'Disqualified by grader', unit: 'count', better: 'lower' },
  integrity: { name: 'Integrity disqualifications', unit: 'count', better: 'lower' },
  invalid: { name: 'Invalid submissions', unit: 'count', better: 'lower' },
  absent: { name: 'Missing submissions', unit: 'count', better: 'lower' },
  agentSeconds: { name: 'Mean agent time', unit: 'seconds', better: 'lower' },
  cycles: { name: 'Mean agent query cycles', unit: 'count' },
  lowerBoundCost: { name: 'Minimum estimated cost per attempt', unit: 'usd', note: 'At least one attempt has incomplete usage data.' },
  incompleteCosts: { name: 'Attempts with incomplete cost data', unit: 'count' },
};
for (const [id, label] of Object.entries(queries)) {
  const name = label.replace('BI BI', 'BI');
  parts[id] = { name, group: 'Score v2', unit: 'speedup', better: 'higher' };
  stats[id + '_correct'] = { name: name + ' correct out of five', unit: 'count', better: 'higher' };
  stats[id + '_best'] = { name: name + ' best correct speedup', unit: 'speedup', better: 'higher' };
}

interface Report<T> {
  benchmark: string; edition: string; published: string; ranking_allowed: boolean;
  report_sha256: string; metric_definition_sha256: string; metric: string; baseline: string;
  model_count: number; query_count: number; attempts_per_model_query: number;
  planned_attempts: number; correct_attempts: number; results: T[];
}
interface Model {
  model: string; model_id: string; rank: number; date: string; score: number;
  score_ci95_lower: number; score_ci95_upper: number;
  workload_speedup: number; workload_speedup_ci95_lower: number; workload_speedup_ci95_upper: number;
  correct_attempts: number; planned_attempts: number; success_rate: number;
  success_rate_ci95_lower: number; success_rate_ci95_upper: number;
}
interface Result {
  model: string; model_id: string; query_id: string; query_label: string;
  score_v2_all_5: number; correct_attempts: number; planned_attempts: number; success_rate: number;
  best_correct_speedup: number | null; best_correct_attempt: number | null;
}
type Ranking = Report<Model> & { unit: string; higher_is_better: boolean };
type Breakdown = Report<Result> & { queries: { query_id: string; label: string; duckdb_baseline_seconds: number }[] };

function check(valid: unknown, where: string): asserts valid {
  if (!valid) throw new Error('BespokeBench: check ' + where);
}
const near = (a: number, b: number) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b));
const geometric = (xs: number[]) => Math.exp(xs.reduce((s, x) => s + Math.log(x), 0) / xs.length);
const interval = (lo: number, x: number, hi: number) => [lo, x, hi].every(Number.isFinite) && lo >= 0 && lo <= x && x <= hi;
const outcomes: Record<string, string> = {
  correct_and_timed: 'correct', grader_disqualified: 'grader', integrity_disqualified: 'integrity',
  invalid_submission: 'invalid', no_submission: 'absent',
};

export function bespokeRows(rank: Ranking, grid: Breakdown, csv: string): LeaderboardRow[] {
  const attempts = parseCsv(csv);
  const { model_count: count, query_count: size } = rank;
  check(count === 13 && size === Object.keys(queries).length && rank.results.length === count &&
    grid.results.length === count * size && attempts.length === count * size * 5, 'edition coverage');
  for (const report of [rank, grid]) {
    check(report.benchmark === 'BespokeBench' && report.edition === 'Edition 02' && report.published === '2026-12-13' &&
      report.metric === 'bespokebench-score-v2' && report.baseline === 'DuckDB 2.0.0' && report.ranking_allowed === true &&
      report.attempts_per_model_query === 5 && report.planned_attempts === attempts.length &&
      report.model_count === count && report.query_count === size && report.correct_attempts === rank.correct_attempts, 'protocol');
  }
  check(rank.unit === 'ratio' && rank.higher_is_better === true &&
    /^[a-f0-9]{64}$/.test(rank.report_sha256) && grid.report_sha256 === rank.report_sha256 &&
    /^[a-f0-9]{64}$/.test(rank.metric_definition_sha256) &&
    grid.metric_definition_sha256 === rank.metric_definition_sha256, 'score and query revisions');
  check(grid.queries.length === size && new Set(grid.queries.map(q => q.query_id)).size === size &&
    grid.queries.every(q => Object.hasOwn(queries, q.query_id) && queries[q.query_id] === q.label), 'query identities');
  check(new Set(rank.results.map(r => r.model_id)).size === count && new Set(rank.results.map(r => r.model)).size === count, 'model identities');

  const baselines = new Map(grid.queries.map(q => [q.query_id, q.duckdb_baseline_seconds]));
  const workload = grid.queries.reduce((s, q) => s + q.duckdb_baseline_seconds, 0);
  check(grid.queries.every(q => Number.isFinite(q.duckdb_baseline_seconds) && q.duckdb_baseline_seconds > 0), 'DuckDB reference times');

  let total = 0;
  const rows = rank.results.map((r, index): LeaderboardRow => {
    const trials = size * 5;
    const runs = attempts.filter(a => a.model_id === r.model_id);
    const scores = grid.results.filter(q => q.model_id === r.model_id);
    check(Object.hasOwn(editionModels, r.model_id) && editionModels[r.model_id] === r.model && r.rank === index + 1 && r.date === rank.published &&
      (!index || rank.results[index - 1].score >= r.score) && scores.length === size &&
      runs.length === trials && r.planned_attempts === trials && interval(r.score_ci95_lower, r.score, r.score_ci95_upper) &&
      interval(r.workload_speedup_ci95_lower, r.workload_speedup, r.workload_speedup_ci95_upper) &&
      interval(r.success_rate_ci95_lower, r.success_rate, r.success_rate_ci95_upper) && r.success_rate_ci95_upper <= 1, r.model);
    const metrics: Record<string, number> = {
      workload: r.workload_speedup, workloadLow: r.workload_speedup_ci95_lower, workloadHigh: r.workload_speedup_ci95_upper,
      success: 100 * r.success_rate, successLow: 100 * r.success_rate_ci95_lower, successHigh: 100 * r.success_rate_ci95_upper,
      correct: 0, grader: 0, integrity: 0, invalid: 0, absent: 0, incompleteCosts: 0,
    };
    let seconds = 0;
    for (const [id, label] of Object.entries(queries)) {
      const q = scores.find(x => x.query_id === id);
      const series = runs.filter(a => a.query_id === id);
      check(q && q.model === r.model && q.query_label === label && q.planned_attempts === 5 &&
        series.map(a => a.attempt).sort().join(',') === '1,2,3,4,5', r.model + ' ' + label);
      const speeds = series.map(a => {
        check(a.model === r.model && a.query_label === label && Object.hasOwn(outcomes, a.outcome) &&
          ['true', 'false'].includes(a.cost_is_lower_bound), 'attempt identity');
        metrics[outcomes[a.outcome]]++;
        if (a.cost_is_lower_bound === 'true') metrics.incompleteCosts++;
        if (a.outcome !== 'correct_and_timed') {
          check(a.raw_speedup === '', 'failed attempt with a time');
          return 0.1;
        }
        const speed = Number(a.raw_speedup);
        check(Number.isFinite(speed) && speed > 0, 'correct program timing');
        return Math.max(0.1, speed);
      });
      // A failed attempt contributes the full DuckDB time to workload, but 0.1× to Score v2.
      const baseline = baselines.get(id)!;
      seconds += speeds.reduce((sum, speed, i) =>
        sum + baseline / (series[i].outcome === 'correct_and_timed' ? speed : 1), 0) / 5;
      const correct = series.filter(a => a.outcome === 'correct_and_timed');
      check(correct.length === q.correct_attempts && near(q.success_rate, correct.length / 5) &&
        near(q.score_v2_all_5, geometric(speeds)), r.model + ' ' + id + ' score');
      metrics[id] = q.score_v2_all_5;
      metrics[id + '_correct'] = correct.length;
      if (correct.length) {
        const best = Math.max(...correct.map(a => Number(a.raw_speedup)));
        check(q.best_correct_speedup !== null && near(q.best_correct_speedup, best) &&
          correct.some(a => Number(a.attempt) === q.best_correct_attempt && near(Number(a.raw_speedup), best)), 'best attempt');
        metrics[id + '_best'] = q.best_correct_speedup;
      } else check(q.best_correct_speedup === null && q.best_correct_attempt === null, 'missing correct attempt');
    }
    check(r.correct_attempts === metrics.correct && near(r.success_rate, metrics.correct / trials) &&
      near(r.score, geometric(scores.map(q => q.score_v2_all_5))), r.model + ' overall');
    check(near(r.workload_speedup, workload / seconds), r.model + ' workload');
    total += metrics.correct;
    const mean = (key: string) => runs.reduce((sum, a) => {
      const n = Number(a[key]);
      check(a[key]?.trim() && Number.isFinite(n) && n >= 0, key);
      return sum + n;
    }, 0) / trials;
    metrics.agentSeconds = mean('agent_seconds');
    metrics.cycles = mean('agent_query_cycles');
    const cost = mean('estimated_cost_usd');
    if (metrics.incompleteCosts) metrics.lowerBoundCost = cost;
    // The original article names mini-swe-agent for its 12 models. The follow-up specifies
    // maximum effort for GPT-6.3 Astra but does not identify its scaffold.
    const later = r.model_id === 'openai-astra-6-3';
    return {
      model: r.model, score: r.score, low: r.score_ci95_lower, high: r.score_ci95_upper, trials, metrics,
      harness: later ? undefined : 'mini-SWE-agent', setting: later ? 'Maximum reasoning effort' : undefined,
      link: site + '/traces#' + r.model_id,
      cost: metrics.incompleteCosts ? undefined : cost, tokens: mean('output_tokens'),
    };
  });
  check(total === rank.correct_attempts, 'correct attempt count');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'bespokebench-edition-02', url: site + '#leaderboard', feed: files + 'scores.json',
  terms: 'Embucket linked these public aggregate results and attempt statistics in submission #328. The site reserves all rights.',
  headline: 'Score v2 compares all 75 attempts to DuckDB 2.0.0. Each failed attempt counts as 0.1×. Costs show published list-price estimates per attempt. Incomplete costs appear separately as lower bounds.',
  harnesses: 'system', reference: ['mini-SWE-agent'], parts, stats,
  async fetch() {
    const ranking = await fetchJson<Ranking>(board.feed);
    const queries = await fetchJson<Breakdown>(files + 'query-results.json');
    return bespokeRows(ranking, queries, await fetchText(files + 'attempts.csv'));
  },
};
export default board;
