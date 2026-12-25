// These boards publish a numeric overall. The task display tag says
// "percentages" even for the BotBowl Elo rating. Keep the raw overall and units.
import { isDeepStrictEqual } from 'node:util';
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { KAGGLE_TERMS, kaggleFeed } from '../../leaderboards/kaggle-game-arena.ts';
import { fetchJson } from '../util.ts';
import { kaggleTaskIdentity, type KaggleTaskEntry } from './kaggle-task-scores.ts';
import { requireKaggle } from './kaggle-configurations.ts';

type Cell = KaggleTaskEntry['taskResults'][number] & {
  result: { hasNumericResultPrivate?: boolean; hasNumericResultPublic?: boolean; customAdditionalResults?: unknown[] };
};
type Task = { slug: string; name: string; version: number; label: string };
type Spec = {
  owner: string;
  slug: string;
  kind: 'rating' | 'fraction' | 'points';
  tasks: Task[];
  headline: string;
  unrated?: readonly [string, string, string][];
};

function timestamp(result: Cell['result']) {
  const t = result.evaluationDate;
  requireKaggle(result.hasEvaluationDate && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(t) &&
    Number.isFinite(Date.parse(t)) && new Date(t).toISOString().slice(0, 19) === t.slice(0, 19), 'bad evaluation date');
  const [time, precision = ''] = t.slice(0, -1).split('.');
  return time + '.' + precision.padEnd(9, '0');
}

function numeric(cell: Cell, interval: boolean) {
  const r = cell.result, n = r.numericResult;
  requireKaggle(r.resultCase === 'numericResult' && r.hasNumericResult && !r.hasBooleanResult &&
    !r.booleanResult && r.booleanResultNullable == null && n && Number.isFinite(n.value) &&
    isDeepStrictEqual(n, r.numericResultNullable) && n.hasConfidenceInterval === interval &&
    !n.hasUnevenConfidenceInterval && !n.unevenConfidenceInterval && !n.hasStandardDeviation && !n.standardDeviation &&
    (interval ? Number.isFinite(n.confidenceInterval) && n.confidenceInterval! >= 0 : !n.confidenceInterval),
    'invalid numeric result or interval');
  return n;
}

