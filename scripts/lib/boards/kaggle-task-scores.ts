import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { KAGGLE_TERMS, kaggleFeed } from '../../leaderboards/kaggle-game-arena.ts';
import { fetchJson } from '../util.ts';
import { checkKaggleRun, requireKaggle, type Cell } from './kaggle-configurations.ts';

type Task = { slug: string; version: number; name?: string; label: string };
type Board = {
  benchmark: string;
  owner: string;
  slug: string;
  boardVersion?: number;
  minimum: number;
  kind: 'fraction' | 'boolean';
  tasks: Task[];
};

type TaskCell = Cell & {
  sortRole: string;
  sortOrder: string;
  result: Cell['result'] & {
    booleanResult?: boolean;
    booleanResultNullable?: boolean;
    hasTaskVersionId?: boolean;
    taskVersionId?: number;
    numericResultPrivate?: unknown;
    numericResultPublic?: unknown;
    numericResult?: { hasStandardDeviation?: boolean; standardDeviation?: number };
  };
};
export type KaggleTaskEntry = {
  candidateClass: string;
  modelVersionName: string;
  modelVersionSlug: string;
  modelVersionConfigName: string;
  modelVersionConfigSlug: string;
  hasModelVersionConfigName: boolean;
  hasModelVersionConfigSlug: boolean;
  modelVersionConfigNameNullable?: string;
  modelVersionConfigSlugNullable?: string;
  taskResults: TaskCell[];
};

export function kaggleTaskIdentity(r: KaggleTaskEntry) {
  const model = r.modelVersionName, slug = r.modelVersionSlug;
  requireKaggle(typeof model === 'string' && model && model.trim() === model &&
    typeof slug === 'string' && slug && slug.trim() === slug &&
    (r.candidateClass === 'modelVersion' || r.candidateClass === 'modelVersionConfig'), 'invalid model version');
  // An agent, a harness or a new setting field must not vanish behind a plain model name.
  for (const [key, value] of Object.entries(r)) {
    if (key === 'candidateClass' || key === 'taskResults' || /^(?:modelVersion(?:Name|Slug)|(?:hasModelVersion|modelVersion)Config(?:Name|Slug)(?:Nullable)?)$/.test(key)) continue;
    requireKaggle(/^(?:has)?(?:agent|harness)(Name|Slug)(Nullable)?$/i.test(key) &&
      (value === '' || value === false || value == null), 'unexpected identity field ' + key);
  }
  const label = r.modelVersionConfigName, config = r.modelVersionConfigSlug;
  requireKaggle(typeof label === 'string' && typeof config === 'string' &&
    label === label.trim() && config === config.trim() && !!label === !!config &&
    r.hasModelVersionConfigName === !!label && r.hasModelVersionConfigSlug === !!config &&
    (r.modelVersionConfigNameNullable === undefined || r.modelVersionConfigNameNullable === label) &&
    (r.modelVersionConfigSlugNullable === undefined || r.modelVersionConfigSlugNullable === config), 'incomplete model configuration');
  if (r.candidateClass === 'modelVersionConfig') {
    requireKaggle(label && label.startsWith(model + ' ') &&
      r.modelVersionConfigNameNullable === label && r.modelVersionConfigSlugNullable === config, 'ambiguous configured run');
  }
  const setting = label.startsWith(model + ' ') ? label.slice(model.length + 1) : label;
  requireKaggle(setting.trim() === setting && (!label || (setting && setting !== model)), 'empty setting');
  return { model, slug, setting, config };
}

