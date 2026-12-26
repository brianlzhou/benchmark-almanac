// Source-specific exceptions to Epoch metadata. Never merge a source model with a different checkpoint.
// These pure functions can be checked without downloading an export or writing any data files.
export type EpochModelOverride = { id: string } | { unmatched: string };

export function epochModelOverride(benchmark: string, version: string): EpochModelOverride | undefined {
  // Epoch groups both the named Instruct weights and a reused API name under
  // the base v0.3 checkpoint. The API was called mistral-tiny before v0.3 existed.
  // https://docs.mistral.ai/resources/release-notes/2024-02-26-mistral-large-and-mistral-small-api-endpoints
  if (version === 'Mistral-7B-Instruct-v0.3') return { id: 'mistral-7b-instruct-v0-3' };
  if (version === 'open-mistral-7b') return { unmatched: version };
  // The Conceptual Reasoning export dates this API version to December 2025.
  // It identifies neither the 2024 Ministral 3B nor a specific open checkpoint.
  if ((benchmark === 'DTBench' || benchmark === 'LMCA') && version === 'ministral-3b-2512') return { unmatched: version };
  if (benchmark === 'Aider polyglot' && version === 'gemini-exp-1206') return { unmatched: version };
  if (benchmark === 'WeirdML' && version === 'gpt-5-chat') return { id: 'gpt-5-chat' };
  return undefined;
}

// Epoch gives Inkling-Small the original Inkling date. Thinking Machines dates
// the smaller model to July 30 (https://thinkingmachines.ai/news/inkling-small/).
export function epochReleaseDate(model: { id: string; released?: string } | undefined, date: string | null) {
  // The export dates Instruct to May 27. Mistral uploaded the weights on May 22.
  // https://huggingface.co/mistralai/Mistral-7B-Instruct-v0.3/commit/062d6296eacfb6b23f603635cbb5cfb0b05e85fb
  if (model?.id === 'mistral-7b-instruct-v0-3' && model.released === '2024-05-22' && date === '2024-05-27')
    return model.released;
  return model?.id === 'inkling-small' && model.released === '2026-07-30' && date === '2026-07-15' ? model.released : date;
}

// The ARC row name can include a token budget or an effort missing from model_metadata.csv.
// Use these details only when the row name and model version agree.
export function arcRunSetting(benchmark: string, version: string, name: string, setting: string | null): string | null {
  if (benchmark !== 'ARC-AGI' && benchmark !== 'ARC-AGI-2') return setting;
  const opus = name.match(/^Claude Opus 4\.6 \(120K, (Low|Medium|High|Max)\)$/);
  if (opus && version === 'claude-opus-4-6_' + opus[1].toLowerCase() && setting === opus[1].toLowerCase()) {
    return '120k thinking, ' + setting;
  }
  if (version === 'gemini-3-flash-preview' && name === 'Gemini 3 Flash (Preview, High)' && !setting) return 'high';
  return setting;
}

// The December export shortened Gemma's display name but kept the hosting
// distinction in its model version. Preserve the separate reasoning setting.
export function epochSetting(version: string, setting: string | null): string | null {
  if (!/^gemma-4-31B-it-self-hosted(?:_none|_unknown)?$/.test(version)) return setting;
  if (!setting) return 'self-hosted';
  return /^self-hosted(?:,|$)/.test(setting) ? setting : 'self-hosted, ' + setting;
}

// Epoch left the version blank on three historical claims. Match only the source records
// and printed scores we checked. Table 2 of arXiv:2309.05463 specifies zero-shot LM-Eval
// for both tasks, even though the ARC row in the CSV omits the shot count.
// Table 9 of arXiv:2302.13971 reports the five-shot MMLU result.
const unversionedClaims = [
  {
    benchmark: 'ARC AI2', file: 'arc_ai2_external.csv', column: 'Challenge score', id: 'recl5dU2L0etusoaO', score: 0.274,
    name: 'GPT-Neo-2.7B', shots: '', version: 'gpt-neo-2.7B', group: 'GPT-Neo-2.7B', model: 'gpt-neo-2-7b',
    source: 'Textbooks Are All You Need II: phi-1.5 technical report', url: 'http://arxiv.org/abs/2309.05463',
  },
  {
    benchmark: 'Winogrande', file: 'wino_grande_external.csv', column: 'Accuracy', id: 'rec1UadYIFb39uga7', score: 0.577,
    name: 'GPT-Neo-2.7B', shots: '0', version: 'gpt-neo-2.7B', group: 'GPT-Neo-2.7B', model: 'gpt-neo-2-7b',
    source: 'Textbooks Are All You Need II: phi-1.5 technical report', url: 'http://arxiv.org/abs/2309.05463',
  },
  {
    benchmark: 'MMLU', file: 'mmlu_external.csv', column: 'EM', id: 'recSr00Py8AW3SFO3', score: 0.336,
    name: 'GPT-NeoX 20B', shots: '5', version: 'gpt-neox-20b', group: 'GPT-NeoX-20B', model: 'gpt-neox-20b',
    source: 'LLaMA: Open and Efficient Foundation Language Models', url: 'http://arxiv.org/abs/2302.13971',
  },
] as const;

