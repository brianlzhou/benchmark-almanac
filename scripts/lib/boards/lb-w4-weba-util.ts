// Shared snapshot guard and parsing helpers for Wave 4 web/README leaderboard importers.

// Undated multi-snapshot frontier models that would otherwise collapse onto the newest snapshot in data/models.json.
const UNDATED_MULTI_SNAPSHOT = new RegExp(
  [
    String.raw`(?:chat)?gpt[- ]?4o(?:[- ]?latest)?`,
    String.raw`gpt[- ]?4v(?:[- ]?turbo)?`,
    String.raw`gpt[- ]?4(?:[- ]?turbo(?:[- ]?preview)?)?`,
    String.raw`gpt[- ]?3[.-]?5(?:[- ]?turbo)?`,
    String.raw`chatgpt`,
    String.raw`gemini[- ]?(?:1[.]5|2[.]0|2[.]5)[- ]?(?:pro|flash(?:[- ]?lite)?)(?:[- ]?thinking)?`,
    String.raw`gemini[- ]?neon[- ]?latest`,
    String.raw`claude[- ]?3[.-]?5[- ]?sonnet`,
    String.raw`deepseek[- ]?(?:v3|r1|v?2[.-]5)`,
    String.raw`deepseek[- ]?v4[- ]?(?:pro|flash)`,
    String.raw`kimi[- ]?k2(?:[- ]?instruct)?`,
    String.raw`mistral[- ]?large(?:[- ]?2|[- ]?latest)?`,
    String.raw`mistral[- ]?7b[- ]?instruct`,
    String.raw`grok[- ]?2`,
    String.raw`qwen[- ]?plus(?:[- ]?2025[- ]?07[- ]?28)?`,
  ]
    .map((p) => `^(?:${p})$`)
    .join('|'),
  'i',
);

/** Appends " (snapshot unspecified)" to undated multi-snapshot frontier model names. */
export function guardSnapshot(model: string): string {
  const clean = model.replace(/\s+/g, ' ').trim();
  return UNDATED_MULTI_SNAPSHOT.test(clean) ? `${clean} (snapshot unspecified)` : clean;
}

/** Rounds a number to `digits` decimal places. */
export function round(v: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}

/** Plain arithmetic mean of finite numbers, or undefined if empty. */
export function mean(xs: number[]): number | undefined {
  const valid = xs.filter((x) => Number.isFinite(x));
  return valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : undefined;
}
