// Epoch's live run export. Select the exact task version to keep public/private sets and successors separate.
// Headline scores are fractions. Token fields are whole-run totals, so they are not output tokens per task.
import { fetchText, parseCsv } from '../util.ts';
import type { LeaderboardRow } from '../../leaderboards/types.ts';
export const EPOCH_RUNS_FEED = 'https://epoch.ai/data/benchmarks.csv';
export const EPOCH_TERMS = 'Epoch AI publishes its benchmark data under CC BY 4.0. The almanac credits and links Epoch AI.';
export const EPOCH_SCORE_STATS = {
  meanScore: { name: 'Mean score', unit: '%', better: 'higher' as const },
  run_billable_input_tokens: { name: 'Run billable input tokens', unit: 'tokens', better: 'lower' as const },
  run_billable_output_tokens: { name: 'Run billable output tokens', unit: 'tokens', better: 'lower' as const },
  run_cache_read_tokens: { name: 'Run cache read tokens', unit: 'tokens' },
  run_cache_write_tokens: { name: 'Run cache write tokens', unit: 'tokens', better: 'lower' as const },
  'scorer:proof_scorer': { name: 'Proof scorer score', unit: '%', better: 'higher' as const },
  'scorer:verification_code': { name: 'Verification code score', unit: '%', better: 'higher' as const },
  'scorer:furniture_score/accuracy': { name: 'Furniture assembly accuracy', unit: '%', better: 'higher' as const },
  'scorer:win_rate/all': { name: 'Win rate', unit: '%', better: 'higher' as const },
  'scorer:manual_inspection': { name: 'Manual inspection score', unit: '%', better: 'higher' as const },
  'scorer:bench/exact': { name: 'Exact match score', unit: '%', better: 'higher' as const },
  'scorer:ebr_scorer': { name: 'EBR scorer accuracy', unit: '%', better: 'higher' as const },
  'scorer:normalized_string_match': { name: 'Normalized string match score', unit: '%', better: 'higher' as const },
  'scorer:sympy_equiv': { name: 'SymPy equivalence score', unit: '%', better: 'higher' as const },
  'scorer:model_graded_equiv': { name: 'Model graded equivalence score', unit: '%', better: 'higher' as const },
  'scorer:solve_at_100': { name: 'End to end solve rate', unit: '%', better: 'higher' as const },
  'scorer:agent_submitted_next_move_scorer': { name: 'Submitted next move accuracy', unit: '%', better: 'higher' as const },
  'scorer:exact_match_next_move_scorer': { name: 'Exact match next move accuracy', unit: '%', better: 'higher' as const },
  'scorer:model_extracted_exact_match': { name: 'Extracted exact match score', unit: '%', better: 'higher' as const },
  'scorer:model_graded': { name: 'Model graded score', unit: '%', better: 'higher' as const },
  'scorer:exact': { name: 'Exact match score', unit: '%', better: 'higher' as const },
  'scorer:choice': { name: 'Multiple choice accuracy', unit: '%', better: 'higher' as const },
  'scorer:simpleqa_scorer': { name: 'SimpleQA scorer accuracy', unit: '%', better: 'higher' as const },
  'scorer:swe_bench_scorer': { name: 'SWE-bench scorer accuracy', unit: '%', better: 'higher' as const },
  'scorerSpread:proof_scorer': { name: 'Proof scorer spread', unit: '%' },
  'scorerSpread:verification_code': { name: 'Verification code spread', unit: '%' },
  'scorerSpread:furniture_score/accuracy': { name: 'Furniture assembly accuracy spread', unit: '%' },
  'scorerSpread:win_rate/all': { name: 'Win rate spread', unit: '%' },
  'scorerSpread:manual_inspection': { name: 'Manual inspection spread', unit: '%' },
  'scorerSpread:bench/exact': { name: 'Exact match spread', unit: '%' },
  'scorerSpread:ebr_scorer': { name: 'EBR scorer spread', unit: '%' },
  'scorerSpread:normalized_string_match': { name: 'Normalized string match spread', unit: '%' },
  'scorerSpread:sympy_equiv': { name: 'SymPy equivalence spread', unit: '%' },
  'scorerSpread:model_graded_equiv': { name: 'Model graded equivalence spread', unit: '%' },
  'scorerSpread:solve_at_100': { name: 'End to end solve rate spread', unit: '%' },
  'scorerSpread:agent_submitted_next_move_scorer': { name: 'Submitted next move spread', unit: '%' },
  'scorerSpread:exact_match_next_move_scorer': { name: 'Exact match next move spread', unit: '%' },
  'scorerSpread:model_extracted_exact_match': { name: 'Extracted exact match spread', unit: '%' },
  'scorerSpread:model_graded': { name: 'Model graded spread', unit: '%' },
  'scorerSpread:exact': { name: 'Exact match spread', unit: '%' },
  'scorerSpread:choice': { name: 'Multiple choice spread', unit: '%' },
  'scorerSpread:simpleqa_scorer': { name: 'SimpleQA scorer spread', unit: '%' },
  'scorerSpread:swe_bench_scorer': { name: 'SWE-bench scorer spread', unit: '%' },
  'Training compute (FLOP)': { name: 'Training compute', unit: 'count' },
  'Training compute cost (2023 USD)': { name: 'Training compute cost', unit: 'usd', better: 'lower' as const },
  'Training dataset size (datapoints)': { name: 'Training dataset size', unit: 'count' },
  'Finetune compute (FLOP)': { name: 'Finetune compute', unit: 'count' },
  'Hardware quantity': { name: 'Hardware count', unit: 'count' },
  Citations: { name: 'Model paper citations', unit: 'count' },
  Epochs: { name: 'Training epochs', unit: 'count' },
  'Batch size': { name: 'Training batch size', unit: 'count' },
  activeParams: { name: 'Active parameters', unit: 'billions' },
};
let cachedCsv: Promise<Record<string, string>[]> | undefined;
function epochCsv(): Promise<Record<string, string>[]> {
  cachedCsv ??= fetchText(EPOCH_RUNS_FEED).then(parseCsv);
  return cachedCsv;
}
export async function epochRunRows(task: string): Promise<LeaderboardRow[]> {
  const rows: LeaderboardRow[] = [];
  for (const r of await epochCsv()) {
    if (r.task !== task || !r['Best score (across scorers)']?.trim()) continue;
    const score = Number(r['Best score (across scorers)']);
    if (!Number.isFinite(score) || score < 0 || score > 1) throw new Error(`Invalid Epoch fraction for ${task}`);
    const effort = r.model.match(/_(max|xhigh|high|medium|low|minimal|none|thinking|non-thinking|\d+[kK])$/);
    const model = effort ? r.model.slice(0, effort.index) : r.model;
    const metrics: Record<string, number> = {};
    for (const key of ['billable_input_tokens','billable_output_tokens','cache_read_tokens','cache_write_tokens']) {
      if (r[key]?.trim() && Number.isFinite(Number(r[key]))) metrics[`run_${key}`] = Number(r[key]);
    }
    if (r.stderr?.trim() && Number.isFinite(Number(r.stderr))) metrics.stderr = Number(r.stderr) * 100;
    if (r.mean_score?.trim() && Number.isFinite(Number(r.mean_score))) metrics.meanScore = Number(r.mean_score) * 100;
    for (const match of (r.Scores ?? '').matchAll(/(?:^|[,;]\s*)([^,:;]+):\s*([\d.]+)(?:±([\d.]+))?/g)) {
      const key = match[1].trim();
      metrics['scorer:' + key] = Number(match[2]) * 100;
      if (match[3]) metrics['scorerSpread:' + key] = Number(match[3]) * 100;
    }
    for (const key of ['Training compute (FLOP)', 'Training dataset size (datapoints)', 'Training compute cost (2023 USD)', 'Finetune compute (FLOP)', 'Hardware quantity', 'Citations', 'Epochs', 'Batch size']) {
      if (r[key]?.trim() && Number.isFinite(Number(r[key]))) metrics[key] = Number(r[key]);
    }
    const setting = [effort?.[1], r['task version'] ? `task version ${r['task version']}` : undefined].filter(Boolean).join(', ') || undefined;
    const access = r['Model accessibility'];
    const size = Number(r.Parameters);
    const active = r['Parameters notes']?.match(/\b(\d+(?:\.\d+)?)\s*(B|billion) active\b/);
    if (active) metrics.activeParams = Number(active[1]);
    const license = r['Accessibility notes']?.match(/^(Modified MIT|MIT|Apache-2\.0|Apache 2\.0)(?: [Ll]icense)?(?:$|\s)/)?.[1];
    rows.push({ model, score: score * 100, setting, harness: 'Epoch',
      open: access?.startsWith('Open weights') ? true : ['API access','Hosted access (no API)','Unreleased'].includes(access) ? false : undefined,
      params: r.Parameters?.trim() && Number.isFinite(size) && size > 0 ? size / 1e9 : undefined,
      link: [r['log viewer'], r.logs].find(url => url?.startsWith('https://')), license, date: r.started_at?.slice(0, 10) || undefined, metrics });
  }
  if (!rows.length) throw new Error(`Epoch run export has no rows for ${task}`);
  return rows;
}

