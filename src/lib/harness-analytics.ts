// Pure analytics for harness evaluations, canonical agent harnesses and same-model harness lifts.
// Keeps zero Vite or JSON imports so Node tests (scripts/lib/harnesses.test.ts) and CLI exports can import it
// directly alongside Astro pages (via src/lib/harnesses.ts).
import { boardKindOf, type BoardKind, type BoardRead } from './board-updates.ts';
import type { Benchmark, Harness, HarnessKind, Lab, Model, Resource, ScoreInfo } from './types.ts';

export type HarnessEvalScope = 'harness-bench' | 'multi-harness' | 'agent-vs-model';
export type { BoardKind } from './board-updates.ts';

/** A benchmark's reference setup describes its protocol. It adds no participant or score. */
export function checkReferenceHarness(
  b: { id: string; referenceHarness?: unknown; evidence?: unknown; harnessScope?: unknown; productScope?: unknown },
  referenceIds: ReadonlySet<string>,
): void {
  const ref = b.referenceHarness;
  if (ref === undefined) return;
  if (b.harnessScope || b.productScope === 'product-only' || DEDICATED_HARNESS_BENCHMARKS.has(b.id))
    throw new Error(b.id + ' must evaluate models to name a reference harness');
  if (!ref || typeof ref !== 'object' || Array.isArray(ref) || !('id' in ref) ||
      typeof ref.id !== 'string' || !referenceIds.has(ref.id))
    throw new Error(b.id + ' needs a registered reference harness');
  if (!('source' in ref) || typeof ref.source !== 'string' || !URL.canParse(ref.source) ||
      new URL(ref.source).protocol !== 'https:' || !Array.isArray(b.evidence) || !b.evidence.includes(ref.source))
    throw new Error(b.id + ' needs a reference harness source in its evidence');
}

/** Minimal board metadata needed by harness analytics (matches data.ts Board and leaderboards.json). */
export interface HarnessBoardMeta extends BoardRead {
  harnesses?: 'system';
  reference?: string[];
  rows?: number;
}

/** Minimal score row needed by harness analytics (works for both Score objects and raw leaderboard tuples). */
export interface HarnessScoreRow {
  benchmark: string;
  /** Tracked model id, or empty string for unlisted entries. */
  model: string;
  /** Unlisted entry label when model is empty. */
  name?: string;
  value: number;
  setting?: string | null;
  harness?: string | null;
  info?: Pick<ScoreInfo, 'models' | 'agentOrg'>;
}

export interface HarnessEvalInput {
  benchmarks: readonly Benchmark[];
  models: readonly Model[];
  labs: readonly Lab[];
  harnesses: readonly Harness[];
  resources: readonly Resource[];
  boards: Readonly<Record<string, HarnessBoardMeta>>;
  rows: readonly HarnessScoreRow[];
  areaOf: (category: string | undefined) => string;
  asOf?: string;
}

/** Benchmarks whose explicit subject is evaluating, comparing, auditing or building agent harnesses. */
export const DEDICATED_HARNESS_BENCHMARKS: ReadonlySet<string> = new Set([
  'harness-leaderboard',
  'harness-bench',
  'harness-bench-fast',
  'harnessaudit-bench',
  'harnessopt-bench',
  'evoharnessbench',
  'harnessdev',
  'doc2harness',
  'evo-bench',
  'phoneharness-bench',
  'bug-hunt-bench',
  'designarena-slides',
  'harbor-index',
  'aa-coding-agent-index-v1-0',
  'aa-coding-agent-index-v1-1',
  'aa-coding-agent-index-v1-4',
  'aa-coding-agent-index-v1-5',
  'artificial-analysis-coding-agent-index',
  'aa-coding-agent-index-v2-1',
  'openclaw-arena-cuhk',
  'hermes-bench-nous',
  'hermes-index-nous',
  'letta-leaderboard',
  'trae-agent-bench-bytedance',
  'smolagents-llm-leaderboard',
  'agent-harness-misuse-eval-google',
  'prompt-injection-coding-agent-google',
]);

export const harnessKey = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, '');

export function buildHarnessIndex(list: readonly Harness[]): Map<string, Harness> {
  const index = new Map<string, Harness>();
  for (const h of list) {
    for (const n of [h.id, h.name, ...h.aliases]) {
      const k = harnessKey(n);
      if (k && !index.has(k)) index.set(k, h);
    }
  }
  return index;
}

/** Strip a single trailing semver/calver suffix (` 2.1.306`, ` (v2.1.309)`, `@1.0.98`, `-rc.5`, `+build`) without touching qualifiers like `(routing)` or `(mock)`. */
export function stripTrailingSemver(raw: string): string {
  return raw
    .trim()
    .replace(/\s*\(v?\d+\.\d+\.\d+(?:[-+][\w.-]+)?\)$|@v?\d+\.\d+\.\d+(?:[-+][\w.-]+)?$|\s+v?\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/i, '')
    .trim();
}

