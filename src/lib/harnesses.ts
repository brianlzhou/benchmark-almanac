// Harness evaluations, canonical agent harnesses, same-model harness lifts and eval frameworks.
// Computes live from data/ via the pure helpers in src/lib/harness-analytics.ts and caches results per build.
import {
  AS_OF,
  LEADERBOARDS,
  LEADERBOARDS_RETRIEVED,
  benchmarks,
  harnesses,
  labs,
  leaderboardScores,
  models,
  resources,
  systemScores,
  unlistedScores,
} from './data.ts';
import { areaOf } from './taxonomy.ts';
import {
  buildHarnessIndex,
  computeAllHarnessEvals,
  computeEvalFrameworksAndMetaBoards,
  computeHarnessScorecard,
  computeHarnessTrend,
  computeSameModelHarnessLifts,
  type EvalFrameworkOrMetaBoard,
  type HarnessEvalInput,
  type HarnessEvalRecord,
  type HarnessScorecardRow,
  type HarnessTrend,
  type LiftOptions,
  type SameModelHarnessLift,
} from './harness-analytics.ts';

export type {
  EvalFrameworkOrMetaBoard,
  HarnessEvalRecord,
  HarnessScorecardRow,
  HarnessTrend,
  LiftOptions,
  SameModelHarnessLift,
};
export { DEDICATED_HARNESS_BENCHMARKS, harnessKey, resolveHarness, settingGroupKey } from './harness-analytics.ts';

let cachedInput: HarnessEvalInput | undefined;
function getInput(): HarnessEvalInput {
  if (!cachedInput) {
    cachedInput = {
      benchmarks,
      models,
      labs,
      harnesses,
      resources,
      boards: LEADERBOARDS,
      rows: [...leaderboardScores, ...systemScores, ...unlistedScores],
      areaOf,
      asOf: LEADERBOARDS_RETRIEVED ?? undefined,
    };
  }
  return cachedInput;
}

let cachedEvals: HarnessEvalRecord[] | undefined;
let cachedEvalById: Map<string, HarnessEvalRecord> | undefined;

/** Every benchmark in the catalog that evaluates or compares agent harnesses. */
export function allHarnessEvals(): HarnessEvalRecord[] {
  if (!cachedEvals) {
    cachedEvals = computeAllHarnessEvals(getInput());
    cachedEvalById = new Map(cachedEvals.map((e) => [e.id, e]));
  }
  return cachedEvals;
}

/** Harness evaluation summary for a single benchmark id, or undefined if it is not a harness eval. */
export function harnessEvalById(id: string): HarnessEvalRecord | undefined {
  if (!cachedEvalById) allHarnessEvals();
  return cachedEvalById!.get(id);
}

let cachedScorecard: HarnessScorecardRow[] | undefined;

/** Cross-benchmark summary for every canonical harness in data/harnesses.json. */
export function harnessScorecard(): HarnessScorecardRow[] {
  if (!cachedScorecard) cachedScorecard = computeHarnessScorecard(getInput());
  return cachedScorecard;
}

let cachedAllLifts: SameModelHarnessLift[] | undefined;
let cachedCanonLifts: SameModelHarnessLift[] | undefined;

/**
 * Paired same-model, same-benchmark, same-setting harness lifts.
 * Defaults to all tracked-model % pairs; pass `{ canonicalOnly: true }` to restrict to canonical harnesses.
 */
export function sameModelHarnessLifts(options?: LiftOptions): SameModelHarnessLift[] {
  if (!options || (!options.canonicalOnly && !options.systemBoardsOnly && options.minSpread === undefined)) {
    if (!cachedAllLifts) cachedAllLifts = computeSameModelHarnessLifts(getInput());
    return cachedAllLifts;
  }
  if (options.canonicalOnly && !options.systemBoardsOnly && options.minSpread === undefined) {
    if (!cachedCanonLifts) cachedCanonLifts = computeSameModelHarnessLifts(getInput(), { canonicalOnly: true });
    return cachedCanonLifts;
  }
  return computeSameModelHarnessLifts(getInput(), options);
}

/** Same-model harness lifts for one benchmark id (canonical pairs first, then wider spreads). */
export function liftsForBenchmark(id: string, canonicalOnly = false): SameModelHarnessLift[] {
  return sameModelHarnessLifts({ canonicalOnly }).filter((l) => l.benchmark === id);
}

let cachedTrend: HarnessTrend | undefined;

/** Annual (2022–2026) and monthly (2023-01 onward) growth of harness-evaluated benchmarks. */
export function harnessTrendByYear(): HarnessTrend {
  if (!cachedTrend) {
    const ids = new Set(allHarnessEvals().map((e) => e.id));
    cachedTrend = computeHarnessTrend(benchmarks, ids, AS_OF);
  }
  return cachedTrend;
}

let cachedFrameworks: EvalFrameworkOrMetaBoard[] | undefined;

/** Unified view of eval frameworks, environment hubs, harness benchmarks and meta-leaderboards. */
export function evalFrameworksAndMetaBoards(): EvalFrameworkOrMetaBoard[] {
  if (!cachedFrameworks) cachedFrameworks = computeEvalFrameworksAndMetaBoards(resources, benchmarks);
  return cachedFrameworks;
}

export const canonicalHarnessIndex = () => buildHarnessIndex(harnesses);