const supplements = {
  'ebr-bench': {
    task: 'EBR-bench (before practice)', key: 'epoch-before-practice', title: 'EBR-bench before practice',
    condition: 'Epoch AI scored these runs before practice. The main results cover the separate EBR-bench task.',
  },
  frontiermath: {
    task: 'FrontierMath-2025-02-28-Public', key: 'epoch-public-2025-02-28', title: 'FrontierMath public set · February 2025',
    condition: 'Epoch AI scored this public set separately from the original private set and the later v2 set.',
  },
  'frontiermath-tier-4': {
    task: 'FrontierMath-Tier-4-2025-07-01-Public', key: 'epoch-public-2025-07-01', title: 'FrontierMath Tier 4 public set · July 2025',
    condition: 'Epoch AI scored this public set separately from the original private Tier 4 set and the later v2 set.',
  },
} as const;

type SupplementId = keyof typeof supplements;
type RunTable = import('../../../src/lib/measure-tables.ts').MeasureTable;

// Keep the original model version. A display name alone can collapse two distinct snapshots.
export function epochSupplementTable(id: SupplementId, retrieved: string, records: Record<string, string>[]): RunTable {
  const { task, key, title, condition } = supplements[id];
  const rows: RunTable['rows'] = [];
  const seen = new Set<string>();
  const identities = new Set<string>();
  for (const r of records) {
    if (r.task !== task || r.Status !== 'Success') continue;
    const label = r.id_model_version;
    const date = r.started_at?.slice(0, 10);
    if (!label?.trim() || label !== r.model || label !== label.trim() || r.original_task_name !== task ||
        !r.id_runs?.trim() || seen.has(r.id_runs) || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(r.started_at) ||
        !Number.isFinite(Date.parse(r.started_at)) || new Date(r.started_at).toISOString().slice(0, 10) !== date) {
      throw new Error('Check Epoch task, model version, date or run ID for ' + task);
    }
    seen.add(r.id_runs);
    const identity = JSON.stringify([label, r['task version'] || '', date]);
    if (identities.has(identity)) throw new Error('Indistinguishable Epoch runs for ' + task);
    identities.add(identity);
    const fraction = (name: string) => {
      const text = r[name]?.trim();
      const score = Number(text);
      if (!text || !/^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(text) || !Number.isFinite(score) || score < 0 || score > 1) {
        throw new Error('Invalid Epoch ' + name + ' for ' + task);
      }
      return score * 100;
    };
    const headline = fraction('Best score (across scorers)');
    const mean = fraction('mean_score'), stderr = fraction('stderr');
    if (fraction('best_score') !== headline || headline !== mean) throw new Error('Epoch score fields disagree for ' + task);
    // These tasks use a single scorer. The annotation rounds its fractions to two decimals.
    if (r.Scores !== undefined) {
      const scorer = id === 'ebr-bench' ? 'ebr_scorer' : 'verification_code';
      const reported = /^(\w+):([01](?:\.\d+)?)±([01](?:\.\d+)?)$/.exec(r.Scores);
      if (!reported || reported[1] !== scorer || Math.abs(Number(reported[2]) * 100 - mean) > 0.500000001 ||
          Math.abs(Number(reported[3]) * 100 - stderr) > 0.500000001) {
        throw new Error('Check Epoch scorer for ' + task);
      }
    }
    const setting = [r['Unique display name'] || r['Display name'], r['task version'] && 'Task version ' + r['task version'], date]
      .filter(Boolean).join(' · ');
    rows.push({ label, setting, values: [headline, mean, stderr] });
  }
  if (!rows.length) throw new Error('No successful Epoch runs for ' + task);
  return {
    key, title, source: EPOCH_RUNS_FEED, retrieved, condition,
    locator: 'Epoch AI benchmarks.csv, task “' + task + '”, successful runs only.',
    note: 'Epoch AI publishes the run data under CC BY 4.0. Dates show when each run started in UTC.',
    columns: [
      { name: 'Best score', definition: 'Best score across scorers for this run.', unit: '%', better: 'higher', kind: 'score' },
      { name: 'Mean score', definition: 'Mean score that Epoch AI reports for the same run.', unit: '%', better: 'higher', kind: 'score' },
      { name: 'Standard error', definition: 'Standard error in percentage points.', unit: 'pp', better: null, kind: 'stat' },
    ],
    rows,
  };
}

export async function epochSupplement(id: SupplementId, retrieved: string) {
  return { [id]: [epochSupplementTable(id, retrieved, await epochCsv())] };
}