/** Boards where bare "GenericAgent" refers to ServiceNow Research's AgentLab GenericAgent rather than lsdefine/GenericAgent. */
export const AGENTLAB_GENERICAGENT_BOARDS: ReadonlySet<string> = new Set(['miniwob-plus-plus', 'webarena-pro']);

export function resolveHarness<T>(
  raw: string | null | undefined,
  index: ReadonlyMap<string, T>,
  opts?: { benchmark?: string },
): T | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  const k = harnessKey(trimmed);
  // Three source spellings share a key. The AndroidWorld sheet links two different projects.
  // Never use the normalized key as a fallback when the board or exact source spelling is missing.
  if (k === 'mobileuse') {
    if (opts?.benchmark === 'androidworld' && trimmed === 'mobile-use') return index.get('minitapmobileuse');
    if ((opts?.benchmark === 'androidworld' && trimmed === 'MobileUse') ||
        (opts?.benchmark === 'android-agent-arena-100' && trimmed === 'Mobile-Use')) {
      return index.get('madeagentsmobileuse');
    }
    return undefined;
  }
  if (k === 'genericagent' && opts?.benchmark && AGENTLAB_GENERICAGENT_BOARDS.has(opts.benchmark)) {
    const agentlab = index.get('agentlabgenericagent');
    if (agentlab) return agentlab;
  }
  const exact = index.get(k);
  if (exact) return exact;
  const stripped = stripTrailingSemver(trimmed);
  if (!stripped || stripped === trimmed) return undefined;
  return harnessKey(stripped) === 'mobileuse' ? undefined : index.get(harnessKey(stripped));
}

/**
 * Normalizes a row's setting so same-model harness comparisons stay apples to apples.
 * Preserves effort levels, evaluation modes and budget caps ("high effort", "search", "timeout=1200 s"),
 * while collapsing agent-version stamps ("agent 2.0.0, API"), container delivery tags ("API", "Install")
 * and trial indices ("run1") that vary by harness rather than task regime.
 */
export function settingGroupKey(setting: string | null | undefined): string {
  const raw = setting?.trim();
  if (!raw) return '';
  let s = raw.toLowerCase().replace(/\s+/g, ' ');
  // Strip agent version prefix such as "agent 2.0.0, api" or "agent 0.11.3, api"
  s = s.replace(/^agent\s+[\w.+-]+(?:\s*,\s*|\s+)?/, '').trim();
  // Strip pure run/trial numbers ("run1", "trial 2")
  if (/^(?:run|trial)\s*\d+$/.test(s)) return '';
  // Pure harness delivery mode ("API", "Install") compares harnesses on the same task set (Terminal-Bench)
  if (s === 'api' || s === 'install') return '';
  return s;
}

const round1 = (v: number) => Math.round(v * 10) / 10;
const round2 = (v: number) => Math.round(v * 100) / 100;
const isPctUnit = (unit: string | undefined) => (unit ?? '%') === '%';

export interface SameModelHarnessLift {
  benchmark: string;
  benchmarkName: string;
  area: string;
  model: string;
  modelName: string;
  lab: string | null;
  unit: string;
  better: 'higher' | 'lower';
  /** Shared setting when rows were paired under a named regime (e.g. "max effort", "search"). */
  setting: string | null;
  /** Numeric lower score and its harness. */
  lowHarness: string;
  lowHarnessId: string | null;
  lowScore: number;
  /** Numeric higher score and its harness. */
  highHarness: string;
  highHarnessId: string | null;
  highScore: number;
  /** Worse-performing harness and score (accounting for better: 'lower'). */
  worseHarness: string;
  worseHarnessId: string | null;
  worseScore: number;
  /** Better-performing harness and score (accounting for better: 'lower'). */
  betterHarness: string;
  betterHarnessId: string | null;
  betterScore: number;
  /** Absolute score spread in percentage points (always positive). */
  spread: number;
  /** Number of distinct harnesses evaluated on this exact (benchmark, model, setting). */
  harnessCount: number;
  /** True when both extreme harnesses resolve to canonical entries in data/harnesses.json. */
  bothCanonical: boolean;
  /** True when the benchmark board sets harnesses: 'system'. */
  isSystemBoard: boolean;
}

export interface LiftOptions {
  /** Only compare canonical harnesses listed in data/harnesses.json (filters noisy one-off user submissions). */
  canonicalOnly?: boolean;
  /** Restrict to boards marked harnesses: 'system'. */
  systemBoardsOnly?: boolean;
  /** Minimum spread in percentage points (default 0.1). */
  minSpread?: number;
}

