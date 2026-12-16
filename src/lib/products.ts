// Hosted AI product evaluations, product scorecards and product-vs-raw-API lifts.
// Computes live from data/ via the pure helpers in src/lib/product-analytics.ts and caches results per build.
import {
  LEADERBOARDS,
  LEADERBOARDS_RETRIEVED,
  benchmarks,
  labs,
  leaderboardScores,
  models,
  products,
  systemScores,
  unlistedScores,
} from './data.ts';
import { areaOf } from './taxonomy.ts';
import {
  buildProductIndex,
  computeAllProductEvals,
  computeProductScorecard,
  computeProductTrend,
  computeProductVsApiLifts,
  type ProductEvalInput,
  type ProductEvalRecord,
  type ProductEvalScopeSource,
  type ProductScorecardRow,
  type ProductTrend,
  type ProductVsApiLift,
} from './product-analytics.ts';

export type { ProductEvalRecord, ProductEvalScopeSource, ProductScorecardRow, ProductTrend, ProductVsApiLift };
export { buildProductIndex, productForRow, productKey, resolveProduct } from './product-analytics.ts';

let cachedInput: ProductEvalInput | undefined;
function getInput(): ProductEvalInput {
  if (!cachedInput) {
    cachedInput = {
      benchmarks,
      models,
      labs,
      products,
      boards: LEADERBOARDS,
      rows: [...leaderboardScores, ...systemScores, ...unlistedScores],
      areaOf,
      asOf: LEADERBOARDS_RETRIEVED ?? undefined,
    };
  }
  return cachedInput;
}

let cachedEvals: ProductEvalRecord[] | undefined;
let cachedEvalById: Map<string, ProductEvalRecord> | undefined;

/** Every benchmark in the catalog that scores hosted AI products. */
export function allProductEvals(): ProductEvalRecord[] {
  if (!cachedEvals) {
    cachedEvals = computeAllProductEvals(getInput());
    cachedEvalById = new Map(cachedEvals.map((e) => [e.id, e]));
  }
  return cachedEvals;
}

/** Product evaluation summary for one benchmark id, or undefined if it does not score hosted products. */
export function productEvalById(id: string): ProductEvalRecord | undefined {
  if (!cachedEvalById) allProductEvals();
  return cachedEvalById!.get(id);
}

let cachedScorecard: ProductScorecardRow[] | undefined;

/** Cross-benchmark summary for every canonical product in data/products.json. */
export function productScorecard(): ProductScorecardRow[] {
  if (!cachedScorecard) cachedScorecard = computeProductScorecard(getInput());
  return cachedScorecard;
}

let cachedLifts: ProductVsApiLift[] | undefined;

/** Paired same-model, same-benchmark lifts of hosted products over raw API / standalone runs. */
export function productVsApiLifts(): ProductVsApiLift[] {
  if (!cachedLifts) cachedLifts = computeProductVsApiLifts(getInput());
  return cachedLifts;
}

/** Product-vs-API lifts for a single benchmark id. */
export function productLiftsForBenchmark(id: string): ProductVsApiLift[] {
  return productVsApiLifts().filter((l) => l.benchmark === id);
}

let cachedTrend: ProductTrend | undefined;

/** Annual growth of benchmarks scoring hosted AI products. */
export function productTrendByYear(): ProductTrend {
  if (!cachedTrend) cachedTrend = computeProductTrend(benchmarks, allProductEvals());
  return cachedTrend;
}

export const canonicalProductIndex = () => buildProductIndex(products);
