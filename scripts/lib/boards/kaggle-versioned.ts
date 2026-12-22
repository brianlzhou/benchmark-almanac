// These community boards mix scoreless entries, Boolean grades and numeric task scores.
// Only compare the same published task versions with complete coverage and the same units.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { KAGGLE_TERMS, kaggleFeed } from '../../leaderboards/kaggle-game-arena.ts';
import { fetchJson } from '../util.ts';
import { checkKaggleRun } from './kaggle-configurations.ts';

interface Value {
  value: number;
  hasConfidenceInterval: boolean;
  confidenceInterval: number;
  hasUnevenConfidenceInterval: boolean;
}
interface Result {
  resultCase: string;
  hasNumericResult: boolean;
  numericResult?: Value;
  numericResultNullable?: Value;
  hasBooleanResult: boolean;
  booleanResult?: boolean;
  booleanResultNullable?: boolean;
  hasEvaluationDate: boolean;
  evaluationDate?: string;
}
interface Cell {
  benchmarkTaskName: string;
  benchmarkTaskSlug: string;
  hasTaskVersion: boolean;
  taskVersion: number;
  taskVersionNullable: number;
  resultType: string;
  displayType: string;
  result: Result;
}
interface Entry {
  candidateClass: string;
  modelVersionName: string;
  modelVersionSlug: string;
  modelVersionConfigName?: string;
  modelVersionConfigSlug?: string;
  hasModelVersionConfigName?: boolean;
  hasModelVersionConfigSlug?: boolean;
  harnessName?: string;
  harnessSlug?: string;
  agentName?: string;
  agentSlug?: string;
  taskResults: Cell[];
}

type Task = { slug: string; version: number; key?: string; label?: string };
type Spec = {
  benchmark: string;
  owner: string;
  slug: string;
  headline?: string;
} & (
  | { kind: 'fraction'; tasks: Task[]; preserveScorePrecision?: true }
  | { kind: 'percentage-points' | 'ladder'; tasks: Task[] }
  | { kind: 'pass-rate'; count: number; taskDigest: string; grades?: Record<string, string> }
);

function requireValue(test: unknown, message: string): asserts test {
  if (!test) throw new Error('Kaggle leaderboard: ' + message);
}

function read(cell: Cell): number | boolean | undefined {
  const r = cell.result;
  requireValue(cell.hasTaskVersion && cell.taskVersionNullable === cell.taskVersion && cell.resultType === 'task', 'unknown task version');
  if (r.resultCase === 'none') {
    requireValue(!r.hasNumericResult && !r.hasBooleanResult && r.numericResultNullable == null && r.booleanResultNullable == null, 'ambiguous empty result');
    return undefined;
  }
  requireValue(r.hasEvaluationDate && r.evaluationDate && /^\d{4}-\d\d-\d\dT/.test(r.evaluationDate) && Number.isFinite(Date.parse(r.evaluationDate)), 'invalid date');
  if (r.resultCase === 'booleanResult') {
    requireValue(r.hasBooleanResult && !r.hasNumericResult && typeof r.booleanResultNullable === 'boolean' &&
      r.booleanResultNullable === r.booleanResult && r.numericResultNullable == null, 'invalid Boolean result');
    return r.booleanResultNullable;
  }
  const n = r.numericResultNullable;
  requireValue(r.resultCase === 'numericResult' && r.hasNumericResult && !r.hasBooleanResult && n &&
    Number.isFinite(n.value) && n.value === r.numericResult?.value, 'invalid numeric result');
  requireValue(!n.hasUnevenConfidenceInterval && (!n.hasConfidenceInterval ||
    (Number.isFinite(n.confidenceInterval) && n.confidenceInterval >= 0)), 'invalid interval');
  return n.value;
}

function same(a: number, b: number) {
  requireValue(Math.abs(a - b) < 1e-10, 'overall score disagrees with complete task results');
}

