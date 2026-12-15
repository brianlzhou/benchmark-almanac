// Shared helpers for Wave 3 web leaderboard importers (M-Z).
// Keeps snapshot hygiene, HTML comment stripping, date validation, and cleaning consistent.

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Remove HTML comments so commented-out legacy/template tables are never parsed. */
export function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

/** Remove rank medals, decorative icons, trailing footnote asterisks, and collapse whitespace. */
export function cleanModelName(s: string): string {
  return s
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s*[*†‡§]+$/g, '')
    .trim();
}

/** Return s only when it is a strict YYYY-MM-DD calendar date. */
export function isoDate(s: string | undefined | null): string | undefined {
  if (!s) return undefined;
  const trimmed = s.trim();
  if (ISO_DAY.test(trimmed)) return trimmed;
  const compact = trimmed.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (compact) return `${compact[1]}-${compact[2]}-${compact[3]}`;
  return undefined;
}

/** Round to fixed decimal places without floating-point noise. */
export function round(n: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

// Undated multi-snapshot frontier model families that must not silently collapse onto one snapshot.
const UNDATED_MULTI_SNAPSHOT = new RegExp(
  [
    String.raw`gpt[- ]?4o(?:-latest)?`,
    String.raw`chatgpt[- ]?4o(?:-latest)?`,
    String.raw`gpt[- ]?4(?:-turbo)?`,
    String.raw`gpt[- ]?3[.-]5(?:-turbo)?`,
    String.raw`chatgpt`,
    String.raw`gemini[- ]?1[.-]5[- ]?(?:pro|flash)`,
    String.raw`gemini[- ]?pro[- ]?1[.-]5`,
    String.raw`gemini[- ]?2(?:[.-]0)?[- ]?flash`,
    String.raw`gemini[- ]?2[.-]5[- ]?(?:pro|flash|flash[- ]?lite)`,
    String.raw`claude[- ]?3[.-]5[- ]?sonnet`,
    String.raw`deepseek[- ]?v2[.-]5`,
    String.raw`deepseek[- ]?(?:v3|r1)`,
    String.raw`deepseek[- ]?v4[- ]?(?:pro|flash)`,
    String.raw`kimi[- ]?k2(?:-instruct)?`,
    String.raw`moonshot[- ]?kimi[- ]?k2(?:-instruct)?`,
    String.raw`mistral[- ]?large[- ]?(?:2|latest)`,
    String.raw`mistral[- ]?7b[- ]?instruct`,
    String.raw`grok[- ]?2`,
  ]
    .map((p) => `^(?:openai[- ]+|google[- ]+|anthropic[- ]+)?${p}$`)
    .join('|'),
  'i',
);

/** Guard undated multi-snapshot frontier names unless the caller confirms an exact checkpoint. */
export function guardSnapshot(name: string): string {
  const trimmed = name.trim();
  const normalized = trimmed.replace(/_/g, '-');
  if (UNDATED_MULTI_SNAPSHOT.test(normalized)) {
    return `${trimmed} (snapshot unspecified)`;
  }
  return trimmed;
}
