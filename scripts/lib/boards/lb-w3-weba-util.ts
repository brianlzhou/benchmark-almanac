// Shared snapshot-hygiene and rounding helpers for Wave 3 web leaderboard importers (A-M).

const UNDATED_MULTI_SNAPSHOT = new RegExp(
  '^(?:' +
    '(?:openai\\/)?gpt[\\s_-]*4[\\s_-]*o(?:[\\s_-]*latest)?' +
    '|(?:openai\\/)?gpt[\\s_-]*4(?:[\\s_-]*turbo|v(?:\\(ision\\))?)?' +
    '|(?:openai\\/)?gpt[\\s_-]*3\\.5(?:[\\s_-]*turbo)?' +
    '|(?:google\\/)?gemini[\\s_-]*(?:1\\.5|2\\.0|2\\.5)[\\s_-]*(?:pro|flash(?:[\\s_-]*lite)?)' +
    '|(?:anthropic\\/)?claude[\\s_-]*3\\.5(?:[\\s_-]*sonnet)?' +
    '|(?:deepseek(?:-ai)?\\/)?deepseek[\\s_-]*(?:v3|r1)' +
    '|(?:deepseek(?:-ai)?\\/)?deepseek[\\s_-]*v4[\\s_-]*(?:pro|flash)' +
    '|(?:moonshotai\\/)?kimi[\\s_-]*k2(?:[\\s_-]*instruct)?' +
    '|(?:mistralai\\/)?mistral[\\s_-]*large[\\s_-]*2' +
    '|(?:mistral(?:ai)?\\/)?mistral[\\s_-]*7b(?:[\\s_-]*instruct)?' +
    ')$',
  'i',
);

/**
 * Guards undated multi-snapshot frontier model names so they do not silently collapse onto a
 * different snapshot in data/models.json. Preserves names that already carry a date/checkpoint.
 */
export function guardSnapshot(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (!s) return s;
  // Strip optional reasoning/mode suffix only for testing the base name; keep full string when guarding.
  // Do not strip "Thinking" from distinct models like "Kimi K2 Thinking".
  const base = s.replace(/\s*\((?:thinking|non-thinking|no-thinking|high|medium|low|preview|exp|experimental)\)\s*$/i, '').trim();
  const baseNoThink = /^gemini/i.test(base)
    ? base.replace(/[\s_-]+(?:think(?:ing)?|no-?think(?:ing)?|non-?think(?:ing)?)$/i, '').trim()
    : base;
  if (UNDATED_MULTI_SNAPSHOT.test(base) || UNDATED_MULTI_SNAPSHOT.test(baseNoThink)) {
    return `${s} (snapshot unspecified)`;
  }
  return s;
}

export const round = (n: number, digits = 2) => Number(n.toFixed(digits));

export const cleanModel = (s: string) =>
  s
    .replace(/[🥇🥈🥉🏆⭐*]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
