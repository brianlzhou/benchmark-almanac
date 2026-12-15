// Snapshot hygiene guard and row validation for Wave 4 web leaderboard importers.
// Appends " (snapshot unspecified)" to undated multi-snapshot frontier model names so the shared resolver
// never maps an undated board label onto a later snapshot checkpoint.
import type { LeaderboardRow } from '../../leaderboards/types.ts';

const UNDATED_MULTI_SNAPSHOT = new RegExp(
  '^(?:' +
    'gpt[- ]?4o(?:[- ]?latest)?|' +
    'chatgpt[- ]?4o[- ]?latest|' +
    'gpt[- ]?4(?:v|[- ]?vision|[- ]?turbo(?:[- ]?preview)?)?|' +
    'gpt[- ]?3[.-]?5(?:[- ]?turbo)?|' +
    'chatgpt|' +
    'gemini[- ]?1\\.5[- ]?(?:pro|flash)|' +
    'gemini[- ]?2\\.0[- ]?(?:flash(?:[- ]?thinking|[- ]?exp\\.?)?)|' +
    'gemini[- ]?2\\.5[- ]?(?:pro|flash(?:[- ]?lite)?)|' +
    'gemini[- ]?neon[- ]?latest|' +
    '(?:claude[- ]?)?(?:3\\.5[- ]?sonnet|sonnet[- ]?3\\.5)|' +
    'deepseek[- ]?(?:v3|r1|v?2[.-]5|v4[- ]?(?:pro|flash)|v4\\.1[- ]?flash)|' +
    'kimi[- ]?k2(?:[- ]?instruct)?|' +
    'mistral[- ]?large(?:[- ]?2|[- ]?latest)?|' +
    'mistral[- ]?7b[- ]?instruct|' +
    'grok[- ]?2|' +
    'qwen[- ]?plus(?:[- ]?2025[- ]?07[- ]?28)?|' +
    'command[- ]?r' +
  ')$',
  'i',
);

/**
 * Guards an undated multi-snapshot frontier model name by appending " (snapshot unspecified)".
 * Pass `hasPinnedCheckpoint = true` only when the source explicitly specifies a dated checkpoint.
 */
export function guardFrontierSnapshot(model: string, hasPinnedCheckpoint = false): string {
  const clean = model.replace(/\s+/g, ' ').trim();
  if (!clean || hasPinnedCheckpoint) return clean;
  const bare = clean.replace(/^[\w.-]+\//, '');
  return UNDATED_MULTI_SNAPSHOT.test(bare) ? `${clean} (snapshot unspecified)` : clean;
}

/** Validates minimum row count, finite scores, and absence of duplicate (model, setting, harness) rows. */
export function checkedRows(rows: LeaderboardRow[], min: number, label: string): LeaderboardRow[] {
  if (rows.length < min) throw new Error(`${label}: expected at least ${min} rows, got ${rows.length}`);
  const seen = new Set<string>();
  for (const r of rows) {
    if (!r.model || !Number.isFinite(r.score)) throw new Error(`${label}: invalid row score for ${r.model}`);
    const k = JSON.stringify([r.model, r.setting ?? null, r.harness ?? null]);
    if (seen.has(k)) throw new Error(`${label}: duplicate configuration ${k}`);
    seen.add(k);
  }
  return rows;
}
