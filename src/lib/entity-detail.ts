// Cached per-entity detail views for individual /products/[id]/ and /harnesses/[id]/ pages.
// Scans all score rows once per build so generating every product and harness page stays fast.
import {
  LEADERBOARDS,
  benchById,
  harnesses,
  labPages,
  leaderboardScores,
  modelById,
  products,
  systemScores,
  unlistedScores,
} from './data.ts';
import { areaOf } from './taxonomy.ts';
import {
  buildProductIndex,
  observedProductDate,
  productForRow,
  productKey,
  type ProductScorecardRow,
  type ProductVsApiLift,
} from './product-analytics.ts';
import { productEvalById, productScorecard, productVsApiLifts } from './products.ts';
import {
  buildHarnessIndex,
  resolveHarness,
  settingGroupKey,
  type BoardKind,
  type HarnessScorecardRow,
} from './harness-analytics.ts';
import { harnessScorecard } from './harnesses.ts';
import type { Harness, Product, Score } from './types.ts';

export const PRODUCT_KIND_LABEL: Record<string, string> = {
  assistant: 'Assistant',
  'personal-agent': 'Personal agent',
  'deep-research': 'Deep research',
  'coding-ide': 'Coding / builder',
  'general-agent': 'General agent',
  search: 'Search',
};

export const PRODUCT_KIND_PLURAL: Record<string, string> = {
  assistant: 'assistants',
  'personal-agent': 'personal agents',
  'deep-research': 'deep research products',
  'coding-ide': 'coding and builder products',
  'general-agent': 'general agents',
  search: 'search products',
};

export const PRODUCT_BACKING_LABEL: Record<string, string> = {
  routed: 'Routed',
  selectable: 'Selectable',
  'fixed-lab': 'Fixed lab',
  opaque: 'Opaque',
};

export const PRODUCT_TOOL_LABEL: Record<string, string> = {
  'web-search': 'Web search',
  'code-exec': 'Code execution',
  browser: 'Browser',
  files: 'Files',
  memory: 'Memory',
  connectors: 'Connectors',
  ide: 'IDE',
};

export const HARNESS_KIND_LABEL: Record<string, string> = {
  agent: 'Agent harness',
  reference: 'Reference scaffold',
  'eval-framework': 'Eval framework',
};

export const HARNESS_KIND_PLURAL: Record<string, string> = {
  agent: 'agent harnesses',
  reference: 'reference scaffolds',
  'eval-framework': 'eval frameworks',
};

export interface ProductBenchmarkRow {
  benchmarkId: string;
  benchmarkName: string;
  area: string;
  scope: 'product-only' | 'mixed';
  scopeSource: 'explicit' | 'inferred';
  unit: string;
  better: 'higher' | 'lower';
  score: number;
  modelId: string | null;
  setting: string | null;
  runCount: number;
  rank: number | null;
  of: number;
  runDate: string | null;
  runDateApprox: boolean;
}

export interface ProductDetail {
  product: Product;
  scorecard: ProductScorecardRow;
  makerHasLabPage: boolean;
  linkedHarness: Harness | null;
  lifts: ProductVsApiLift[];
  benchmarks: ProductBenchmarkRow[];
  peers: ProductScorecardRow[];
}

export interface HarnessLiftRow {
  benchmark: string;
  benchmarkName: string;
  area: string;
  model: string;
  modelName: string;
  setting: string | null;
  unit: string;
  better: 'higher' | 'lower';
  thisScore: number;
  rivalId: string;
  rivalName: string;
  rivalScore: number;
  /** Direction-adjusted percentage-point lift: positive means this harness beat the rival on the same model. */
  lift: number;
}

export interface HarnessBenchmarkRow {
  benchmarkId: string;
  benchmarkName: string;
  area: string;
  unit: string;
  better: 'higher' | 'lower';
  bestScore: number;
  bestModelId: string | null;
  bestEntryName: string | null;
  bestSetting: string | null;
  distinctModels: number;
  entryCount: number;
  canonRank: number | null;
  canonOf: number;
  boardKind: BoardKind;
}

export interface HarnessDetail {
  harness: Harness;
  scorecard: HarnessScorecardRow;
  makerHasLabPage: boolean;
  linkedProducts: Product[];
  lifts: HarnessLiftRow[];
  benchmarks: HarnessBenchmarkRow[];
  peers: HarnessScorecardRow[];
}

const isBetter = (a: number, b: number, better: 'higher' | 'lower') => (better === 'lower' ? a < b : a > b);
const round2 = (v: number) => Math.round(v * 100) / 100;

let cachedProductDetails: Map<string, ProductDetail> | undefined;
let cachedHarnessDetails: Map<string, HarnessDetail> | undefined;

