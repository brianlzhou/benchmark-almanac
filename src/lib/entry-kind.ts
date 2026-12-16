// Shared, pure score-entry and benchmark-subject classifier used by both the Astro site (src/lib/data.ts,
// src/lib/eval-kind.ts) and the SQLite export (scripts/build-db.ts). Imports no JSON or Vite modules so plain
// Node scripts and unit tests execute the exact same rules as the site build.
import { DEDICATED_HARNESS_BENCHMARKS, buildHarnessIndex, harnessKey, resolveHarness, stripTrailingSemver } from './harness-analytics.ts';
import { PRODUCT_MODEL_IDS, resolveProduct, type BoardPolicy, type ProductIndex } from './product-analytics.ts';
import type { Benchmark, CardResult, Harness, Lab, Model, Product, ScoreInfo } from './types.ts';

export { buildHarnessIndex, harnessKey as hkey, resolveHarness, stripTrailingSemver };

/**
 * Whether a lab's own agent, run on the lab's own model (Claude Code with a Claude model), counts as the model's
 * score. When false, it shows as its own entry, like an agent made by someone else.
 */
export const LAB_AGENT_IS_MODEL = true;

/**
 * What a tracked-model score entry is, by benchmark subject, product identity and harness. A board decides what
 * its harness names mean (scripts/leaderboards/types.ts): only a board marked `harnesses: 'system'` has agent
 * entries, while `product-only` benchmarks, hosted-product model IDs and isolated hosted-app harnesses classify
 * as `product` on every source and board.
 * - `model`: the model on its own, in the board's reference harness, a neutral one, or none named.
 * - `lab`: the model in its own maker's agent (Claude Code with a Claude model).
 * - `agent`: a result across harnesses, or an agent someone else built around the model ("Arca" for Arca + GPT-6 Astra).
 * - `product`: a hosted consumer or enterprise AI product (ChatGPT, Claude.ai, Gemini App, Harvey), or any row on a product-only benchmark, never folded into raw model ranks.
 * - `blend`: an entry that uses several models.
 */
export type EntryKind = 'model' | 'lab' | 'agent' | 'product' | 'blend';

/** Canonical values stored in SQLite `scores.entry_kind`. */
export type ScoreEntryKind = EntryKind | 'unlisted';

/** What a benchmark primarily evaluates: hosted AI products, agent harnesses, or foundation models. */
export type EvalSubject = 'model' | 'product' | 'harness';

/** Hosted apps in these categories stay isolated from raw-model ranks even if they also have a harnessId. */
export const HOSTED_APP_KINDS: ReadonlySet<Product['kind']> = new Set(['assistant', 'personal-agent', 'deep-research', 'search', 'audio', 'avatar']);

/** Build a normalized lookup map from lab id, name or alias to canonical lab id. */
export function buildLabIndex(labs: readonly Pick<Lab, 'id' | 'name' | 'aliases'>[]): Map<string, string> {
  const index = new Map<string, string>();
  for (const l of labs) {
    for (const n of [l.id, l.name, ...(l.aliases ?? [])]) {
      const k = harnessKey(n);
      if (k && !index.has(k)) index.set(k, l.id);
    }
  }
  return index;
}

/** A benchmark dedicated to evaluating hosted AI products only (never raw-model rankings or reigns). */
export function isProductOnlyBenchmark(b?: Pick<Benchmark, 'productScope'>): boolean {
  return b?.productScope === 'product-only';
}

/** A benchmark dedicated to comparing agent harnesses, scaffolds, or evaluation frameworks. */
export function isDedicatedHarnessBenchmark(b?: Pick<Benchmark, 'id' | 'harnessScope'>): boolean {
  return !!b && (!!b.harnessScope || DEDICATED_HARNESS_BENCHMARKS.has(b.id));
}

/** Primary evaluation subject of a benchmark (shared with SQLite `benchmarks.eval_subject`). */
export function benchmarkEvalSubject(b?: Pick<Benchmark, 'id' | 'productScope' | 'harnessScope'>): EvalSubject {
  if (isProductOnlyBenchmark(b)) return 'product';
  if (isDedicatedHarnessBenchmark(b)) return 'harness';
  return 'model';
}

/** True when a benchmark belongs in raw-model rankings (neither product-only nor dedicated harness). */
export function isModelRankableBenchmark(b?: Pick<Benchmark, 'id' | 'productScope' | 'harnessScope'>): boolean {
  return benchmarkEvalSubject(b) === 'model';
}

/** True when a matched canonical product stays isolated from raw-model ranks regardless of LAB_AGENT_IS_MODEL. */
export function isIsolatedProduct(prod: Pick<Product, 'id' | 'kind' | 'harnessId'>): boolean {
  return !prod.harnessId || HOSTED_APP_KINDS.has(prod.kind) || prod.id === 'claude-cowork';
}

