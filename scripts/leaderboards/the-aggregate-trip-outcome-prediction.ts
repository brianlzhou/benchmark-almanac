// The Aggregate scores five predictions about a trip. Its benchmark module lists the overall score for every model and reasoning setting.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { aggregateRows } from './the-aggregate-exotic-fact-recall.ts';

const feed = "https://theaggregate.ai/our-benchmarks/trip-outcomes";

// The publisher now reuses the same internal ID for a different, sixteen-question protocol.
export function fiveQuestionRows(rows: LeaderboardRow[]) {
  const seen = new Set<string>();
  return rows.map(({ metrics, ...row }) => {
    const key = JSON.stringify([row.model, row.setting]);
    if (row.date !== '2026-11-17' || metrics?.items !== 5 ||
        !/^(?:prime, )?(?:medium|high|xhigh|max) reasoning, 5 questions$/.test(row.setting ?? '') ||
        !Number.isFinite(row.score) || row.score < 0 || row.score > 100 || seen.has(key)) throw new Error('Review the five-question Trip edition');
    seen.add(key);
    return row;
  });
}

const board: Leaderboard = {
  benchmark: "the-aggregate-trip-outcome-prediction",
  url: "https://theaggregate.ai/benchmark?slug=the-aggregate-trip-outcome-prediction-5-questions",
  feed,
  terms: "Credit The Aggregate when quoting or charting scores. Bulk republication requires written permission. https://theaggregate.ai/terms The feed host publishes robots.txt at https://theaggregate.ai/robots.txt.",
  async fetch() {
    return fiveQuestionRows(await aggregateRows(feed, 'trip-outcomes', 36));
  },
};
export default board;