/**
 * Paired same-model, same-benchmark, same-setting harness lifts.
 * Never mixes different models, different units, multi-model blends or incompatible effort/mode settings.
 */
export function computeSameModelHarnessLifts(input: HarnessEvalInput, options: LiftOptions = {}): SameModelHarnessLift[] {
  const { canonicalOnly = false, systemBoardsOnly = false, minSpread = 0.1 } = options;
  const benchById = new Map(input.benchmarks.map((b) => [b.id, b]));
  const modelById = new Map(input.models.map((m) => [m.id, m]));
  const harnessIndex = buildHarnessIndex(input.harnesses);

  interface Cand {
    label: string;
    canonId: string | null;
    value: number;
    rawSetting: string | null;
  }

  // Group by (benchmark, model, settingGroupKey) -> harnessKey -> best Cand
  const buckets = new Map<string, { benchmark: string; model: string; settingLabel: string | null; byH: Map<string, Cand> }>();

  for (const r of input.rows) {
    if (!r.model) continue; // tracked models only
    if ((r.info?.models?.length ?? 0) > 1) continue; // never mix multi-model blends
    const rawH = r.harness?.trim();
    if (!rawH) continue;
    const b = benchById.get(r.benchmark);
    if (!b || !isPctUnit(b.unit)) continue;
    if (!Number.isFinite(r.value) || r.value < 0 || r.value > 100) continue;
    const board = input.boards[r.benchmark];
    const isSystemBoard = board?.harnesses === 'system';
    if (systemBoardsOnly && !isSystemBoard) continue;

    const canon = resolveHarness(rawH, harnessIndex, { benchmark: r.benchmark });
    if (canonicalOnly && !canon) continue;

    const hId = canon ? `canon:${canon.id}` : `raw:${harnessKey(rawH)}`;
    if (!hId || hId === 'raw:') continue;

    const sg = settingGroupKey(r.setting);
    const bk = `${r.benchmark}\0${r.model}\0${sg}`;
    let bucket = buckets.get(bk);
    if (!bucket) {
      bucket = { benchmark: r.benchmark, model: r.model, settingLabel: sg ? (r.setting?.trim() ?? sg) : null, byH: new Map() };
      buckets.set(bk, bucket);
    }

    const lower = b.better === 'lower';
    const prev = bucket.byH.get(hId);
    if (!prev || (lower ? r.value < prev.value : r.value > prev.value)) {
      bucket.byH.set(hId, {
        label: canon ? canon.name : rawH,
        canonId: canon?.id ?? null,
        value: r.value,
        rawSetting: r.setting?.trim() ?? null,
      });
    }
  }

  // Keep the widest comparable setting group per (benchmark, model)
  const bestPerPair = new Map<string, SameModelHarnessLift>();
  for (const bucket of buckets.values()) {
    if (bucket.byH.size < 2) continue;
    const b = benchById.get(bucket.benchmark)!;
    const m = modelById.get(bucket.model);
    const betterDir: 'higher' | 'lower' = b.better === 'lower' ? 'lower' : 'higher';
    const sorted = [...bucket.byH.values()].sort((a, c) => a.value - c.value || a.label.localeCompare(c.label));
    const low = sorted[0];
    const high = sorted[sorted.length - 1];
    const spread = round2(high.value - low.value);
    if (spread < minSpread) continue;

    const worse = betterDir === 'lower' ? high : low;
    const better = betterDir === 'lower' ? low : high;
    const lift: SameModelHarnessLift = {
      benchmark: b.id,
      benchmarkName: b.name,
      area: input.areaOf(b.category),
      model: bucket.model,
      modelName: m?.name ?? bucket.model,
      lab: m?.lab ?? null,
      unit: b.unit ?? '%',
      better: betterDir,
      setting: bucket.settingLabel,
      lowHarness: low.label,
      lowHarnessId: low.canonId,
      lowScore: round2(low.value),
      highHarness: high.label,
      highHarnessId: high.canonId,
      highScore: round2(high.value),
      worseHarness: worse.label,
      worseHarnessId: worse.canonId,
      worseScore: round2(worse.value),
      betterHarness: better.label,
      betterHarnessId: better.canonId,
      betterScore: round2(better.value),
      spread,
      harnessCount: bucket.byH.size,
      bothCanonical: low.canonId !== null && high.canonId !== null,
      isSystemBoard: input.boards[b.id]?.harnesses === 'system',
    };

    const pk = `${b.id}\0${bucket.model}`;
    const existing = bestPerPair.get(pk);
    if (!existing || lift.spread > existing.spread) bestPerPair.set(pk, lift);
  }

  return [...bestPerPair.values()].sort(
    (a, b) => b.spread - a.spread || a.benchmarkName.localeCompare(b.benchmarkName) || a.modelName.localeCompare(b.modelName),
  );
}