function score(spec: Spec, cells: Cell[]): Omit<LeaderboardRow, 'model'> | undefined {
  const map = new Map(cells.map(c => [c.benchmarkTaskSlug, c]));
  const overall = map.get('');
  requireValue(map.size === cells.length && overall?.benchmarkTaskName === '(Overall)' &&
    overall.taskVersion === 1 && overall.displayType === 'rawValues', 'unexpected overall or duplicate task');
  if (spec.kind === 'pass-rate' && spec.grades) checkKaggleRun(cells, overall);
  map.delete('');
  const total = read(overall);
  requireValue(total === undefined || typeof total === 'number', 'invalid overall');
  for (const c of map.values()) requireValue(c.displayType === 'percentages', 'task unit changed');
  const date = overall.result.evaluationDate?.slice(0, 10);

  if (spec.kind === 'pass-rate') {
    // Hash the sorted task paths and versions so an equally sized replacement set fails too.
    const paths = [...map.values()].map(c => c.benchmarkTaskSlug + '@' + c.taskVersion).sort();
    requireValue(paths.length === spec.count && createHash('sha256').update(paths.join('\n')).digest('hex') === spec.taskDigest, 'pass-rate task set changed');
    const grades = [...map.values()].map(read);
    if (total === undefined || grades.includes(undefined)) return;
    requireValue(grades.every(x => typeof x === 'boolean'), 'expected binary grades');
    same(total, 100 * grades.filter(Boolean).length / grades.length);
    if (spec.grades) {
      // Each Boolean is one named review, shown in the same percentage unit as the board.
      requireValue(Object.keys(spec.grades).length === map.size, 'grade list changed');
      const metrics: Record<string, number> = {};
      for (const key of Object.keys(spec.grades)) {
        const cell = map.get('/benchmarks/tasks/' + spec.owner + '/' + key);
        requireValue(cell?.benchmarkTaskName === key, 'review label changed');
        metrics[key] = cell.result.booleanResult ? 100 : 0;
      }
      return { score: total, date, metrics };
    }
    return { score: total, date };
  }

  requireValue(map.size === spec.tasks.length, 'task count changed');
  const ordered = spec.tasks.map(t => {
    const cell = map.get('/benchmarks/tasks/' + spec.owner + '/' + t.slug);
    requireValue(cell && cell.taskVersion === t.version, 'task identity or version changed');
    return cell;
  });
  const values = ordered.map(read);
  // A Boolean in a numeric column can leave a partial mean in (Overall).
  if (!values.every((v): v is number => typeof v === 'number')) return;
  if (spec.kind === 'percentage-points') {
    if (total === undefined) return;
    same(total, values[0]);
    return { score: total, date };
  }
  requireValue(values.every(v => v >= 0 && v <= 1), 'fraction out of range');
  if (spec.kind === 'ladder') {
    // v0.1 publishes the five-tier score on its only task. Boolean failures
    // belong to a separate pass/fail column and do not establish a tier score.
    same(values[0] * 5, Math.round(values[0] * 5));
    if (total !== undefined) same(total, values[0]);
    return { score: 100 * values[0], date: ordered[0].result.evaluationDate!.slice(0, 10) };
  }
  if (total === undefined) return;
  same(total, values.reduce((a, b) => a + b, 0) / values.length);
  const row: Omit<LeaderboardRow, 'model'> = { score: total * 100, date };
  if (spec.kind === 'fraction' && spec.preserveScorePrecision) row.preserveScorePrecision = true;
  if (ordered.length > 1) {
    row.metrics = Object.fromEntries(spec.tasks.map((t, i) => [t.key!, values[i] * 100]));
  } else {
    // STEU reports a symmetric half-width for the sole task, including zero at full marks.
    const n = ordered[0].result.numericResultNullable!;
    if (n.hasConfidenceInterval) {
      row.low = (n.value - n.confidenceInterval) * 100;
      row.high = (n.value + n.confidenceInterval) * 100;
    }
  }
  return row;
}

export function kaggleVersioned(spec: Spec): Leaderboard {
  const feed = kaggleFeed(spec.owner, spec.slug);
  const parts = spec.kind === 'pass-rate' ? spec.grades : spec.tasks.length > 1
    ? Object.fromEntries(spec.tasks.map(t => [t.key!, { name: t.label!, group: 'Task' }]))
    : undefined;
  return {
    benchmark: spec.benchmark,
    url: 'https://www.kaggle.com/benchmarks/' + spec.owner + '/' + spec.slug,
    feed,
    terms: KAGGLE_TERMS,
    headline: spec.headline,
    parts,
    async fetch() {
      const { rows, nextPageToken } = await fetchJson<{ rows: Entry[]; nextPageToken?: string }>(feed);
      requireValue(!nextPageToken && Array.isArray(rows), 'missing rows or unexpected pagination');
      const out: LeaderboardRow[] = [];
      const byName = new Map<string, string>(), bySlug = new Map<string, string>();
      const seen = new Set<string>(), seenSlugs = new Set<string>();
      for (const r of rows) {
        const model = r.modelVersionName.trim(), slug = r.modelVersionSlug.trim();
        requireValue(model && slug && r.candidateClass === 'modelVersion' && !r.agentName && !r.agentSlug &&
          !r.harnessName && !r.harnessSlug, 'unexpected candidate type');
        if (spec.kind === 'pass-rate' && spec.grades) {
          const named = !!r.modelVersionConfigName?.trim(), coded = !!r.modelVersionConfigSlug?.trim();
          requireValue(named === coded && named === (r.hasModelVersionConfigName ?? false) &&
            coded === (r.hasModelVersionConfigSlug ?? false), 'partial model configuration');
        }
        const v = score(spec, r.taskResults);
        if (!v) continue;
        const name = model.toLowerCase();
        requireValue((byName.get(name) ?? slug) === slug && (bySlug.get(slug) ?? name) === name, 'ambiguous model version');
        byName.set(name, slug);
        bySlug.set(slug, name);
        const setting = r.modelVersionConfigName?.trim() || r.modelVersionConfigSlug?.trim() || undefined;
        const key = JSON.stringify([name, setting?.toLowerCase()]);
        const slugKey = JSON.stringify([slug, r.modelVersionConfigSlug?.trim() || setting]);
        requireValue(!seen.has(key) && !seenSlugs.has(slugKey), 'duplicate model configuration');
        seen.add(key);
        seenSlugs.add(slugKey);
        out.push({ model, ...v, ...(setting ? { setting } : {}) });
      }
      requireValue(byName.size >= 5, 'fewer than five scored model versions');
      return out;
    },
  };
}
