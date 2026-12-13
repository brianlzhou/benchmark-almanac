// Benchmark classification helpers: separates internal developer evals, safety evals, capability evals,
// and what a benchmark primarily evaluates — raw models vs. hosted AI products vs. agent harnesses.
import { labs, LEADERBOARDS, onlyOnePaper } from './data.ts';
import { areaOf } from './taxonomy.ts';
import { facetsOf, shown } from './facets.ts';
import { DEDICATED_HARNESS_BENCHMARKS } from './harness-analytics.ts';
import { harnessEvalById } from './harnesses.ts';
import { productEvalById } from './products.ts';
import type { Benchmark } from './types.ts';

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// a lab's names as whole words, so "Meta" never matches "Metaculus"
const LAB_RE = new RegExp(`\\b(?:${[...new Set(labs.flatMap((l) => [l.name, ...((l as { aliases?: string[] }).aliases ?? [])]))].map(esc).join('|')})\\b`, 'i');

/** A lab's in-house evaluation: run by a model developer on its own models, as its facets say or the older rule guesses. */
export function isInternalEval(b: Pick<Benchmark, 'id' | 'access' | 'org' | 'links'>): boolean {
  const f = facetsOf(b.id);
  // a developer's own test of its own models: not its version of someone else's benchmark (GDPval v2) or its run of
  // someone else's method (an ECI fit), which readers can still compare with the original
  if (f?.runner) return f.runner === 'developer' && (!f.basis || f.basis === 'original');
  return b.access === 'private' && !LEADERBOARDS[b.id] && !b.links?.leaderboard && LAB_RE.test(b.org ?? '');
}

/** A safety evaluation: it measures a propensity or was built for a risk, or, untagged, it sits in the Safety area. */
export function isSafetyEval(b: Pick<Benchmark, 'id' | 'category'>): boolean {
  const f = facetsOf(b.id);
  if (f?.construct) return f.construct === 'propensity' || shown(f, 'risk').length > 0;
  return areaOf(b.category) === 'safety';
}

/**
 * A test of what models can do, for counts and indexes of capability: it measures capability and was not built for a
 * risk, or, untagged, it sits outside the Safety and Other areas.
 */
export function isCapabilityEval(b: Pick<Benchmark, 'id' | 'category' | 'productScope' | 'harnessScope'>): boolean {
  if (isProductOnlyEval(b) || isDedicatedHarnessEval(b)) return false;
  const f = facetsOf(b.id);
  if (f?.construct) return f.construct === 'capability' && !isSafetyEval(b) && areaOf(b.category) !== 'other';
  return !['safety', 'other'].includes(areaOf(b.category));
}

/** A benchmark dedicated to evaluating hosted AI products only (never raw-model rankings or reigns). */
export function isProductOnlyEval(b: Pick<Benchmark, 'id' | 'productScope'>): boolean {
  return b.productScope === 'product-only';
}

/** Any benchmark that scores hosted AI products (either product-only or mixed alongside raw models). */
export function isProductEval(b: Pick<Benchmark, 'id' | 'productScope'>): boolean {
  return isProductOnlyEval(b) || !!productEvalById(b.id);
}

/** A benchmark dedicated to comparing agent harnesses, scaffolds, or evaluation frameworks. */
export function isDedicatedHarnessEval(b: Pick<Benchmark, 'id' | 'harnessScope'>): boolean {
  return !!b.harnessScope || DEDICATED_HARNESS_BENCHMARKS.has(b.id);
}

/**
 * Any harness-relevant evaluation: a dedicated harness benchmark / eval framework, or a model benchmark whose
 * leaderboard compares multiple agent harnesses (such as Terminal-Bench 4.0 or SWE-bench Verified).
 */
export function isHarnessEval(b: Pick<Benchmark, 'id' | 'harnessScope'>): boolean {
  return isDedicatedHarnessEval(b) || !!harnessEvalById(b.id);
}

export type EvalSubject = 'model' | 'product' | 'harness';

/** What a benchmark primarily evaluates: hosted AI products, agent harnesses, or foundation models. */
export function evalSubject(b: Pick<Benchmark, 'id' | 'productScope' | 'harnessScope'>): EvalSubject {
  if (isProductOnlyEval(b)) return 'product';
  if (isDedicatedHarnessEval(b)) return 'harness';
  return 'model';
}

/**
 * Space-separated filter tokens for the /benchmarks/ Evaluates dropdown (`data-scope`):
 * - Primary subject: `model` | `product` | `harness`
 * - Cross-cutting coverage: `with-products` (scores any hosted product), `with-harnesses` (compares harnesses)
 */
export function evalScopeTokens(b: Pick<Benchmark, 'id' | 'productScope' | 'harnessScope'>): string {
  const tokens: string[] = [evalSubject(b)];
  if (isProductEval(b)) tokens.push('with-products');
  if (isHarnessEval(b)) tokens.push('with-harnesses');
  return tokens.join(' ');
}

/**
 * The attributes the settings menu will use to hide a benchmark's row: spread them onto the element.
 * `data-eval-one-paper` marks a benchmark that only one paper's results table scores (data.ts onlyOnePaper).
 * `data-eval-harness` marks a benchmark that evaluates or compares agent harnesses.
 * `data-eval-product` marks a benchmark dedicated to hosted AI products.
 */
export function evalAttrs(
  b: Pick<Benchmark, 'id' | 'access' | 'org' | 'links' | 'category' | 'harnessScope' | 'productScope'>,
): Record<string, string> {
  return {
    ...(isInternalEval(b) ? { 'data-eval-internal': '' } : {}),
    ...(isSafetyEval(b) ? { 'data-eval-safety': '' } : {}),
    ...(isProductOnlyEval(b) ? { 'data-eval-product': '' } : {}),
    ...(isHarnessEval(b) ? { 'data-eval-harness': '' } : {}),
    ...(onlyOnePaper(b.id) ? { 'data-eval-one-paper': '' } : {}),
  };
}
