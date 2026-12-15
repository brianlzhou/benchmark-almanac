// Cached Astro runtime wrapper around src/lib/entity-marks.ts bound to live data/.
import { harnesses, labs, modelById, productById, products } from './data.ts';
import {
  buildEntityMarkContext,
  resolveEntityHref,
  resolveEntityMark,
  resolveEntryMarks,
  type EntityLinkQuery,
  type EntityMarkContext,
  type EntityMarkQuery,
  type EntryMarksQuery,
  type ResolvedMark,
} from './entity-marks.ts';

let cachedCtx: EntityMarkContext | undefined;

export function getEntityMarkContext(): EntityMarkContext {
  if (!cachedCtx) {
    cachedCtx = buildEntityMarkContext({ products, harnesses, labs });
  }
  return cachedCtx;
}

export function resolveSiteEntityMark(query: EntityMarkQuery): ResolvedMark {
  return resolveEntityMark(query, getEntityMarkContext());
}

export function resolveSiteEntryMarks(query: EntryMarksQuery): ResolvedMark[] {
  return resolveEntryMarks(query, getEntityMarkContext());
}

export function resolveSiteEntityHref(query: EntityLinkQuery): string | undefined {
  return resolveEntityHref(query, getEntityMarkContext());
}

/** Extract distinct tracked model labs (in order) from a blend's `info.models` array. */
export function blendLabsOf(models: readonly string[] | undefined): { lab: string; label: string }[] {
  if (!models || models.length <= 1) return [];
  const seen = new Set<string>();
  const out: { lab: string; label: string }[] = [];
  for (const id of models) {
    if (id.startsWith('~')) continue;
    const m = modelById.get(id);
    if (!m?.lab || seen.has(m.lab)) continue;
    seen.add(m.lab);
    out.push({ lab: m.lab, label: m.name });
  }
  return out;
}

/** True when a canonical product id belongs to the same maker as `modelLab`. */
export function productMatchesLab(product: string | null | undefined, modelLab: string | null | undefined): boolean {
  if (!product || !modelLab) return false;
  return productById.get(product)?.maker === modelLab;
}
