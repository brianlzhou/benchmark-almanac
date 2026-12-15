// Shared snapshot hygiene and date helpers for Wave 3 harvested live-leaderboard importers.

const AMBIGUOUS_UNDATED =
  /^(?:chat)?gpt[- ]?4o$|^(?:chat)?gpt[- ]?4(?:[- ]turbo|v)?$|^gpt[- ]?3[.-]?5(?:[- ]?turbo)?$|^chatgpt$|^gemini[- ]?1[.-]?5[- ]?(?:pro|flash)$|^gemini[- ]?2[.-]?0[- ]?flash(?:[- ]?thinking)?$|^gemini[- ]?2[.-]?5[- ]?(?:pro|flash(?:[- ]?lite)?)$|^gemini[- ]?neon[- ]?latest$|^claude[- ]?3[.-]?5[- ]?sonnet$|^deepseek[- ]?(?:v3|r1|v?2[.-]5|chat|reasoner)$|^deepseek[- ]?v4[- ]?(?:pro|flash)$|^kimi[- ]?k2(?:[- ]?instruct)?$|^mistral[- ]?large[- ]?2$|^qwen[- ]?plus(?:[- ]?2025[- ]?07[- ]?28)?$|^grok[- ]?2$/i;

const VENDOR_PREFIX_RE = /^(?:[a-z0-9._-]+\/|[A-Za-z0-9 ._-]+:\s+)/;

export function guardUndated(model: string): string {
  const clean = model.replace(/\s+/g, ' ').trim();
  const bare = clean.replace(VENDOR_PREFIX_RE, '').replace(/:[a-z0-9_-]+$/i, '').trim();
  return AMBIGUOUS_UNDATED.test(bare) ? `${clean} (snapshot unspecified)` : clean;
}

export function stripHtml(s: string): string {
  return s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}
