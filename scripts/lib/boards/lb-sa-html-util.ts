// Shared helpers for HTML-table leaderboard importers.
const AMBIGUOUS_UNDATED =
  /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]turbo)?|gpt[- ]?3[.]5[- ]?turbo|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]0[- ]?flash|gemini[- ]?2[.]5[- ]?(?:pro|flash)|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2)$/i;

/** Appends " (snapshot unspecified)" to undated ambiguous model family names per repository convention. */
export function guardAmbiguousModel(model: string, date?: string): string {
  const clean = model.replace(/\s+/g, ' ').trim();
  if (!date && AMBIGUOUS_UNDATED.test(clean)) return `${clean} (snapshot unspecified)`;
  return clean;
}

const MONTHS: Record<string, string> = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
};

/** Parses dates like "2 December 2026" or "Dec 2, 2026" into YYYY-MM-DD. */
export function parseHumanDate(s: string | undefined): string | undefined {
  if (!s) return undefined;
  const iso = s.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
  const dmy = s.match(/\b(\d{1,2})\s+([A-Za-z]{3})\w*\.?\s+(\d{4})\b/);
  if (dmy) {
    const mon = MONTHS[dmy[2].toLowerCase()];
    if (mon) return `${dmy[3]}-${mon}-${dmy[1].padStart(2, '0')}`;
  }
  const mdy = s.match(/\b([A-Za-z]{3})\w*\.?\s+(\d{1,2}),?\s+(\d{4})\b/);
  if (mdy) {
    const mon = MONTHS[mdy[1].toLowerCase()];
    if (mon) return `${mdy[3]}-${mon}-${mdy[2].padStart(2, '0')}`;
  }
  return undefined;
}