export interface HarnessEvalRecord {
  id: string;
  name: string;
  description: string;
  area: string;
  category: string;
  org: string;
  released: string;
  unit: string;
  better: 'higher' | 'lower';
  scope: HarnessEvalScope;
  boardKind: BoardKind | 'comparison';
  isSystemBoard: boolean;
  /** Distinct normalized harnesses on the board or named in its comparison. */
  distinctHarnesses: number;
  /** Canonical harnesses from data/harnesses.json on the board or named in its comparison. */
  canonicalHarnesses: { id: string; name: string; kind: HarnessKind }[];
  /** Reference harnesses declared by the board importer. */
  referenceHarnesses: string[];
  /** Total rows on this benchmark's board (tracked + unlisted). */
  entryCount: number;
  /** Distinct tracked models scored on this benchmark's board. */
  modelCount: number;
  /** Distinct tracked models evaluated across >= 2 harnesses in a comparable setting. */
  multiHarnessModelCount: number;
  /** Widest same-model spread across all harnesses (percentage points, % boards only). */
  maxSameModelSpread: number | null;
  /** Widest same-model spread across canonical harnesses (percentage points, % boards only). */
  maxCanonicalSpread: number | null;
  /** Headline same-model lift example (prefers canonical-vs-canonical pair). */
  topLift: SameModelHarnessLift | null;
}

/**
 * Classifies whether a single benchmark is a harness evaluation using the unified site rule:
 * (1) explicit harnessScope or dedicated harness-comparison benchmark,
 * (2) harnesses: 'system' board with >= 2 distinct named harnesses or named harness + standalone runs,
 * (3) any official board comparing >= 2 distinct canonical harnesses from data/harnesses.json.
 */
export function classifyBenchmarkHarnessEval(
  b: Pick<Benchmark, 'id' | 'harnessScope'>,
  board: HarnessBoardMeta | undefined,
  distinctHarnessCount: number,
  canonicalHarnessCount: number,
  hasStandaloneRow: boolean,
): HarnessEvalScope | null {
  if (b.harnessScope || DEDICATED_HARNESS_BENCHMARKS.has(b.id)) return 'harness-bench';
  if (!board) return null;
  if (board.harnesses === 'system' && distinctHarnessCount >= 2) return 'multi-harness';
  if (canonicalHarnessCount >= 2) return 'multi-harness';
  if (board.harnesses === 'system' && distinctHarnessCount === 1 && hasStandaloneRow) return 'agent-vs-model';
  return null;
}

