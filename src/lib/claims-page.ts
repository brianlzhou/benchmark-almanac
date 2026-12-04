import { AS_OF } from './data.ts';
import { LAB_SLOTS } from './palette.ts';

/** The claims page's table puts this many rows in its HTML, and loads the rest from /claims/rows.json. */
export const FIRST_ROWS = 150;

/** Labs with a dedicated dot color on scatter charts, in legend order. */
export const LEGEND_LABS = [...LAB_SLOTS, 'xai'] as const;
const LEGEND_SET = new Set<string>(LEGEND_LABS);

/** Maps any lab id to its legend bucket: one of the nine colored labs, or "other". */
export const labBucket = (lab: string | undefined): string => (lab && LEGEND_SET.has(lab) ? lab : 'other');

/** ISO date string (YYYY-MM-DD) six calendar months before AS_OF. */
export const SIX_MONTHS_AGO = (() => {
  const [y, m, d] = AS_OF.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 - 6, d || 1));
  return dt.toISOString().slice(0, 10);
})();

/** Space-separated recency tokens for a model's release date (YYYY-MM-DD). */
export function modelRecencyTags(released: string | undefined): string {
  if (!released) return '';
  const tags: string[] = [];
  if (released >= SIX_MONTHS_AGO) tags.push('6m');
  if (released >= '2026-01-01') tags.push('2026');
  if (released >= '2025-01-01') tags.push('2025');
  return tags.join(' ');
}

/** Space-separated recency tokens for a benchmark's release date (YYYY-MM). */
export function benchRecencyTags(released: string | undefined): string {
  if (!released) return '';
  const tags: string[] = [];
  if (released >= '2026-01') tags.push('2026');
  if (released >= '2025-01') tags.push('2025');
  if (released >= '2024-01') tags.push('2024');
  return tags.join(' ');
}
