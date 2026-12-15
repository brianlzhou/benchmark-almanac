// Shared guard for undated model family names that have multiple snapshots in data/models.json.
const UNSPECIFIED_FAMILY = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]?turbo)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|chatgpt|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]0[- ]?flash|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2)$/i;

export function guardSnapshot(model: string, date?: string): string {
  const clean = model.trim();
  return !date && UNSPECIFIED_FAMILY.test(clean) ? `${clean} (snapshot unspecified)` : clean;
}