/** Computes every harness-evaluated benchmark in the catalog with coverage and same-model spread stats. */
export function computeAllHarnessEvals(input: HarnessEvalInput): HarnessEvalRecord[] {
  const harnessIndex = buildHarnessIndex(input.harnesses);

  interface BoardAgg {
    distinctKeys: Set<string>;
    canonical: Map<string, Harness>;
    entries: number;
    models: Set<string>;
    hasStandalone: boolean;
  }
  const agg = new Map<string, BoardAgg>();
  // A published comparison can identify the participants without giving them individual scores.
  // Keep these links out of the scorecard and the same-model calculations, which consume only rows.
  const byId = new Map(input.harnesses.map((h) => [h.id, h]));
  for (const b of input.benchmarks) {
    if (b.harnessScope !== 'agent-harness' || !b.descriptiveHarnesses?.length) continue;
    const canonical = new Map<string, Harness>();
    for (const id of b.descriptiveHarnesses) {
      const h = byId.get(id);
      if (h) canonical.set(id, h);
    }
    const distinctKeys = new Set([...canonical.keys()].map((id) => `c:${id}`));
    agg.set(b.id, { distinctKeys, canonical, entries: 0, models: new Set(), hasStandalone: false });
  }
  for (const r of input.rows) {
    let a = agg.get(r.benchmark);
    if (!a) {
      a = { distinctKeys: new Set(), canonical: new Map(), entries: 0, models: new Set(), hasStandalone: false };
      agg.set(r.benchmark, a);
    }
    a.entries++;
    if (r.model) a.models.add(r.model);
    const rawH = r.harness?.trim();
    if (rawH) {
      const canon = resolveHarness(rawH, harnessIndex, { benchmark: r.benchmark });
      if (canon) {
        a.distinctKeys.add(`c:${canon.id}`);
        a.canonical.set(canon.id, canon);
      } else {
        const k = harnessKey(rawH);
        if (k) a.distinctKeys.add(`r:${k}`);
      }
    } else if (r.model) {
      a.hasStandalone = true;
    }
  }

  const allLifts = computeSameModelHarnessLifts(input, { canonicalOnly: false, minSpread: 0 });
  const canonLifts = computeSameModelHarnessLifts(input, { canonicalOnly: true, minSpread: 0 });
  const liftsByBench = new Map<string, SameModelHarnessLift[]>();
  for (const l of allLifts) {
    const xs = liftsByBench.get(l.benchmark);
    if (xs) xs.push(l);
    else liftsByBench.set(l.benchmark, [l]);
  }
  const canonLiftsByBench = new Map<string, SameModelHarnessLift[]>();
  for (const l of canonLifts) {
    const xs = canonLiftsByBench.get(l.benchmark);
    if (xs) xs.push(l);
    else canonLiftsByBench.set(l.benchmark, [l]);
  }

  const out: HarnessEvalRecord[] = [];
  for (const b of input.benchmarks) {
    const board = input.boards[b.id];
    const a = agg.get(b.id);
    const distinctHarnesses = a?.distinctKeys.size ?? 0;
    const canonicalList = a
      ? [...a.canonical.values()]
          .map((h) => ({ id: h.id, name: h.name, kind: h.kind }))
          .sort((x, y) => x.name.localeCompare(y.name))
      : [];
    const scope = classifyBenchmarkHarnessEval(b, board, distinctHarnesses, canonicalList.length, a?.hasStandalone ?? false);
    if (!scope) continue;

    const bAllLifts = liftsByBench.get(b.id) ?? [];
    const bCanonLifts = canonLiftsByBench.get(b.id) ?? [];
    const boardKind = b.descriptiveHarnesses?.length ? 'comparison' : boardKindOf(board, input.asOf, b.id);
    const topLift = bCanonLifts.find((l) => l.spread > 0) ?? bAllLifts.find((l) => l.spread > 0) ?? null;

    out.push({
      id: b.id,
      name: b.name,
      description: b.description ?? '',
      area: input.areaOf(b.category),
      category: b.category ?? 'other',
      org: b.org ?? '',
      released: b.released ?? '',
      unit: b.unit ?? '%',
      better: b.better === 'lower' ? 'lower' : 'higher',
      scope,
      boardKind,
      isSystemBoard: board?.harnesses === 'system',
      distinctHarnesses,
      canonicalHarnesses: canonicalList,
      referenceHarnesses: board?.reference ?? [],
      entryCount: a?.entries ?? 0,
      modelCount: a?.models.size ?? 0,
      multiHarnessModelCount: bAllLifts.length,
      maxSameModelSpread: bAllLifts[0]?.spread ?? null,
      maxCanonicalSpread: bCanonLifts[0]?.spread ?? null,
      topLift,
    });
  }

  return out.sort(
    (a, b) =>
      Number(b.scope === 'harness-bench') - Number(a.scope === 'harness-bench') ||
      b.distinctHarnesses - a.distinctHarnesses ||
      b.entryCount - a.entryCount ||
      a.name.localeCompare(b.name),
  );
}

export interface HarnessScorecardRow {
  id: string;
  name: string;
  maker: string;
  makerName: string;
  isLabNative: boolean;
  kind: HarnessKind;
  url?: string;
  /** Distinct benchmarks with >= 1 run in this harness. */
  benchmarksCovered: number;
  /** Distinct harnesses: 'system' benchmarks covered. */
  systemBenchmarksCovered: number;
  /** Total score rows attributed to this harness (tracked + unlisted). */
  entries: number;
  /** Distinct tracked models run in this harness. */
  trackedModels: number;
  /** Multi-harness benchmarks where this harness holds the #1 score on the board. */
  top1Count: number;
  /** Mean best rank among canonical harnesses on boards comparing >= 2 canonical harnesses. */
  meanRank: number | null;
  /** Median overall rank across all multi-harness boards (robust to large open-submission boards like GAIA). */
  medianRank: number | null;
  /** Mean normalized percentile across all multi-harness boards (100 = best, 0 = last). */
  meanPercentile: number | null;
  /** Paired comparisons against other canonical harnesses on the exact same model and benchmark. */
  pairedVsOtherCount: number;
  /** Mean direction-adjusted percentage-point lift vs. other canonical harnesses on the same model/benchmark. */
  avgLiftVsOther: number | null;
  /** Paired comparisons against canonical reference scaffolds on the exact same model and benchmark. */
  pairedVsRefCount: number;
  /** Mean direction-adjusted percentage-point lift vs. reference scaffolds on the same model/benchmark. */
  avgLiftVsRef: number | null;
  sampleBenchmarks: { id: string; name: string }[];
}

/**
 * Cross-benchmark scorecard for every canonical harness in data/harnesses.json.
 * Computes benchmark coverage, entries, #1 finishes, mean rank on multi-harness boards,
 * and direction-adjusted paired same-model lift against reference scaffolds and other harnesses.
 */