function values(spec: Board, results: TaskCell[]) {
  const cells = new Map(results.map(c => [c.benchmarkTaskSlug, c]));
  const overall = cells.get('');
  requireKaggle(cells.size === results.length && cells.size === spec.tasks.length + 1 &&
    overall?.benchmarkTaskName === '(Overall)' && overall.taskVersion === 1, 'unexpected task set or overall');
  // The feed uses the same display tags for raw fractions and Boolean grades.
  // The actual result types and versions establish the comparison.
  const binary = spec.kind === 'boolean';
  if (binary) checkKaggleRun(results, overall);
  else for (const cell of results) checkKaggleRun([cell], cell);
  const date = overall.result.evaluationDate.slice(0, 10);
  for (const c of results) {
    const n = c.result.numericResult;
    requireKaggle(c.hasTaskVersion === true && c.resultType === 'task' && c.taskVersionNullable === c.taskVersion &&
      c.displayType === (c === overall ? 'rawValues' : 'percentages') &&
      c.sortRole === (c === overall ? 'primary' : 'unspecified') && c.sortOrder === 'descending',
      'task version, role or unit changed');
    requireKaggle(c.result.evaluationDate.slice(0, 10) === date, 'mixed evaluation dates');
    requireKaggle(!c.result.hasTaskVersionId && !c.result.taskVersionId &&
      c.result.numericResultPrivate == null && c.result.numericResultPublic == null &&
      !n?.hasStandardDeviation && !n?.standardDeviation && !n?.confidenceInterval, 'unexpected additional result');
  }
  const score = overall.result.numericResult!.value;
  const metrics: Record<string, number> = {};
  for (const task of spec.tasks) {
    const cell = cells.get('/benchmarks/tasks/' + spec.owner + '/' + task.slug);
    requireKaggle(cell && cell.taskVersion === task.version && cell.benchmarkTaskName === (task.name ?? task.slug),
      'task identity or version changed');
    const value = binary ? Number(cell.result.booleanResult) : cell.result.numericResult!.value;
    requireKaggle(value >= 0 && value <= 1, 'task value outside 0 to 1');
    metrics[task.slug] = value;
  }
  const sum = Object.values(metrics).reduce((a, b) => a + b, 0);
  const expected = (binary ? 100 : 1) * sum / spec.tasks.length;
  // Validate the published total. Never substitute an average for a missing score.
  requireKaggle(score >= 0 && score <= (binary ? 100 : 1) &&
    (binary ? score === expected : Math.abs(score - expected) <= Number.EPSILON * 2), 'overall disagrees with tasks');
  return { score, date, metrics, preserveSourceNumbers: true as const };
}

export function kaggleTaskScores(spec: Board): Leaderboard {
  const version = spec.boardVersion;
  if (version !== undefined) requireKaggle(Number.isSafeInteger(version) && version > 0, 'invalid benchmark version');
  const suffix = version === undefined ? '' : '/versions/' + version;
  const feed = kaggleFeed(spec.owner, spec.slug).replace(/\/leaderboard$/, suffix + '/leaderboard');
  const url = 'https://www.kaggle.com/benchmarks/' + spec.owner + '/' + spec.slug + suffix;
  const binary = spec.kind === 'boolean';
  const unit = binary ? 'A pass is 1 and a failure is 0.' : 'Scores range from 0 to 1.';
  const headline = binary
    ? 'Kaggle reports the percentage of tasks passed. ' + unit
    : 'Kaggle reports the mean of the task scores. ' + unit;
  const parts = Object.fromEntries(spec.tasks.map(t => [t.slug, {
    name: t.label, group: 'Task', unit: 'score', note: 'Version ' + t.version + '. ' + unit,
  }]));
  async function read() {
    const data = await fetchJson<{ rows: KaggleTaskEntry[]; nextPageToken?: string }>(feed, { redirect: 'error' });
    requireKaggle(Array.isArray(data.rows) && !data.nextPageToken && Object.keys(data).every(k =>
      k === 'rows' || k === 'nextPageToken'), 'missing rows or unexpected pagination');
    const names = new Map<string, string>(), slugs = new Map<string, string>();
    const labels = new Set<string>(), configs = new Set<string>();
    const rows = data.rows.map(r => {
      const { model, slug, setting, config } = kaggleTaskIdentity(r);
      const key = model.toLowerCase(), label = JSON.stringify([key, setting.toLowerCase()]);
      requireKaggle((names.get(key) ?? slug) === slug && (slugs.get(slug) ?? key) === key &&
        !labels.has(label) && (!config || !configs.has(config.toLowerCase())), 'duplicate or conflicting model configuration');
      names.set(key, slug);
      slugs.set(slug, key);
      labels.add(label);
      if (config) configs.add(config.toLowerCase());
      return { model, ...(setting ? { setting } : {}), ...values(spec, r.taskResults) } satisfies LeaderboardRow;
    });
    requireKaggle(names.size >= spec.minimum, 'too few distinct model versions');
    return rows;
  }
  return {
    benchmark: spec.benchmark, feed, url, terms: KAGGLE_TERMS, retainDatedRuns: true, headline, parts, fetch: read,
    async fetchWithTables(resolve, retrieved) {
      const rows = await read();
      return { rows, tables: { [spec.benchmark]: [{
        key: 'kaggle-tasks', title: binary ? 'Task outcomes' : 'Task scores', source: url, retrieved,
        locator: 'Kaggle leaderboard, task results for each model version beside (Overall)',
        condition: headline,
        columns: spec.tasks.map(t => ({
          name: t.label, definition: (t.name ?? t.slug) + ' (version ' + t.version + '). ' + unit,
          unit: 'score', better: 'higher', kind: 'score',
        })),
        rows: rows.map(r => {
          const model = resolve(r.model);
          return { label: r.model, ...(model ? { model } : {}), ...(r.setting ? { setting: r.setting } : {}),
            values: spec.tasks.map(t => r.metrics[t.slug]) };
        }),
      }] } };
    },
  };
}
