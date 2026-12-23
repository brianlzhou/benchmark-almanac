// Kaggle replaced the participant set in December 2026. The earlier results
// live in a dated study. The old reader did not retain the task version.
import { isDeepStrictEqual } from 'node:util';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, today } from '../lib/util.ts';
import { requireKaggle } from '../lib/boards/kaggle-configurations.ts';
import { kaggleTaskIdentity, type KaggleTaskEntry } from '../lib/boards/kaggle-task-scores.ts';

const FEED = 'https://www.kaggle.com/api/v1/benchmarks/deepmind/simpleqa-verified/leaderboard';
const TASK = '/benchmarks/tasks/benchmarkler/simpleqa-verified-task';
const VERSION = 9;

export function simpleqaVerifiedRows(data: unknown): LeaderboardRow[] {
  const feed = data as { rows?: KaggleTaskEntry[]; nextPageToken?: string } | null;
  const rows = feed?.rows;
  requireKaggle(Array.isArray(rows) && rows.length >= 48 && !feed?.nextPageToken, 'incomplete SimpleQA Verified board');
  const retrieved = today();
  const names = new Set<string>();
  const slugs = new Set<string>();
  return rows.map(r => {
    const { model, slug, setting } = kaggleTaskIdentity(r);
    requireKaggle(r.candidateClass === 'modelVersion' && !setting &&
      !names.has(model.toLowerCase()) && !slugs.has(slug.toLowerCase()), 'changed or duplicate SimpleQA identity');
    names.add(model.toLowerCase());
    slugs.add(slug.toLowerCase());
    if (model.toLowerCase() === 'gpt-3.5 turbo') {
      requireKaggle(model === 'GPT-3.5 Turbo' && slug === 'gpt-3.5-turbo-1106', 'changed GPT-3.5 alias');
    }

    requireKaggle(Array.isArray(r.taskResults) && r.taskResults.length === 1, 'changed SimpleQA task set');
    const task = r.taskResults[0];
    requireKaggle(task.benchmarkTaskSlug === TASK && task.benchmarkTaskName === 'SimpleQA Verified' &&
      task.hasTaskVersion === true && task.taskVersion === VERSION && task.taskVersionNullable === VERSION &&
      task.displayType === 'percentages' && task.resultType === 'task' &&
      task.sortRole === 'primary' && task.sortOrder === 'descending', 'review SimpleQA task version or scale');

    const result: typeof task.result & {
      hasNumericResultPublic?: boolean;
      hasNumericResultPrivate?: boolean;
      customAdditionalResults?: unknown[];
    } = task.result;
    const stamp = result?.evaluationDate;
    requireKaggle(result?.hasEvaluationDate === true && typeof stamp === 'string' &&
      /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(stamp) &&
      Number.isFinite(Date.parse(stamp)) && new Date(stamp).toISOString().slice(0, 19) === stamp.slice(0, 19) &&
      stamp.slice(0, 10) >= '2026-12-22' && stamp.slice(0, 10) <= retrieved, 'invalid SimpleQA version 9 run date');
    const n = result.numericResult;
    requireKaggle(result.resultCase === 'numericResult' && result.hasNumericResult === true &&
      result.hasBooleanResult === false && result.booleanResultNullable == null && !result.booleanResult &&
      !result.hasTaskVersionId && !result.taskVersionId && !result.hasNumericResultPublic &&
      !result.hasNumericResultPrivate && result.numericResultPrivate == null &&
      result.numericResultPublic == null && Array.isArray(result.customAdditionalResults) && result.customAdditionalResults.length === 0 &&
      n && isDeepStrictEqual(n, result.numericResultNullable) &&
      Number.isFinite(n.value) && n.value >= 0 && n.value <= 1, 'invalid SimpleQA result');
    const ci = n.confidenceInterval;
    requireKaggle(n.hasConfidenceInterval === true && typeof ci === 'number' && Number.isFinite(ci) &&
      ci >= 0 && ci <= 1 && 'confidenceIntervalNullable' in n && n.confidenceIntervalNullable === ci &&
      n.hasUnevenConfidenceInterval === false && n.unevenConfidenceInterval == null &&
      !n.hasStandardDeviation && !n.standardDeviation, 'review SimpleQA interval');
    const low = (n.value - ci) * 100;
    const high = (n.value + ci) * 100;
    return {
      model, score: n.value * 100, date: stamp.slice(0, 10), low, high, preserveSourceNumbers: true,
      metrics: { ciLow: low, ciHigh: high, taskVersion: VERSION },
    };
  });
}

const board: Leaderboard = {
  benchmark: 'simpleqa-verified',
  url: 'https://www.kaggle.com/benchmarks/deepmind/simpleqa-verified',
  feed: FEED,
  terms: "Kaggle's documented public leaderboard download endpoint; Kaggle's terms of use apply.",
  aliases: { 'GPT-3.5 Turbo': 'gpt-3-5-turbo-nov-2023' },
  headline: 'Kaggle task version 9. The earlier results appear separately because the December 22 snapshot did not record the task version.',
  stats: { taskVersion: { name: 'Task version', unit: 'count' } },
  retainDatedRuns: true,
  async fetch() {
    return simpleqaVerifiedRows(await fetchJson(FEED));
  },
};
export default board;