export function computeHarnessScorecard(input: HarnessEvalInput): HarnessScorecardRow[] {
  const benchById = new Map(input.benchmarks.map((b) => [b.id, b]));
  const labById = new Map(input.labs.map((l) => [l.id, l]));
  const harnessIndex = buildHarnessIndex(input.harnesses);
  const harnessById = new Map(input.harnesses.map((h) => [h.id, h]));

  interface Stats {
    benchmarks: Set<string>;
    sysBenchmarks: Set<string>;
    entries: number;
    models: Set<string>;
    top1: number;
    canonRanks: number[];
    allRanks: number[];
    percentiles: number[];
    liftVsOther: number[];
    liftVsRef: number[];
    benchCounts: Map<string, number>;
  }
  const stats = new Map<string, Stats>(
    input.harnesses.map((h) => [
      h.id,
      {
        benchmarks: new Set(),
        sysBenchmarks: new Set(),
        entries: 0,
        models: new Set(),
        top1: 0,
        canonRanks: [],
        allRanks: [],
        percentiles: [],
        liftVsOther: [],
        liftVsRef: [],
        benchCounts: new Map(),
      },
    ]),
  );

  // Per-benchmark rows grouped to compute ranks & top-1 on multi-harness boards
  interface BoardRun {
    canonId: string | null;
    harnessKey: string;
    value: number;
  }
  const boardRuns = new Map<string, BoardRun[]>();
  const boardDistinctH = new Map<string, Set<string>>();

  // Per-(benchmark, model, settingGroup) canonical harness best scores (for paired lifts)
  const pairedBuckets = new Map<string, { benchmark: string; byCanon: Map<string, number> }>();

  for (const r of input.rows) {
    const b = benchById.get(r.benchmark);
    if (!b || !Number.isFinite(r.value)) continue;
    const rawH = r.harness?.trim();
    const canon = resolveHarness(rawH, harnessIndex, { benchmark: r.benchmark });
    const hk = canon ? `c:${canon.id}` : rawH ? `r:${harnessKey(rawH)}` : '';

    if (hk) {
      let hs = boardDistinctH.get(r.benchmark);
      if (!hs) {
        hs = new Set();
        boardDistinctH.set(r.benchmark, hs);
      }
      hs.add(hk);
    }

    let br = boardRuns.get(r.benchmark);
    if (!br) {
      br = [];
      boardRuns.set(r.benchmark, br);
    }
    br.push({ canonId: canon?.id ?? null, harnessKey: hk, value: r.value });

    if (canon) {
      const st = stats.get(canon.id)!;
      st.benchmarks.add(r.benchmark);
      if (input.boards[r.benchmark]?.harnesses === 'system') st.sysBenchmarks.add(r.benchmark);
      st.entries++;
      if (r.model) st.models.add(r.model);
      st.benchCounts.set(r.benchmark, (st.benchCounts.get(r.benchmark) ?? 0) + 1);

      // Collect paired same-model % observations (exclude multi-model blends)
      if (r.model && !(r.info?.models?.length && r.info.models.length > 1) && isPctUnit(b.unit) && r.value >= 0 && r.value <= 100) {
        const sg = settingGroupKey(r.setting);
        const pk = `${r.benchmark}\0${r.model}\0${sg}`;
        let pb = pairedBuckets.get(pk);
        if (!pb) {
          pb = { benchmark: r.benchmark, byCanon: new Map() };
          pairedBuckets.set(pk, pb);
        }
        const lower = b.better === 'lower';
        const prev = pb.byCanon.get(canon.id);
        if (prev === undefined || (lower ? r.value < prev : r.value > prev)) pb.byCanon.set(canon.id, r.value);
      }
    }
  }

  // Compute rank and #1 count per canonical harness on boards with >= 2 distinct harnesses
  for (const [bid, runs] of boardRuns) {
    if ((boardDistinctH.get(bid)?.size ?? 0) < 2) continue;
    const b = benchById.get(bid)!;
    const lower = b.better === 'lower';
    // Collapse to best score per distinct harness on this board so multi-model boards rank harnesses cleanly
    const bestPerH = new Map<string, { canonId: string | null; value: number }>();
    for (const run of runs) {
      if (!run.harnessKey) continue;
      const prev = bestPerH.get(run.harnessKey);
      if (!prev || (lower ? run.value < prev.value : run.value > prev.value)) {
        bestPerH.set(run.harnessKey, { canonId: run.canonId, value: run.value });
      }
    }
    if (bestPerH.size < 2) continue;
    const ranked = [...bestPerH.values()].sort((a, c) => (lower ? a.value - c.value : c.value - a.value));
    const bestVal = ranked[0].value;
    const nAll = ranked.length;
    // Overall ranks, percentiles and #1 count across every harness on the board
    for (let i = 0; i < nAll; i++) {
      const item = ranked[i];
      if (!item.canonId) continue;
      const rank = i > 0 && ranked[i - 1].value === item.value ? ranked.findIndex((x) => x.value === item.value) + 1 : i + 1;
      const st = stats.get(item.canonId)!;
      st.allRanks.push(rank);
      st.percentiles.push((100 * (nAll - rank)) / (nAll - 1));
      if (item.value === bestVal) st.top1++;
    }
    // Canonical-only ranks on boards comparing >= 2 canonical harnesses (prevents 4,000+ open submissions from skewing mean rank)
    const canonRanked = ranked.filter((x): x is { canonId: string; value: number } => x.canonId !== null);
    if (canonRanked.length >= 2) {
      for (let i = 0; i < canonRanked.length; i++) {
        const item = canonRanked[i];
        const rank = i > 0 && canonRanked[i - 1].value === item.value ? canonRanked.findIndex((x) => x.value === item.value) + 1 : i + 1;
        stats.get(item.canonId)!.canonRanks.push(rank);
      }
    }
  }

  // Compute direction-adjusted paired same-model lifts:
  // On better === 'lower' boards, scoring lower is positive lift (sign = -1).
  for (const pb of pairedBuckets.values()) {
    if (pb.byCanon.size < 2) continue;
    const b = benchById.get(pb.benchmark)!;
    const sign = b.better === 'lower' ? -1 : 1;
    const entries = [...pb.byCanon.entries()];
    const refEntries = entries.filter(([id]) => harnessById.get(id)?.kind === 'reference');

    for (const [hid, val] of entries) {
      const st = stats.get(hid)!;
      const others = entries.filter(([oid]) => oid !== hid);
      if (others.length) {
        const otherMean = others.reduce((sum, [, v]) => sum + v, 0) / others.length;
        st.liftVsOther.push(sign * (val - otherMean));
      }
      const otherRefs = refEntries.filter(([oid]) => oid !== hid);
      if (otherRefs.length) {
        const refMean = otherRefs.reduce((sum, [, v]) => sum + v, 0) / otherRefs.length;
        st.liftVsRef.push(sign * (val - refMean));
      }
    }
  }

  const avg = (xs: number[]) => (xs.length ? round1(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
  const med = (xs: number[]) => {
    if (!xs.length) return null;
    const s = [...xs].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : round1((s[m - 1] + s[m]) / 2);
  };

  return input.harnesses
    .map((h): HarnessScorecardRow => {
      const st = stats.get(h.id)!;
      const lab = labById.get(h.maker);
      const sampleBenchmarks = [...st.benchCounts.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 4)
        .map(([bid]) => ({ id: bid, name: benchById.get(bid)?.name ?? bid }));

      return {
        id: h.id,
        name: h.name,
        maker: h.maker,
        makerName: lab?.name ?? h.maker,
        isLabNative: !!lab,
        kind: h.kind,
        ...(h.url ? { url: h.url } : {}),
        benchmarksCovered: st.benchmarks.size,
        systemBenchmarksCovered: st.sysBenchmarks.size,
        entries: st.entries,
        trackedModels: st.models.size,
        top1Count: st.top1,
        meanRank: avg(st.canonRanks),
        medianRank: med(st.allRanks),
        meanPercentile: avg(st.percentiles),
        pairedVsOtherCount: st.liftVsOther.length,
        avgLiftVsOther: avg(st.liftVsOther),
        pairedVsRefCount: st.liftVsRef.length,
        avgLiftVsRef: avg(st.liftVsRef),
        sampleBenchmarks,
      };
    })
    .sort((a, b) => b.benchmarksCovered - a.benchmarksCovered || b.entries - a.entries || a.name.localeCompare(b.name));
}

export interface HarnessTrendYear {
  year: string;
  harnessEvals: number;
  totalBenchmarks: number;
  sharePct: number;
}

export interface HarnessTrendMonth {
  month: string;
  harnessEvals: number;
  totalBenchmarks: number;
  sharePct: number;
}

export interface HarnessTrend {
  annual: HarnessTrendYear[];
  monthly: HarnessTrendMonth[];
}

/** Annual (2022–2026+) and monthly (2023-01 to latest) growth of harness-evaluated benchmarks. */
export function computeHarnessTrend(
  benchmarks: readonly Pick<Benchmark, 'id' | 'released'>[],
  harnessEvalIds: ReadonlySet<string>,
  asOf?: string,
): HarnessTrend {
  const maxMonth = asOf ? asOf.slice(0, 7) : '2026-12';
  const maxYear = Number(maxMonth.slice(0, 4));
  const yearTotals = new Map<string, { total: number; harness: number }>();
  const monthTotals = new Map<string, { total: number; harness: number }>();

  for (const b of benchmarks) {
    const rel = b.released?.trim();
    if (!rel || !/^\d{4}/.test(rel)) continue;
    const y = rel.slice(0, 4);
    const yn = Number(y);
    if (yn >= 2022 && yn <= maxYear) {
      const yt = yearTotals.get(y) ?? { total: 0, harness: 0 };
      yt.total++;
      if (harnessEvalIds.has(b.id)) yt.harness++;
      yearTotals.set(y, yt);
    }
    if (/^\d{4}-\d{2}/.test(rel)) {
      const m = rel.slice(0, 7);
      if (m >= '2023-01' && m <= maxMonth) {
        const mt = monthTotals.get(m) ?? { total: 0, harness: 0 };
        mt.total++;
        if (harnessEvalIds.has(b.id)) mt.harness++;
        monthTotals.set(m, mt);
      }
    }
  }

  const years = [...yearTotals.keys()].sort();
  const annual: HarnessTrendYear[] = years.map((year) => {
    const { total, harness } = yearTotals.get(year)!;
    return {
      year,
      harnessEvals: harness,
      totalBenchmarks: total,
      sharePct: total ? round2((100 * harness) / total) : 0,
    };
  });

  const months = [...monthTotals.keys()].sort();
  const monthly: HarnessTrendMonth[] = months.map((month) => {
    const { total, harness } = monthTotals.get(month)!;
    return {
      month,
      harnessEvals: harness,
      totalBenchmarks: total,
      sharePct: total ? round2((100 * harness) / total) : 0,
    };
  });

  return { annual, monthly };
}

export interface EvalFrameworkOrMetaBoard {
  id: string;
  name: string;
  org: string;
  kind: 'eval-framework' | 'meta-leaderboard' | 'env-hub' | 'harness-benchmark';
  released: string;
  description: string;
  /** Internal link when cataloged in data/benchmarks.json. */
  catalogHref?: string;
  repoUrl?: string;
  boardUrl?: string;
  paperUrl?: string;
  source: 'resource' | 'catalog';
}

const RESOURCE_KIND_MAP: Record<string, EvalFrameworkOrMetaBoard['kind']> = {
  harness: 'eval-framework',
  leaderboard: 'meta-leaderboard',
  'rl-env-hub': 'env-hub',
};

/** Unified list of eval harnesses, frameworks, environment hubs and harness meta-leaderboards. */
export function computeEvalFrameworksAndMetaBoards(
  resources: readonly Resource[],
  benchmarks: readonly Benchmark[],
): EvalFrameworkOrMetaBoard[] {
  const benchByKey = new Map(benchmarks.map((b) => [harnessKey(b.name), b]));
  const benchById = new Map(benchmarks.map((b) => [b.id, b]));
  const out: EvalFrameworkOrMetaBoard[] = [];
  const seenKeys = new Set<string>();

  for (const r of resources) {
    const mapped = RESOURCE_KIND_MAP[r.kind];
    if (!mapped) continue;
    const matchBench = benchById.get(r.id) ?? benchByKey.get(harnessKey(r.name));
    seenKeys.add(harnessKey(r.name));
    if (matchBench) seenKeys.add(harnessKey(matchBench.name));
    out.push({
      id: r.id,
      name: r.name,
      org: r.org ?? '',
      kind: mapped,
      released: r.released ?? '',
      description: r.description ?? '',
      ...(matchBench ? { catalogHref: `/benchmarks/${matchBench.id}/` } : {}),
      ...(r.links?.repo ? { repoUrl: r.links.repo } : {}),
      ...(r.links?.leaderboard ? { boardUrl: r.links.leaderboard } : {}),
      ...(r.links?.paper ? { paperUrl: r.links.paper } : {}),
      source: 'resource',
    });
  }

  for (const b of benchmarks) {
    if (!b.harnessScope && !DEDICATED_HARNESS_BENCHMARKS.has(b.id)) continue;
    const k = harnessKey(b.name);
    if (seenKeys.has(k)) continue;
    seenKeys.add(k);
    out.push({
      id: b.id,
      name: b.name,
      org: b.org ?? '',
      kind: b.harnessScope === 'meta-leaderboard' ? 'meta-leaderboard' : 'harness-benchmark',
      released: b.released ?? '',
      description: b.description ?? '',
      catalogHref: `/benchmarks/${b.id}/`,
      ...(b.links?.repo ? { repoUrl: b.links.repo } : {}),
      ...(b.links?.leaderboard ? { boardUrl: b.links.leaderboard } : {}),
      ...(b.links?.paper ? { paperUrl: b.links.paper } : {}),
      source: 'catalog',
    });
  }

  const order: Record<EvalFrameworkOrMetaBoard['kind'], number> = {
    'harness-benchmark': 0,
    'eval-framework': 1,
    'meta-leaderboard': 2,
    'env-hub': 3,
  };
  return out.sort((a, b) => order[a.kind] - order[b.kind] || a.name.localeCompare(b.name));
}