export function epochNamedClaim(
  benchmark: string, file: string, column: string, row: Record<string, string>, peers: Record<string, string>[],
) {
  if (row['Model version'] !== '' || !row[column]?.trim() || row.Notes?.trim() ||
      row.Agent || row.Harness || row.Scaffold || row.Reasoning || row['Reasoning effort'] || row['Reasoning level']) return;
  const hit = unversionedClaims.find(c => c.benchmark === benchmark && c.file === file && c.column === column &&
    c.id === row.id && c.name === row.Name && c.shots === row.Shots && c.source === row.Source && c.url === row['Source link']);
  if (!hit) return;
  const score = Number(row[column]);
  if (score !== hit.score) return;
  if (peers.some(other => other !== row && (other.id === hit.id ||
      (other.Source === hit.source && (other['Model version'] === hit.version || other.Name === hit.name))))) return;
  return { ...hit, setting: (hit.shots || '0') + '-shot', harness: hit.benchmark === 'MMLU' ? null : 'lm-evaluation-harness' };
}

export function epochScoreColumn(benchmark: string, column: string): string {
  if (benchmark === 'METR Time Horizons') return 'Time horizon';
  if (benchmark === 'WeirdML v3') return 'Score';
  // Epoch ranks APEX-Agents by Pass@1, and Mercor's 1.1 board (where these rows come from) ranks by mean score
  if (benchmark === 'APEX-Agents') return 'Mean score';
  return column;
}

export function epochSecondaryMetrics(benchmark: string, row: Record<string, string>): Record<string, number> | null {
  if (benchmark === 'Precision Chess') return { standardError: Number(row.stderr) };
  if (benchmark === 'MazeBench') {
    if (!row.Cost?.trim()) return null;
    const costUSD = Number(row.Cost);
    if (!Number.isFinite(costUSD) || costUSD < 0 || costUSD > 2000) throw new Error('Check MazeBench budget and cost');
    return { costUSD };
  }
  if (benchmark === 'APEX-Agents') {
    const value = Number(row['Pass@1 score']);
    if (!row['Pass@1 score']?.trim()) return null;
    if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error('APEX-Agents Pass@1 score is not a fraction');
    return { passAt1: Math.round(value * 1000) / 10 };
  }
  if (benchmark !== 'WeirdML v3' || !row['Max performance']?.trim()) return null;
  const value = Number(row['Max performance']);
  // Epoch publishes both fields as fractions. Preserve final performance on the headline's percent scale.
  if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error('WeirdML v3 Max performance is not a fraction');
  return { finalPerformance: value * 100 };
}

