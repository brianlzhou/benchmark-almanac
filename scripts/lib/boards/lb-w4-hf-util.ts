// Shared helpers for Wave 4 Hugging Face Space and Dataset leaderboard importers.

export interface GradioTableValue {
  headers: string[];
  data: unknown[][];
}

export interface GradioComponent {
  id?: number;
  type?: string;
  props?: {
    value?: unknown;
    [k: string]: unknown;
  };
}

export interface GradioConfig {
  components?: GradioComponent[];
}

// Undated multi-snapshot frontier model names that must never collapse onto an arbitrary snapshot.
const UNSPECIFIED_SNAPSHOT = /^(?:gpt[- ]?4o(?:[- ]?latest)?|gpt[- ]?4v(?:\(ision\))?|gpt[- ]?4(?:[- ]?turbo(?:[- ]?preview)?)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|chatgpt|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?(?:pro|flash)[- ]?1[.]5|gemini[- ]?2[.]0[- ]?(?:flash|flash[- ]?thinking|flash[- ]?lite)|gemini[- ]?2[.]5[- ]?(?:pro|flash|flash[- ]?lite)|gemini[- ]?neon[- ]?latest|claude[- ]?3[.-]?5[- ]?sonnet|deepseek[- ]?(?:v3(?:[- ]?chat)?|r1|v?2[.-]5|v4[- ]?(?:pro|flash))|kimi[- ]?k2(?:[- ]?instruct)?|mistral[- ]?large(?:[- ]?2|[- ]?latest)?|mistral[- ]?small|mistral[- ]?7b[- ]?instruct|grok[- ]?2|qwen[- ]?plus(?:[- ]?2025[- ]?07[- ]?28)?)$/i;

/**
 * Guards undated multi-snapshot frontier model names with " (snapshot unspecified)".
 * Checks the model name after stripping an optional "org/" prefix.
 */
export function guardW4Snapshot(raw: string): string {
  const clean = raw.trim();
  const bare = clean.replace(/^[\w.-]+\//, '').trim();
  if (UNSPECIFIED_SNAPSHOT.test(bare)) {
    return `${bare} (snapshot unspecified)`;
  }
  return clean;
}

/** Strips HTML tags, markdown link wrappers, and basic HTML entities from a board cell. */
export function stripMarkup(raw: unknown): string {
  let s = String(raw ?? '');
  s = s.replace(/<[^>]+>/g, ' ');
  s = s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  s = s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ');
  return s.replace(/\s+/g, ' ').trim();
}

/** Finds a Gradio /config table component whose headers satisfy the given predicate. */
export function findGradioTable(
  cfg: GradioConfig,
  match: (headers: string[]) => boolean,
  label: string,
): GradioTableValue {
  for (const c of cfg.components ?? []) {
    const val = c.props?.value as GradioTableValue | undefined;
    if (val && Array.isArray(val.headers) && Array.isArray(val.data) && match(val.headers)) {
      return val;
    }
  }
  throw new Error(`${label}: matching leaderboard table not found in Gradio config`);
}

export function round(n: number, digits = 2): number {
  const p = 10 ** digits;
  return Math.round(n * p) / p;
}

/** Validates minimum row count, finite scores, and uniqueness of (model, setting, harness). */
export function verifyRows<T extends { model: string; score: number; setting?: string; harness?: string }>(
  rows: T[],
  min: number,
  label: string,
): T[] {
  if (rows.length < min) throw new Error(`${label}: expected at least ${min} rows, got ${rows.length}`);
  const seen = new Set<string>();
  for (const r of rows) {
    if (!r.model || !Number.isFinite(r.score)) throw new Error(`${label}: invalid row for "${r.model}"`);
    const k = JSON.stringify([r.model, r.setting ?? null, r.harness ?? null]);
    if (seen.has(k)) throw new Error(`${label}: duplicate configuration ${k}`);
    seen.add(k);
  }
  return rows;
}