export interface EntryKindContext {
  benchById: ReadonlyMap<string, Pick<Benchmark, 'id' | 'productScope' | 'harnessScope'>>;
  modelById: ReadonlyMap<string, Pick<Model, 'id' | 'name' | 'aliases' | 'epoch' | 'lab'>>;
  boards: Readonly<Record<string, Pick<BoardPolicy, 'harnesses' | 'reference'> | undefined>>;
  productIndex: ProductIndex;
  harnessByKey: ReadonlyMap<string, Pick<Harness, 'id' | 'name' | 'kind' | 'maker'>>;
  labByKey: ReadonlyMap<string, string>;
}

/**
 * A board can name an app without identifying its underlying model. Only an explicit
 * product-only scope establishes the subject for every named entry on the board.
 */
export function classifyNamedEntryKind(
  benchmark: Pick<Benchmark, 'productScope'> | undefined,
  info?: Pick<ScoreInfo, 'models'>,
): 'product' | 'blend' | 'unlisted' {
  if (!isProductOnlyBenchmark(benchmark)) return 'unlisted';
  return (info?.models?.length ?? 0) > 1 ? 'blend' : 'product';
}

/** Classify a tracked-model score row into its canonical `EntryKind`. */
export function classifyEntryKind(
  ctx: EntryKindContext,
  benchmark: string,
  model: string,
  harness: string | null | undefined,
  info?: Pick<ScoreInfo, 'models' | 'agentOrg'>,
): EntryKind {
  if ((info?.models?.length ?? 0) > 1) return 'blend';
  // Product-only benchmarks evaluate hosted applications only, across every source (leaderboard, epoch, collected, card).
  if (isProductOnlyBenchmark(ctx.benchById.get(benchmark))) return 'product';
  // Hosted-product pseudo-models in models.json (chatgpt-agent, deep-research, o4-mini-deep-research) match productForRow().
  if (model && PRODUCT_MODEL_IDS[model]) return 'product';
  const h = harness?.trim();
  // Pure hosted consumer/enterprise web & desktop products (plus hosted apps like Claude Cowork and Deep Research)
  // stay isolated from raw model bestPerModel regardless of LAB_AGENT_IS_MODEL.
  if (h) {
    const prod = resolveProduct(ctx.productIndex, h, { fromHarness: true, benchmark });
    if (prod && isIsolatedProduct(prod)) return 'product';
  }
  const board = ctx.boards[benchmark];
  if (!h || board?.harnesses !== 'system') return 'model';
  const hk = harnessKey(h);
  if (board.reference?.some((r) => harnessKey(r) === hk)) return 'model';
  // A submission named after its own model ("GPT-4" on GPT-4) is the model on its own.
  const m = ctx.modelById.get(model);
  if (m && [m.name, m.id, ...(m.aliases ?? []), m.epoch ?? ''].some((n) => n && harnessKey(n) === hk)) return 'model';
  const known = resolveHarness(h, ctx.harnessByKey, { benchmark });
  if (known?.kind === 'reference' || known?.kind === 'eval-framework') return 'model';
  const maker = known?.maker ?? (info?.agentOrg ? ctx.labByKey.get(harnessKey(info.agentOrg)) : undefined);
  return maker && maker === m?.lab ? 'lab' : 'agent';
}

/**
 * A lab can choose a different harness from the independent leaderboard. Use only
 * an explicit registry id here. A name in the benchmark title is not attribution.
 */
export function classifyCardResult(
  ctx: EntryKindContext,
  model: string,
  { benchmark, harnessId, mixedHarnesses }: Pick<CardResult, 'benchmark' | 'harnessId' | 'mixedHarnesses'>,
): { kind: EntryKind; harness: string | null } {
  if (mixedHarnesses) {
    if (harnessId !== undefined) throw new Error(`Multiple harnesses and one harness id for ${benchmark}`);
    const product = classifyEntryKind(ctx, benchmark, model, null) === 'product';
    return { kind: product ? 'product' : 'agent', harness: 'Multiple harnesses' };
  }
  if (harnessId === undefined) return { kind: classifyEntryKind(ctx, benchmark, model, null), harness: null };
  const h = ctx.harnessByKey.get(harnessKey(harnessId));
  if (!h || h.id !== harnessId) throw new Error(`Unknown card harness ${harnessId} for ${benchmark}`);
  const harness = h.name;
  if (classifyEntryKind(ctx, benchmark, model, harness) === 'product') return { kind: 'product', harness };
  if (h.kind !== 'agent') return { kind: 'model', harness };
  return { kind: h.maker && h.maker === ctx.modelById.get(model)?.lab ? 'lab' : 'agent', harness };
}

/** True when an entry kind must stay out of raw-model ranks, model pages, lab credit and leadership reigns. */
export function isIsolatedEntryKind(kind: ScoreEntryKind): boolean {
  return !(kind === 'model' || (kind === 'lab' && LAB_AGENT_IS_MODEL));
}

/** True when a matched row must stay out of raw-model ranks, model pages, lab credit and leadership reigns. */
export function isIsolatedEntry(
  ctx: EntryKindContext,
  benchmark: string,
  model: string,
  harness: string | null | undefined,
  info?: Pick<ScoreInfo, 'models' | 'agentOrg'>,
): boolean {
  return isIsolatedEntryKind(classifyEntryKind(ctx, benchmark, model, harness, info));
}
