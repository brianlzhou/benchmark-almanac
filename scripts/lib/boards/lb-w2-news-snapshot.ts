// Shared snapshot hygiene and date helpers for Wave 2 newsletter-scan leaderboard importers.

const AMBIGUOUS_UNDATED =
  /^(?:chat)?gpt[- ]?4o$|^(?:chat)?gpt[- ]?4(?:[- ]turbo)?$|^gpt[- ]?3[.-]?5[- ]?turbo$|^chatgpt$|^gemini[- ]?1[.-]?5[- ]?(?:pro|flash)$|^gemini[- ]?2[.-]?0[- ]?flash$|^gemini[- ]?2[.-]?5[- ]?(?:pro|flash(?:[- ]?lite)?)$|^claude[- ]?3[.-]?5[- ]?sonnet$|^deepseek[- ]?(?:v3|r1|chat)$|^deepseek[- ]?v4[- ]?(?:pro|flash)$|^kimi[- ]?k2(?:[- ]?instruct)?$|^mistral[- ]?large[- ]?2$/i;

const TRAILING_MODE_RE =
  /\s*\((default|max|xhigh|high|medium|low|minimal|none|thinking|no[ -]?thinking|non[ -]?thinking|reasoning|non[ -]?reasoning|adaptive|preview|latest|free|vision|verbal)\)\s*$/i;

const VENDOR_PREFIX_RE = /^(?:[a-z0-9._-]+\/|[A-Za-z0-9 ._-]+:\s+)/;

/** Normalizes any ISO-like timestamp or YYYY-M-D string to strict YYYY-MM-DD. */
export function toIsoDay(raw: string | number | null | undefined): string | undefined {
  if (raw == null) return undefined;
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) return undefined;
    const ms = raw > 1e12 ? raw : raw * 1000;
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return undefined;
    return d.toISOString().slice(0, 10);
  }
  const s = String(raw).trim();
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
  const mdy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (mdy) return `${mdy[3]}-${mdy[1].padStart(2, '0')}-${mdy[2].padStart(2, '0')}`;
  return undefined;
}

/** Returns true when the cleaned base model name is an undated multi-snapshot family. */
export function isAmbiguousUndated(model: string): boolean {
  let base = model.replace(/\s+/g, ' ').trim();
  base = base.replace(VENDOR_PREFIX_RE, '').trim();
  // Strip OpenRouter-like routing suffixes (:free, :beta, :exacto, :extended) for ambiguity checking only.
  base = base.replace(/:[a-z0-9_-]+$/i, '').trim();
  while (TRAILING_MODE_RE.test(base)) base = base.replace(TRAILING_MODE_RE, '').trim();
  base = base.replace(/[-_ ](?:latest|preview)$/i, '').trim();
  return AMBIGUOUS_UNDATED.test(base);
}

/**
 * Guards undated multi-snapshot family names with " (snapshot unspecified)" so the shared resolver never
 * silently maps an undated name to the latest checkpoint. When `pinnedReleaseDate` (strict YYYY-MM-DD)
 * is provided by the source for that exact checkpoint, appends `-${pinnedReleaseDate}` instead.
 */
export function guardModelSnapshot(model: string, pinnedReleaseDate?: string): string {
  const clean = model.replace(/\s+/g, ' ').trim();
  if (!isAmbiguousUndated(clean)) return clean;
  const day = toIsoDay(pinnedReleaseDate);
  if (day) {
    const stripped = clean.replace(VENDOR_PREFIX_RE, '').trim();
    return `${stripped}-${day}`;
  }
  return `${clean} (snapshot unspecified)`;
}
