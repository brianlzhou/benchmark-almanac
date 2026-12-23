import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { KAGGLE_TERMS } from '../../leaderboards/kaggle-game-arena.ts';
import { fetchJson } from '../util.ts';
import { checkKaggleRun, requireKaggle } from './kaggle-configurations.ts';
import { kaggleTaskIdentity, type KaggleTaskEntry } from './kaggle-task-scores.ts';

type Edition = 1 | 2;
type Task = KaggleTaskEntry['taskResults'][number];

// Kaggle runs SRE and FinOps separately, sometimes on different days. The
// published overall carries the later timestamp, including fractional seconds.
function instant(cell: Task) {
  const [seconds, fraction = ''] = cell.result.evaluationDate.slice(0, -1).split('.');
  return seconds + '.' + fraction.padEnd(9, '0');
}

function scores(results: Task[], edition: Edition) {
  requireKaggle(Array.isArray(results) && results.length === 3, 'expected an overall and two domains');
  const cells = new Map(results.map(c => [c.benchmarkTaskSlug, c]));
  const taskVersion = edition === 1 ? 8 : 10;
  function read(slug: string, name: string, version: number) {
    const cell = cells.get(slug);
    requireKaggle(cell && cell.benchmarkTaskName === name && cell.taskVersion === version &&
      cell.taskVersionNullable === version && cell.hasTaskVersion === true && cell.resultType === 'task' &&
      cell.displayType === 'rawPercentages' && cell.sortOrder === 'descending' &&
      cell.sortRole === (slug ? 'unspecified' : 'primary'), 'ITBench task, version or unit changed');
    checkKaggleRun([cell], cell);
    const result = cell.result, n = result.numericResult!;
    requireKaggle(!result.hasTaskVersionId && !result.taskVersionId && result.numericResultPrivate == null &&
      result.numericResultPublic == null && !n.hasStandardDeviation && !n.standardDeviation && !n.confidenceInterval &&
      n.value >= 0 && n.value <= 100, 'unexpected ITBench grade or statistics');
    return { value: n.value, time: instant(cell) };
  }
  const overall = read('', edition === 1 ? 'Average Score' : '(Overall)', edition);
  const sre = read('/benchmarks/tasks/benchmarkler/itbench-sre-main', 'SRE Score', taskVersion);
  const finops = read('/benchmarks/tasks/benchmarkler/itbench-finops-main-1', 'FinOps Score', taskVersion);
  requireKaggle(overall.time === (sre.time > finops.time ? sre.time : finops.time), 'inconsistent ITBench timestamps');
  // Check Kaggle's published mean. A missing total is never inferred from the domains.
  requireKaggle(overall.value === (sre.value + finops.value) / 2, 'ITBench overall disagrees with domains');
  return {
    score: overall.value, date: overall.time.slice(0, 10), metrics: { sre: sre.value, finops: finops.value },
    // Preserve the original board's stored rounding. The new edition keeps source precision.
    ...(edition === 2 ? { preserveSourceNumbers: true as const } : {}),
  };
}

export function itbench(edition: Edition): Leaderboard {
  // The unversioned URL serves the newest edition even with a versionNumber query.
  const path = '/benchmarks/ibm-research/itbench/versions/' + edition;
  const feed = 'https://www.kaggle.com/api/v1' + path + '/leaderboard';
  return {
    benchmark: edition === 1 ? 'itbench' : 'itbench-kaggle-2',
    url: 'https://www.kaggle.com' + path, feed, terms: KAGGLE_TERMS,
    retainDatedRuns: true,
    headline: 'Kaggle reports the mean of the SRE and FinOps scores. Both tasks use version ' + (edition === 1 ? 8 : 10) + '.',
    parts: {
      sre: { name: 'Site reliability engineering', group: 'Domain' },
      finops: { name: 'FinOps', group: 'Domain' },
    },
    aliases: edition === 1 ? { 'Qwen 3 235B A22B Instruct 2506': 'qwen3-235b-a22b' } : undefined,
    async fetch() {
      const data = await fetchJson<{ rows: KaggleTaskEntry[]; nextPageToken?: string }>(feed, { redirect: 'error' });
      requireKaggle(Array.isArray(data.rows) && !data.nextPageToken &&
        Object.keys(data).every(k => k === 'rows' || k === 'nextPageToken'), 'missing rows or unexpected pagination');
      requireKaggle(data.rows.length >= (edition === 1 ? 13 : 20), 'incomplete ITBench leaderboard');
      const names = new Set<string>(), slugs = new Set<string>();
      return data.rows.map((entry): LeaderboardRow => {
        const { model, slug, setting, config } = kaggleTaskIdentity(entry);
        requireKaggle(entry.candidateClass === 'modelVersion' && !setting && !config &&
          !names.has(model.toLowerCase()) && !slugs.has(slug.toLowerCase()), 'configured or duplicate ITBench model');
        names.add(model.toLowerCase());
        slugs.add(slug.toLowerCase());
        return { model, ...scores(entry.taskResults, edition) };
      });
    },
  };
}