export function kagglePublishedScores(spec: Spec): Leaderboard {
  const url = 'https://www.kaggle.com/benchmarks/' + spec.owner + '/' + spec.slug;
  const feed = kaggleFeed(spec.owner, spec.slug).replace('/leaderboard', '/versions/1/leaderboard');
  const multi = spec.tasks.length > 1;
  // SVG drawing level reports a 100-point grade without an uncertainty interval.
  const points = spec.kind === 'points';
  if (points) requireKaggle(spec.tasks.length === 1, 'expected one graded task');
  const parts = multi ? Object.fromEntries(spec.tasks.map(t => [t.slug, {
    name: t.label, group: 'Task', unit: 'score', note: 'Version ' + t.version + '. Scores range from 0 to 1.',
  }])) : undefined;
  async function read() {
    const data = await fetchJson<{ rows: KaggleTaskEntry[]; nextPageToken?: string }>(feed, { redirect: 'error' });
    requireKaggle(Array.isArray(data.rows) && !data.nextPageToken &&
      Object.keys(data).every(k => k === 'rows' || k === 'nextPageToken'), 'unexpected response or pagination');
    const labels = new Set<string>(), slugs = new Set<string>();
    const out: LeaderboardRow[] = [];
    for (const r of data.rows) {
      const { model, slug, setting, config } = kaggleTaskIdentity(r);
      const label = model.toLowerCase();
      requireKaggle(!setting && !config && !labels.has(label) && !slugs.has(slug), 'new setting or duplicate model');
      labels.add(label);
      slugs.add(slug);
      const columns = new Map(r.taskResults.map(c => [c.benchmarkTaskSlug, c]));
      const overall = columns.get('');
      requireKaggle(columns.size === r.taskResults.length && columns.size === spec.tasks.length + 1 &&
        overall?.benchmarkTaskName === '(Overall)' && overall.taskVersion === 1, 'unexpected columns or overall');
      for (const c of r.taskResults) {
        const x: Cell['result'] = c.result;
        requireKaggle(c.resultType === 'task' && c.hasTaskVersion && c.taskVersion === c.taskVersionNullable &&
          c.sortRole === (c === overall ? 'primary' : 'unspecified') && c.sortOrder === 'descending' &&
          c.displayType === (c === overall ? 'rawValues' : 'percentages') &&
          !x.hasNumericResultPrivate && !x.hasNumericResultPublic && x.numericResultPrivate == null &&
          x.numericResultPublic == null && !x.customAdditionalResults?.length && !x.hasTaskVersionId &&
          !x.taskVersionId, 'changed units, role or additional result');
      }
      const cells = spec.tasks.map(t => {
        const c = columns.get('/benchmarks/tasks/' + spec.owner + '/' + t.slug);
        requireKaggle(c && c.taskVersion === t.version && c.benchmarkTaskName === t.name, 'task identity or version changed');
        return c;
      });
      const top = overall.result, first = cells[0].result;
      if (top.resultCase === 'none') {
        // A failed Boolean run has no Elo rating. Review each new omission.
        requireKaggle(spec.kind === 'rating' && !multi && !top.hasEvaluationDate && !top.evaluationDate &&
          !top.hasNumericResult && !top.hasBooleanResult && !top.numericResult && !top.numericResultNullable &&
          !top.booleanResult && top.booleanResultNullable == null && first.resultCase === 'booleanResult' &&
          first.hasBooleanResult && first.booleanResult === false && first.booleanResultNullable === false &&
          !first.hasNumericResult && !first.numericResult && !first.numericResultNullable && first.hasEvaluationDate &&
          spec.unrated?.some(([name, id, date]) => name === model && id === slug && date === first.evaluationDate),
          'new or ambiguous missing overall');
        continue;
      }
      const score = numeric(overall, false).value;
      const fields = cells.map(c => numeric(c, !multi && !points));
      const values = fields.map(n => n.value);
      if (points) requireKaggle(score >= 0 && score <= 100, 'grade outside 0 to 100');
      if (spec.kind === 'fraction') requireKaggle([score, ...values].every(v => v >= 0 && v <= 1), 'fraction outside 0 to 1');
      // Some Doublets groups ran two days earlier. The last group dates the published overall.
      requireKaggle(timestamp(top) === cells.map(c => timestamp(c.result)).sort().at(-1), 'stale overall');
      requireKaggle(multi ? Math.abs(score - values.reduce((a, b) => a + b, 0) / values.length) <= 2 * Number.EPSILON
        : score === values[0], 'published overall disagrees with tasks');
      const result: LeaderboardRow = { model, score, date: top.evaluationDate.slice(0, 10), preserveSourceNumbers: true };
      if (multi) result.metrics = Object.fromEntries(spec.tasks.map((t, i) => [t.slug, values[i]]));
      else if (!points) {
        // Keep the printed half-width even when sync drops a zero-width interval.
        const ci = fields[0].confidenceInterval!;
        result.metrics = { ci };
        result.low = score - ci;
        result.high = score + ci;
      }
      out.push(result);
    }
    requireKaggle(out.length >= 5, 'fewer than five scored model versions');
    return out;
  }
  const board: Leaderboard = {
    benchmark: spec.slug, url, feed, terms: KAGGLE_TERMS, retainDatedRuns: true, headline: spec.headline, parts, fetch: read,
  };
  if (multi) board.fetchWithTables = async (resolve, retrieved) => {
    const rows = await read();
    return { rows, tables: { [spec.slug]: [{
      key: 'kaggle-tasks', title: 'Scores by puzzle group', source: feed, retrieved,
      locator: 'Kaggle benchmark version 1, task results beside the overall score.',
      condition: spec.headline,
      columns: spec.tasks.map(t => ({
        name: t.label, definition: t.name + ' (version ' + t.version + ').', unit: 'score', kind: 'score', better: 'higher',
      })),
      rows: rows.map(r => {
        const model = resolve(r.model);
        return { label: r.model, ...(model ? { model } : {}), values: spec.tasks.map(t => r.metrics![t.slug]) };
      }),
    }] } };
  };
  return board;
}