function buildAllProductDetails(): Map<string, ProductDetail> {
  const index = buildProductIndex(products);
  const scorecardList = productScorecard();
  const scorecardById = new Map(scorecardList.map((row) => [row.id, row]));
  const harnessById = new Map(harnesses.map((h) => [h.id, h]));
  const allLifts = productVsApiLifts();
  const liftsByProduct = new Map<string, ProductVsApiLift[]>();
  for (const l of allLifts) {
    const xs = liftsByProduct.get(l.productId);
    if (xs) xs.push(l);
    else liftsByProduct.set(l.productId, [l]);
  }

  interface ProdBenchAcc {
    best: Score;
    runCount: number;
    bestExplicitDate: string | null;
    bestApproxDate: string | null;
  }
  const byBenchProd = new Map<string, Map<string, ProdBenchAcc>>();

  for (const r of [...leaderboardScores, ...systemScores, ...unlistedScores]) {
    if (!Number.isFinite(r.value)) continue;
    const b = benchById.get(r.benchmark);
    if (!b) continue;
    const board = LEADERBOARDS[r.benchmark];
    const prod = productForRow(index, r, board);
    if (!prod) continue;
    const better: 'higher' | 'lower' = b.better === 'lower' ? 'lower' : 'higher';
    const obs = observedProductDate(r, board);

    let perProd = byBenchProd.get(b.id);
    if (!perProd) {
      perProd = new Map();
      byBenchProd.set(b.id, perProd);
    }
    const prev = perProd.get(prod.id);
    if (!prev) {
      perProd.set(prod.id, {
        best: r,
        runCount: 1,
        bestExplicitDate: !obs.approx ? obs.date : null,
        bestApproxDate: obs.approx ? obs.date : null,
      });
    } else {
      prev.runCount++;
      if (isBetter(r.value, prev.best.value, better)) prev.best = r;
      if (obs.date) {
        if (!obs.approx) {
          if (!prev.bestExplicitDate || obs.date > prev.bestExplicitDate) prev.bestExplicitDate = obs.date;
        } else if (!prev.bestApproxDate || obs.date > prev.bestApproxDate) {
          prev.bestApproxDate = obs.date;
        }
      }
    }
  }

  // Rank canonical products on every benchmark where they appear
  const rowsByProduct = new Map<string, ProductBenchmarkRow[]>();
  for (const [bid, perProd] of byBenchProd) {
    const b = benchById.get(bid)!;
    const better: 'higher' | 'lower' = b.better === 'lower' ? 'lower' : 'higher';
    const board = LEADERBOARDS[bid];
    const sorted = [...perProd.entries()].sort((x, y) =>
      better === 'lower' ? x[1].best.value - y[1].best.value : y[1].best.value - x[1].best.value,
    );
    const of = sorted.length;
    const pe = productEvalById(bid);
    const scope = pe?.scope ?? b.productScope ?? 'mixed';
    const scopeSource: 'explicit' | 'inferred' = pe?.scopeSource ?? (b.productScope ? 'explicit' : 'inferred');
    const area = areaOf(b.category);
    const unit = b.unit ?? '%';

    let rank = 1;
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i][1].best.value !== sorted[i - 1][1].best.value) rank = i + 1;
      const [pid, acc] = sorted[i];
      const prod = index.byId.get(pid)!;
      const best = acc.best;
      const bestObs = observedProductDate(best, board);
      const explicitDate = !bestObs.approx && bestObs.date ? bestObs.date : acc.bestExplicitDate;
      const approxDate = bestObs.approx && bestObs.date ? bestObs.date : acc.bestApproxDate;
      const runDate = explicitDate ?? approxDate ?? null;
      const runDateApprox = !explicitDate && !!approxDate;

      const modelId = best.model && modelById.has(best.model) ? best.model : null;
      let setting: string | null = best.setting && best.setting !== 'unknown' ? best.setting.trim() : null;
      if (!setting && !modelId && best.name) {
        const nm = best.name.trim();
        const ownKeys = new Set(
          [prod.id, prod.name, ...prod.aliases, ...(prod.harnessAliases ?? [])].map(productKey),
        );
        if (nm && !ownKeys.has(productKey(nm))) setting = nm;
      }

      const row: ProductBenchmarkRow = {
        benchmarkId: bid,
        benchmarkName: b.name,
        area,
        scope,
        scopeSource,
        unit,
        better,
        score: best.value,
        modelId,
        setting,
        runCount: acc.runCount,
        rank: of >= 2 ? rank : null,
        of,
        runDate,
        runDateApprox,
      };
      const xs = rowsByProduct.get(pid);
      if (xs) xs.push(row);
      else rowsByProduct.set(pid, [row]);
    }
  }

  const out = new Map<string, ProductDetail>();
  for (const p of products) {
    const sc = scorecardById.get(p.id)!;
    const bRows = (rowsByProduct.get(p.id) ?? []).sort(
      (a, b) =>
        (a.rank !== null ? 0 : 1) - (b.rank !== null ? 0 : 1) ||
        (a.rank ?? 999) - (b.rank ?? 999) ||
        b.of - a.of ||
        (a.scope === 'product-only' ? 0 : 1) - (b.scope === 'product-only' ? 0 : 1) ||
        a.benchmarkName.localeCompare(b.benchmarkName),
    );
    const activePeers = scorecardList.filter((other) => other.kind === p.kind && other.id !== p.id && other.benchmarksCovered > 0);
    const peers = activePeers.length
      ? activePeers
      : scorecardList.filter((other) => other.kind === p.kind && other.id !== p.id);

    out.set(p.id, {
      product: p,
      scorecard: sc,
      makerHasLabPage: labPages.has(p.maker),
      linkedHarness: p.harnessId ? (harnessById.get(p.harnessId) ?? null) : null,
      lifts: liftsByProduct.get(p.id) ?? [],
      benchmarks: bRows,
      peers,
    });
  }
  return out;
}