// Epoch benchmarks whose whole file holds one version that we keep as its own record, so the Epoch name, its
// metadata and every row belong on that record, not on the family's first version. Epoch's file is a copy of the
// maker's live board, so it follows the board when the maker ships a version: check it against the maker's
// versioned boards when one does. Checked 2026-11-24 by matching every row with our own import of each version:
//   - FrontierCode: Epoch's page is "FrontierCode 1.1". All 8 models on our 1.1 board match exactly, the 6 that
//     are also on 1.0 differ from it (Claude Sonnet 4.6: 24.31 against 15.07), and the newest row (Gemini 4 Argon,
//     2026-10-13) predates FrontierCode 2.0 (2026-10-27).
//   - CursorBench: Epoch's page still says 4.0, but its 53 rows equal Cursor's live chart, which Cursor's changelog
//     makes 4.1 since 2026-11-18, and include Gemini 4 Neon, first reported on 4.1. Epoch's export read on
//     2026-11-18 held the 4.0 numbers (94 rows, equal to our 4.0 board of 2026-11-17), and all 49 models in both
//     have since changed (GPT-5.6 Sol max: 41.7 to 40.9).
//   - PostTrainBench: Epoch's page says v1.1, the version it reviewed, but all 22 rows equal the site's results
//     version 1.2 (2026-09-30), which dropped BFCL and reweighted the rest (Claude Fable 5: 37.27 against 41.79 on 1.1).
//   - APEX-Agents: Epoch's page names no version and still describes the 480-task 1.0 set, and its file names no
//     source (checked 2026-11-25). But 69 of its 70 rows equal Mercor's 1.1 board on both Pass@1 and mean score
//     (Gemini 4 Carbon: 84.2 and 90.4), and none equals a 1.0 result (Gemini 3 Flash: 24.0 on 1.0).
const EPOCH_RECORD: Record<string, string> = {
  // All 25 links in the December 17 export identify v1.1 ASCII runs
  // without tools, using the $2,000 checkpoint rather than the final score.
  MazeBench: 'maze-bench',
  FrontierCode: 'frontiercode-1-1',
  CursorBench: 'cursorbench-4-1',
  PostTrainBench: 'posttrainbench-1-2',
  'APEX-Agents': 'apex-agents-1-1',
  // https://epoch.ai/benchmarks/deepresearchbench identifies FutureSearch. USTC uses the same title.
  'DeepResearch Bench': 'deep-research-bench-futuresearch',
};

/** Resolve Epoch's benchmark name before matching catalog titles or guessing an edition. */
export function epochRecord(benchmark: string): string | undefined {
  return EPOCH_RECORD[benchmark];
}

export const researchName = 'DeepResearch Bench';
export const researchFile = 'deepresearchbench_external.csv';

// Epoch's export uses a fraction. Some cells contain binary noise, such as 0.5529999999999999.
// Four older results name only the leaderboard in Source, with its original URL in Source link.
export function futureSearchScore(row: Record<string, string>): number | undefined {
  const link = row['Source link'];
  const old = 'https://drb.futuresearch.ai';
  if (row.Source === 'DeepResearchBench Leaderboard' ? link !== old
    : row.Source !== 'https://evals.futuresearch.ai/#drb' || (link !== '' && link !== old)) return;
  const raw = row['Average score']?.trim();
  if (!raw || !/^(?:0|1)(?:\.\d+)?$/.test(raw) || Number(raw) > 1) return;
  return Number(Number(raw).toPrecision(15));
}

// Count each copy separately. Two Gemini versions share a catalog model and setting but have different dates.
export function retainsFutureSearch(previous: readonly unknown[][], next: readonly unknown[][]): boolean {
  const counts = new Map<string, number>();
  for (const row of next) {
    const key = JSON.stringify(row);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return previous.every(row => {
    const key = JSON.stringify(row);
    const left = counts.get(key) ?? 0;
    counts.set(key, left - 1);
    return left > 0;
  });
}

/**
 * A row of an Epoch file that mixes versions, placed on the version it ran. Checked 2026-11-24 against our own
 * import of each version:
 *   - ProofBench: a note marks the v1.1 regrade.
 *   - METR Time Horizons: Epoch's "METR version" column. Its 23 METR-Horizon-v1.1 rows equal METR's Time Horizon 1.1
 *     page. The v1.0 rows and the unmarked rows from METR's original paper and model reports stay on 1.0.
 *   - OSWorld 2.0: XLANG's 2026-08-08 patch release changed 45 of the 108 tasks. Epoch's rows for models released
 *     from July 2026 (GPT-5.6 Sol, Claude Opus 5) equal that release's board, and the 10 rows for earlier models
 *     equal the 2.0 board (Claude Opus 4.8 max: 20.6 on 2.0 against 37.65 on the patch), so the file has no other
 *     marker to split on.
 */
export function epochBenchmarkOverride(benchmark: string, row: Record<string, string>): string | undefined {
  if (benchmark === 'ProofBench' && /\bProofBench\s+v1\.1\s+re[-\s]?grade\b/i.test(row.Notes ?? '')) return 'proofbench-1-1';
  if (benchmark === 'METR Time Horizons' && (row['METR version'] ?? '').trim() === 'METR-Horizon-v1.1') return 'metr-time-horizon-1-1';
  if (benchmark === 'OSWorld 2.0' && (row['Release date'] ?? '') >= '2026-07-01') return 'osworld-2-0-2026-08-08';
  return undefined;
}
