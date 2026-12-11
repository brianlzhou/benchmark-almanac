// Cached Astro runtime wrapper around src/lib/entity-marks.ts bound to live data/.
import { harnesses, labs, products } from './data.ts';
import { buildEntityMarkContext, resolveEntityMark, type EntityMarkContext, type EntityMarkQuery, type ResolvedMark } from './entity-marks.ts';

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