function buildAllHarnessDetails(): Map<string, HarnessDetail> {
  const harnessIndex = buildHarnessIndex(harnesses);
  const harnessById = new Map(harnesses.map((h) => [h.id, h]));
  const scorecardList = harnessScorecard();
  const scorecardById = new Map(scorecardList.map((row) => [row.id, row]));

  const productsByHarness = new Map<string, Product[]>();
  for (const p of products) {
    if (!p.harnessId) continue;
    const xs = productsByHarness.get(p.harnessId);
    if (xs) xs.push(p);
    else productsByHarness.set(p.harnessId, [p]);
  }

  interface HarnessBenchAcc {
    best: Score;
    models: Set<string>;
    entryCount: number;
  }
  const byBenchHarness = new Map<string, Map<string, HarnessBenchAcc>>();
  const pairedBuckets = new Map<
    string,
    { benchmark: string; model: string; settingLabel: string | null; byCanon: Map<string, number> }
  >();

  for (const r of [...leaderboardScores, ...systemScores, ...unlistedScores]) {
    if (!Number.isFinite(r.value)) continue;
    const b = benchById.get(r.benchmark);
    if (!b) continue;
    const canon = resolveHarness(r.harness, harnessIndex, { benchmark: b.id });
    if (!canon) continue;
    const better: 'higher' | 'lower' = b.better === 'lower' ? 'lower' : 'higher';

    let perH = byBenchHarness.get(b.id);
    if (!perH) {
      perH = new Map();
      byBenchHarness.set(b.id, perH);
    }
    let acc = perH.get(canon.id);
    if (!acc) {
      acc = { best: r, models: new Set(), entryCount: 0 };
      perH.set(canon.id, acc);
    }
    acc.entryCount++;
    if (r.model) acc.models.add(r.model);
    if (isBetter(r.value, acc.best.value, better)) acc.best = r;

    // Collect paired same-model % runs across canonical harnesses (matching harness-analytics.ts rules)
    if (
      r.model &&
      !(r.info?.models && r.info.models.length > 1) &&
      (b.unit ?? '%') === '%' &&
      r.value >= 0 &&
      r.value <= 100
    ) {
      const sg = settingGroupKey(r.setting);
      const pk = `${r.benchmark}\0${r.model}\0${sg}`;
      let pb = pairedBuckets.get(pk);
      if (!pb) {
        pb = {
          benchmark: r.benchmark,
          model: r.model,
          settingLabel: sg ? (r.setting?.trim() ?? sg) : null,
          byCanon: new Map(),
        };
        pairedBuckets.set(pk, pb);
      }
      const prev = pb.byCanon.get(canon.id);
      if (prev === undefined || isBetter(r.value, prev, better)) pb.byCanon.set(canon.id, r.value);
    }
  }

  // Build per-harness benchmark rows with canonical ranks
  const rowsByHarness = new Map<string, HarnessBenchmarkRow[]>();
  for (const [bid, perH] of byBenchHarness) {
    const b = benchById.get(bid)!;
    const better: 'higher' | 'lower' = b.better === 'lower' ? 'lower' : 'higher';
    const board = LEADERBOARDS[bid];
    const boardKind: BoardKind = !board ? 'none' : board.static === 'paper' ? 'paper' : 'live';
    const area = areaOf(b.category);
    const unit = b.unit ?? '%';

    const sorted = [...perH.entries()].sort((x, y) =>
      better === 'lower' ? x[1].best.value - y[1].best.value : y[1].best.value - x[1].best.value,
    );
    const canonOf = sorted.length;
    let rank = 1;
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i][1].best.value !== sorted[i - 1][1].best.value) rank = i + 1;
      const [hid, acc] = sorted[i];
      const best = acc.best;
      const bestModelId = best.model && modelById.has(best.model) ? best.model : null;
      const bestEntryName = !bestModelId ? (best.name?.trim() || best.system?.trim() || null) : null;
      const bestSetting = best.setting && best.setting !== 'unknown' ? best.setting.trim() : null;

      const row: HarnessBenchmarkRow = {
        benchmarkId: bid,
        benchmarkName: b.name,
        area,
        unit,
        better,
        bestScore: best.value,
        bestModelId,
        bestEntryName,
        bestSetting,
        distinctModels: acc.models.size,
        entryCount: acc.entryCount,
        canonRank: canonOf >= 2 ? rank : null,
        canonOf,
        boardKind,
      };
      const xs = rowsByHarness.get(hid);
      if (xs) xs.push(row);
      else rowsByHarness.set(hid, [row]);
    }
  }

  // Build direct paired same-model comparisons for each canonical harness against every rival canonical harness
  // Keep widest |lift| per (harness, benchmark, model, rival) so multi-setting duplicates stay tidy
  const liftsByHarnessPair = new Map<string, Map<string, HarnessLiftRow>>();
  for (const pb of pairedBuckets.values()) {
    if (pb.byCanon.size < 2) continue;
    const b = benchById.get(pb.benchmark)!;
    const m = modelById.get(pb.model);
    const better: 'higher' | 'lower' = b.better === 'lower' ? 'lower' : 'higher';
    const sign = better === 'lower' ? -1 : 1;
    const area = areaOf(b.category);
    const entries = [...pb.byCanon.entries()];

    for (const [hid, thisScore] of entries) {
      let map = liftsByHarnessPair.get(hid);
      if (!map) {
        map = new Map();
        liftsByHarnessPair.set(hid, map);
      }
      for (const [rivalId, rivalScore] of entries) {
        if (rivalId === hid) continue;
        const lift = round2(sign * (thisScore - rivalScore));
        if (Math.abs(lift) < 0.1) continue;
        const pairKey = `${pb.benchmark}\0${pb.model}\0${rivalId}`;
        const prev = map.get(pairKey);
        if (!prev || Math.abs(lift) > Math.abs(prev.lift)) {
          map.set(pairKey, {
            benchmark: pb.benchmark,
            benchmarkName: b.name,
            area,
            model: pb.model,
            modelName: m?.name ?? pb.model,
            setting: pb.settingLabel,
            unit: b.unit ?? '%',
            better,
            thisScore: round2(thisScore),
            rivalId,
            rivalName: harnessById.get(rivalId)?.name ?? rivalId,
            rivalScore: round2(rivalScore),
            lift,
          });
        }
      }
    }
  }

  const out = new Map<string, HarnessDetail>();
  for (const h of harnesses) {
    const sc = scorecardById.get(h.id)!;
    const bRows = (rowsByHarness.get(h.id) ?? []).sort(
      (a, b) =>
        (a.canonRank !== null ? 0 : 1) - (b.canonRank !== null ? 0 : 1) ||
        (a.canonRank ?? 999) - (b.canonRank ?? 999) ||
        b.distinctModels - a.distinctModels ||
        b.entryCount - a.entryCount ||
        a.benchmarkName.localeCompare(b.benchmarkName),
    );
    const lifts = [...(liftsByHarnessPair.get(h.id)?.values() ?? [])].sort(
      (a, b) =>
        Math.abs(b.lift) - Math.abs(a.lift) ||
        a.benchmarkName.localeCompare(b.benchmarkName) ||
        a.modelName.localeCompare(b.modelName),
    );
    const activePeers = scorecardList.filter((other) => other.kind === h.kind && other.id !== h.id && other.benchmarksCovered > 0);
    const peers = activePeers.length
      ? activePeers
      : scorecardList.filter((other) => other.kind === h.kind && other.id !== h.id);

    out.set(h.id, {
      harness: h,
      scorecard: sc,
      makerHasLabPage: labPages.has(h.maker),
      linkedProducts: productsByHarness.get(h.id) ?? [],
      lifts,
      benchmarks: bRows,
      peers,
    });
  }
  return out;
}

export function productDetail(id: string): ProductDetail | undefined {
  if (!cachedProductDetails) cachedProductDetails = buildAllProductDetails();
  return cachedProductDetails.get(id);
}

export function harnessDetail(id: string): HarnessDetail | undefined {
  if (!cachedHarnessDetails) cachedHarnessDetails = buildAllHarnessDetails();
  return cachedHarnessDetails.get(id);
}
